import type { Product } from "@/lib/types";

/**
 * Neutralizes CSV formula injection (Excel/Sheets) for exported strings.
 */
function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportProductsToCsv(products: Product[]): void {
  const headers = [
    "ID",
    "Name",
    "Slug",
    "Category",
    "Price (INR)",
    "Original Price (INR)",
    "Stock Status",
    "Stock Count",
    "Fabric",
    "Fit",
    "Sizes",
    "Colours",
    "New Arrival",
    "Trending",
    "Bestseller",
    "Enquiries",
    "Wishlist Saves",
    "Views",
  ];

  const rows = products.map((p) =>
    [
      p.id,
      p.name,
      p.slug,
      p.category_slug,
      p.price,
      p.original_price ?? "",
      p.stock_status,
      p.stock_count,
      p.fabric,
      p.fit,
      p.sizes.join(" | "),
      p.colors.map((c) => c.name).join(" | "),
      p.is_new_arrival ? "Yes" : "No",
      p.is_trending ? "Yes" : "No",
      p.is_bestseller ? "Yes" : "No",
      p.inquiry_count,
      p.wishlist_count,
      p.views_count,
    ]
      .map(csvCell)
      .join(",")
  );

  const csv = [headers.map(csvCell).join(","), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vishnu-sai-readymades-catalogue-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
