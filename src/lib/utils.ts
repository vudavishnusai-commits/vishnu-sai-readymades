import type { BagItem, StoreSettings, WishlistItem } from "./types";

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getDiscountPercent(
  price: number,
  originalPrice: number | null | undefined
): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function isPlaceholderValue(val: string | null | undefined): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  return (
    trimmed.startsWith("[") ||
    trimmed.toLowerCase().includes("add ") ||
    trimmed.toLowerCase().includes("placeholder") ||
    trimmed.toLowerCase().includes("your ")
  );
}

export function cleanPhoneDigits(raw: string | null | undefined): string {
  if (!raw || isPlaceholderValue(raw)) return "";
  return raw.replace(/[^\d]/g, "");
}

export function buildWhatsAppUrl(rawNumber: string | null | undefined, message: string): {
  url: string | null;
  hasRealNumber: boolean;
} {
  const digits = cleanPhoneDigits(rawNumber);
  if (digits.length < 10) {
    return { url: null, hasRealNumber: false };
  }
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return {
    url: `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`,
    hasRealNumber: true,
  };
}

export function buildProductEnquiryMessage(params: {
  storeName?: string;
  productName: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
  productUrl?: string;
}): string {
  const store = params.storeName || "Vishnu Sai Readymades";
  const lines = [
    `Hello ${store},`,
    "",
    "I am interested in the following product:",
    "",
    `Product: ${params.productName}`,
    `Price: ${formatINR(params.price)}`,
    `Size: ${params.size}`,
    `Colour: ${params.color}`,
    `Quantity: ${params.quantity}`,
  ];
  if (params.quantity > 1) {
    lines.push(`Estimated Total: ${formatINR(params.price * params.quantity)}`);
  }
  if (params.productUrl) {
    lines.push(`Link: ${params.productUrl}`);
  }
  lines.push("", "Please confirm availability.", "Ref: VSR-ITEM");
  return lines.join("\n");
}

export function buildBagEnquiryMessage(params: {
  storeName?: string;
  items: BagItem[];
  customerNote?: string;
}): string {
  const store = params.storeName || "Vishnu Sai Readymades";
  const total = params.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const lines = [
    `Hello ${store},`,
    "",
    "I am interested in the following collection from my Enquiry Bag:",
    "",
  ];
  params.items.forEach((item, index) => {
    lines.push(`${index + 1}. ${item.name}`);
    lines.push(`   Price: ${formatINR(item.price)} x ${item.quantity} = ${formatINR(item.price * item.quantity)}`);
    lines.push(`   Size: ${item.size} | Colour: ${item.color}`);
  });
  lines.push("");
  lines.push(`Estimated Total: ${formatINR(total)}`);
  if (params.customerNote?.trim()) {
    lines.push(`Note: ${params.customerNote.trim()}`);
  }
  lines.push("", "Please confirm availability for a store visit.", "Ref: VSR-BAG");
  return lines.join("\n");
}

export function buildWishlistShareMessage(params: {
  storeName?: string;
  items: WishlistItem[];
}): string {
  const store = params.storeName || "Vishnu Sai Readymades";
  const lines = [
    `Hello ${store},`,
    "",
    "I saved these favourite styles on my wishlist:",
    "",
  ];
  params.items.forEach((item, i) => {
    lines.push(`${i + 1}. ${item.name} — ${formatINR(item.price)}`);
  });
  lines.push("", "Please share availability and store fitting details.");
  return lines.join("\n");
}

export function buildGeneralStoreMessage(store: Pick<StoreSettings, "store_name" | "city">, intent = "visit"): string {
  if (intent === "visit") {
    return `Hello ${store.store_name},\n\nI would like to visit your store in ${store.city}. Please share your exact address and today's opening hours.\n\nThank you!`;
  }
  return `Hello ${store.store_name},\n\nI would like to enquire about your latest clothing collections and in-store availability.\n\nThank you!`;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function getStockMeta(status: string): {
  label: string;
  tone: "emerald" | "amber" | "rose";
} {
  switch (status) {
    case "in_stock":
      return { label: "In Stock", tone: "emerald" };
    case "low_stock":
      return { label: "Limited Pieces", tone: "amber" };
    default:
      return { label: "Out of Stock", tone: "rose" };
  }
}

/**
 * Returns true only for iframe-safe Google Maps embed URLs
 * (rejects regular /maps/dir or /maps/place links that send X-Frame-Options: SAMEORIGIN).
 */
export function isGoogleMapsEmbedUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!/^https:\/\/(www\.)?google\.[a-z.]+\/maps/i.test(trimmed)) return false;
  return /\/maps\/embed/i.test(trimmed) || /[?&]output=embed/i.test(trimmed);
}

export function getDirectionsHref(
  mapsDirectionsUrl: string | undefined | null,
  mapsEmbedUrl: string | undefined | null
): string {
  if (mapsDirectionsUrl && !isPlaceholderValue(mapsDirectionsUrl)) {
    return mapsDirectionsUrl;
  }
  if (mapsEmbedUrl && !isPlaceholderValue(mapsEmbedUrl) && !isGoogleMapsEmbedUrl(mapsEmbedUrl)) {
    return mapsEmbedUrl;
  }
  return "https://www.google.com/maps/search/?api=1&query=Ongole,+Andhra+Pradesh,+India";
}

/**
 * Returns the local /images/ fallback path if a Supabase Storage CDN URL fails to load.
 */
export function getLocalImageFallback(src: string | undefined | null): string {
  const marker = "/storage/v1/object/public/product-images/";
  if (src && src.includes(marker)) {
    const filename = src.split(marker)[1]?.split("?")[0];
    if (filename && /^[a-z0-9._-]+$/i.test(filename)) {
      return `/images/${filename}`;
    }
  }
  return "/images/mens-shirts.jpg";
}
