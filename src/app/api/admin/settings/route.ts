import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/authorization";
import { getStoreSettings, logAdminActivity } from "@/lib/db";
import { isSafeUrlOrEmpty } from "@/lib/security";
import { supabaseUpdate } from "@/lib/supabase-admin";

const safeUrlField = z
  .string()
  .max(1000)
  .refine(isSafeUrlOrEmpty, "URL must start with https:// or /")
  .optional();

const settingsSchema = z.object({
  store_name: z.string().min(2).max(120).optional(),
  tagline: z.string().max(160).optional(),
  city: z.string().max(80).optional(),
  state: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  address_line1: z.string().max(240).optional(),
  address_line2: z.string().max(240).optional(),
  landmark: z.string().max(200).optional(),
  phone_display: z.string().max(80).optional(),
  phone_raw: z.string().max(40).optional(),
  whatsapp_raw: z.string().max(40).optional(),
  email: z.string().max(140).optional(),
  opening_hours: z.string().max(240).optional(),
  maps_embed_url: safeUrlField,
  maps_directions_url: safeUrlField,
  instagram_url: safeUrlField,
  hero_heading: z.string().max(120).optional(),
  hero_tagline: z.string().max(160).optional(),
  intro_enabled: z.boolean().optional(),
  about_story: z.string().max(2000).optional(),
});

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  return NextResponse.json({ settings: await getStoreSettings() });
}

export async function PATCH(req: NextRequest) {
  // Changing store phone, WhatsApp, address, and map URLs is owner-only
  const guard = await requireRole(req, ["owner"]);
  if (!guard.ok) return guard.response;

  try {
    const parsed = settingsSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid store settings", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const current = await getStoreSettings();
    const d = parsed.data;
    await supabaseUpdate("store_settings?id=eq.1", {
      store_name: d.store_name ?? current.store_name,
      tagline: d.tagline ?? current.tagline,
      city: d.city ?? current.city,
      state: d.state ?? current.state,
      country: d.country ?? current.country,
      address_line1: d.address_line1 ?? current.address_line1,
      address_line2: d.address_line2 ?? current.address_line2,
      landmark: d.landmark ?? current.landmark,
      phone_display: d.phone_display ?? current.phone_display,
      phone_raw: d.phone_raw ?? current.phone_raw,
      whatsapp_raw: d.whatsapp_raw ?? current.whatsapp_raw,
      email: d.email ?? current.email,
      opening_hours: d.opening_hours ?? current.opening_hours,
      maps_embed_url: d.maps_embed_url ?? current.maps_embed_url,
      maps_directions_url: d.maps_directions_url ?? current.maps_directions_url,
      instagram_url: d.instagram_url ?? current.instagram_url,
      hero_heading: d.hero_heading ?? current.hero_heading,
      hero_tagline: d.hero_tagline ?? current.hero_tagline,
      intro_enabled: d.intro_enabled ?? current.intro_enabled,
      about_story: d.about_story ?? current.about_story,
      updated_at: new Date().toISOString(),
    });

    await logAdminActivity(guard.admin.name, "settings_update", "Updated store settings");
    return NextResponse.json({ ok: true, settings: await getStoreSettings() });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
