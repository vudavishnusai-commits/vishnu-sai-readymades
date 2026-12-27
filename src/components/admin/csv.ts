import type { Product } from "@/lib/types";

/**
 * Neutralizes CSV formula injection (Excel/Sheets) for exported strings.
 */
export function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports any array of row objects as UTF-8 BOM CSV (opens natively in Excel & Google Sheets).
 */
export function exportRowsToCsv(
  headers: string[],
  rows: Array<Array<unknown>>,
  filename: string
): void {
  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) => r.map(csvCell).join(",")),
  ];
  // UTF-8 BOM ensures ₹ symbol renders properly in Microsoft Excel
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  triggerDownload(blob, filename.endsWith(".csv") ? filename : `${filename}.csv`);
}

/**
 * Exports an Excel-compatible SpreadsheetML (.xls) table with zero external dependencies.
 */
export function exportRowsToExcel(
  title: string,
  headers: string[],
  rows: Array<Array<unknown>>,
  filename: string
): void {
  const esc = (v: unknown) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const safeTitle = esc(title);
  const headHtml = headers.map((h) => `<th>${esc(h)}</th>`).join("");
  const bodyHtml = rows
    .map(
      (r) =>
        `<tr>${r
          .map((c) => {
            const raw = String(c ?? "");
            const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
            return `<td>${esc(neutralized)}</td>`;
          })
          .join("")}</tr>`
    )
    .join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${safeTitle}</title></head><body><h3>${safeTitle}</h3><table border="1"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></body></html>`;
  const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
  triggerDownload(blob, filename.endsWith(".xls") ? filename : `${filename}.xls`);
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

  const rows = products.map((p) => [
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
  ]);

  exportRowsToCsv(
    headers,
    rows,
    `vishnu-sai-readymades-catalogue-${new Date().toISOString().slice(0, 10)}.csv`
  );
}

/**
 * Generates a downloadable blank CSV template for bulk product imports.
 */
export function downloadProductImportTemplate(): void {
  exportRowsToCsv(
    [
      "name",
      "category_slug",
      "price",
      "original_price",
      "stock_count",
      "stock_status",
      "fabric",
      "fit",
      "sizes",
      "colors",
      "description",
      "is_new_arrival",
      "is_trending",
    ],
    [
      [
        "Example Cotton Formal Shirt",
        "mens-shirts",
        1499,
        1999,
        10,
        "in_stock",
        "100% Cotton",
        "Regular Fit",
        "S|M|L|XL",
        "Black|White",
        "Tailored breathable cotton shirt for office or evening wear.",
        "true",
        "false",
      ],
    ],
    "vsr-product-import-template.csv"
  );
}

/**
 * Lightweight RFC-4180-compatible CSV parser (supports quoted fields & escaped quotes).
 */
export function parseCsvText(text: string): Array<Record<string, string>> {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && next === "\n") i += 1;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.toLowerCase().trim());
  return rows.slice(1).map((vals) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? "";
    });
    return obj;
  });
}
