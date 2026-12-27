import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { listOffers, listProducts } from "@/lib/db";
import { supabaseRest } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const markSchema = z.object({
  keys: z.array(z.string().min(1).max(120)).min(1).max(100),
  read: z.boolean().default(true),
});

interface DerivedNotification {
  key: string;
  type: "stock" | "enquiry" | "customer" | "offer";
  severity: "info" | "warning" | "critical";
  title: string;
  message: string;
  created_at: string;
  is_read: boolean;
}

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const [products, offers, recentEnq, savedReads] = await Promise.all([
      listProducts(),
      listOffers(true),
      supabaseRest<Array<{ id: number; product_name: string; enquiry_type: string; created_at: string }>>(
        "enquiries?select=id,product_name,enquiry_type,created_at&order=created_at.desc&limit=10"
      ).catch(() => []),
      supabaseRest<Array<{ notif_key: string; is_read: boolean }>>(
        "admin_notifications?select=notif_key,is_read&limit=500"
      )
        .then((rows) => ({ rows, ready: true }))
        .catch(() => ({ rows: [] as Array<{ notif_key: string; is_read: boolean }>, ready: false })),
    ]);

    const readMap = new Map(savedReads.rows.map((r) => [r.notif_key, Boolean(r.is_read)]));
    const items: DerivedNotification[] = [];
    const nowIso = new Date().toISOString();

    for (const p of products) {
      if (p.stock_status === "out_of_stock") {
        const key = `oos:${p.id}`;
        items.push({
          key,
          type: "stock",
          severity: "critical",
          title: `Out of Stock: ${p.name}`,
          message: `${p.category_name || p.category_slug} has 0 units listed in stock.`,
          created_at: p.updated_at || nowIso,
          is_read: readMap.get(key) || false,
        });
      } else if (p.stock_status === "low_stock") {
        const key = `low:${p.id}`;
        items.push({
          key,
          type: "stock",
          severity: "warning",
          title: `Low Stock: ${p.name}`,
          message: `Only ${p.stock_count} pieces remaining — consider restocking.`,
          created_at: p.updated_at || nowIso,
          is_read: readMap.get(key) || false,
        });
      }
    }

    for (const e of recentEnq) {
      const key = `enq:${e.id}`;
      items.push({
        key,
        type: "enquiry",
        severity: "info",
        title: `Enquiry: ${e.product_name}`,
        message: `New ${e.enquiry_type.replace(/_/g, " ")} logged.`,
        created_at: e.created_at,
        is_read: readMap.get(key) || false,
      });
    }

    // Check active offers with end dates or general active reminders
    for (const o of offers) {
      if (o.valid_until && /^\d{4}-\d{2}-\d{2}$/.test(o.valid_until.trim())) {
        const diffDays = Math.ceil(
          (new Date(o.valid_until).getTime() - Date.now()) / 86_400_000
        );
        if (diffDays <= 7) {
          const key = `offer-exp:${o.id}:${o.valid_until}`;
          items.push({
            key,
            type: "offer",
            severity: diffDays < 0 ? "critical" : "warning",
            title: diffDays < 0 ? `Offer Expired: ${o.title}` : `Offer Ending Soon: ${o.title}`,
            message:
              diffDays < 0
                ? `Expired on ${o.valid_until}. Hide or extend it in Offers.`
                : `Ends in ${diffDays} day(s) on ${o.valid_until}.`,
            created_at: nowIso,
            is_read: readMap.get(key) || false,
          });
        }
      }
    }

    items.sort((a, b) => {
      if (a.is_read !== b.is_read) return a.is_read ? 1 : -1;
      return b.created_at.localeCompare(a.created_at);
    });

    return NextResponse.json({
      notifications: items,
      unreadCount: items.filter((n) => !n.is_read).length,
      persistedReady: savedReads.ready,
    });
  } catch (err) {
    console.error("GET /api/admin/notifications error:", err);
    return NextResponse.json({ error: "Failed to load notifications." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const parsed = markSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid notification payload." }, { status: 400 });
    }
    const payload = parsed.data.keys.map((notif_key) => ({
      notif_key,
      type: notif_key.split(":")[0] || "system",
      severity: "info",
      title: notif_key,
      message: "",
      is_read: parsed.data.read,
    }));
    await supabaseRest("admin_notifications?on_conflict=notif_key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(payload),
    }).catch(() => {});
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/notifications error:", err);
    return NextResponse.json({ error: "Failed to update notification state." }, { status: 500 });
  }
}
