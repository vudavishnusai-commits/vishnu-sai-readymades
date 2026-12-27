import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/authorization";
import { listCategories, listProducts } from "@/lib/db";
import { supabaseRest } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;

  try {
    const sp = req.nextUrl.searchParams;
    const type = sp.get("type") || "products";
    const from = sp.get("from");
    const to = sp.get("to");

    const inRange = (iso: string) => {
      const t = new Date(iso).getTime();
      if (Number.isNaN(t)) return true;
      if (from && t < new Date(`${from}T00:00:00.000Z`).getTime()) return false;
      if (to && t > new Date(`${to}T23:59:59.999Z`).getTime()) return false;
      return true;
    };

    const [products, categories, enquiries] = await Promise.all([
      listProducts(),
      listCategories(),
      supabaseRest<
        Array<{
          id: number;
          product_name: string;
          enquiry_type: string;
          selected_size: string | null;
          selected_color: string | null;
          quantity: number;
          estimated_total: number;
          created_at: string;
        }>
      >("enquiries?select=id,product_name,enquiry_type,selected_size,selected_color,quantity,estimated_total,created_at&order=created_at.desc&limit=2000").catch(
        () => []
      ),
    ]);

    const filteredEnq = enquiries.filter((e) => inRange(e.created_at));

    if (type === "inventory") {
      return NextResponse.json({
        title: "Inventory Report",
        headers: ["ID", "Product", "Category", "Stock Status", "Units", "Sizes", "Colours"],
        rows: products.map((p) => [
          p.id,
          p.name,
          p.category_name || p.category_slug,
          p.stock_status,
          p.stock_count,
          p.sizes.join(" | "),
          p.colors.map((c) => c.name).join(" | "),
        ]),
        note: "Live inventory counts from Supabase PostgreSQL.",
      });
    }

    if (type === "categories") {
      const rows = categories
        .filter((c) => !["new-arrivals", "trending-collections", "special-offers"].includes(c.slug))
        .map((c) => {
          const list = products.filter((p) => p.category_slug === c.slug);
          return [
            c.name,
            c.slug,
            list.length,
            list.reduce((s, p) => s + p.stock_count, 0),
            list.reduce((s, p) => s + p.views_count, 0),
            list.reduce((s, p) => s + p.wishlist_count, 0),
            list.reduce((s, p) => s + p.inquiry_count, 0),
          ];
        });
      return NextResponse.json({
        title: "Popular Categories Report",
        headers: ["Category", "Slug", "Styles", "Stock Units", "Views", "Wishlist Saves", "Enquiries"],
        rows,
        note: "Aggregated across the 9 primary clothing categories.",
      });
    }

    if (type === "enquiries") {
      return NextResponse.json({
        title: "Enquiry Conversion Report",
        headers: ["ID", "Date", "Product", "Type", "Size", "Colour", "Qty", "Estimated Catalogue Value (INR)"],
        rows: filteredEnq.map((e) => [
          e.id,
          e.created_at.slice(0, 10),
          e.product_name,
          e.enquiry_type,
          e.selected_size || "",
          e.selected_color || "",
          e.quantity,
          e.estimated_total,
        ]),
        note: "Estimated catalogue value reflects enquiry selections only — not completed online sales or revenue.",
      });
    }

    if (type === "engagement") {
      const rows = [...products]
        .sort((a, b) => b.views_count + b.wishlist_count * 2 + b.inquiry_count * 3 - (a.views_count + a.wishlist_count * 2 + a.inquiry_count * 3))
        .map((p) => [
          p.id,
          p.name,
          p.category_name || p.category_slug,
          p.views_count,
          p.wishlist_count,
          p.inquiry_count,
          p.views_count > 0 ? `${Math.round((p.inquiry_count / p.views_count) * 100)}%` : "0%",
        ]);
      return NextResponse.json({
        title: "Customer Engagement Report",
        headers: ["ID", "Product", "Category", "Views", "Wishlist Saves", "Enquiries", "Enquiry / View Ratio"],
        rows,
        note: "Catalogue engagement ratios derived strictly from actual stored counts.",
      });
    }

    // Default: Product Performance
    return NextResponse.json({
      title: "Product Performance Report",
      headers: ["ID", "Product", "Category", "Price (INR)", "Original (INR)", "Stock", "Views", "Wishlists", "Enquiries"],
      rows: products.map((p) => [
        p.id,
        p.name,
        p.category_name || p.category_slug,
        p.price,
        p.original_price ?? "",
        p.stock_count,
        p.views_count,
        p.wishlist_count,
        p.inquiry_count,
      ]),
      note: "No payment or revenue figures are reported because this store is catalogue & WhatsApp enquiry only.",
    });
  } catch (err) {
    console.error("GET /api/admin/reports error:", err);
    return NextResponse.json({ error: "Failed to generate report." }, { status: 500 });
  }
}
