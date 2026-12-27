import type { Product } from "./types";
import { listProducts } from "./db";
import { formatINR } from "./utils";

// Simple in-memory TTL cache + per-IP rate limiter (production-friendly without extra infra)
const responseCache = new Map<string, { value: unknown; expiresAt: number }>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 30;
const CACHE_TTL_MS = 45_000;

export function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQ) return false;
  bucket.count += 1;
  return true;
}

export function getCached<T>(key: string): T | null {
  const hit = responseCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt < Date.now()) {
    responseCache.delete(key);
    return null;
  }
  return hit.value as T;
}

export function setCached(key: string, value: unknown, ttlMs = CACHE_TTL_MS): void {
  if (responseCache.size > 200) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

// Spelling correction dictionary for common fashion typos
const SPELL_MAP: Record<string, string> = {
  shrt: "shirt",
  shrit: "shirt",
  shirst: "shirt",
  shert: "shirt",
  tshrt: "t-shirt",
  tshirt: "t-shirt",
  tees: "t-shirt",
  jeens: "jeans",
  jens: "jeans",
  denm: "denim",
  trouser: "trousers",
  trowser: "trousers",
  pnat: "pants",
  pant: "pants",
  cagro: "cargo",
  cargos: "cargo",
  hoody: "hoodie",
  hoddie: "hoodie",
  hodee: "hoodie",
  jaket: "jacket",
  jcket: "jacket",
  blzer: "blazer",
  blaser: "blazer",
  kruta: "kurta",
  kurtha: "kurta",
  tradtional: "traditional",
  forml: "formal",
  casul: "casual",
  weding: "wedding",
  wedng: "wedding",
  festiv: "festive",
  blak: "black",
  blck: "black",
  wite: "white",
  whit: "white",
  blu: "blue",
  grn: "green",
  gld: "gold",
  ovrsized: "oversized",
  oversize: "oversized",
  xl: "xl",
  xxl: "xxl",
};

// Telugu & Tanglish keyword mappings
const TELUGU_MAP: Array<[string, string]> = [
  ["బ్లాక్", "black"],
  ["నలుపు", "black"],
  ["వైట్", "white"],
  ["తెలుపు", "white"],
  ["బ్లూ", "blue"],
  ["నీలం", "blue"],
  ["గోల్డ్", "gold"],
  ["బంగారం", "gold"],
  ["గ్రీన్", "green"],
  ["ఆకుపచ్చ", "green"],
  ["షర్ట్", "shirt"],
  ["షర్టులు", "shirts"],
  ["టీ షర్ట్", "t-shirt"],
  ["జీన్స్", "jeans"],
  ["ప్యాంట్", "trousers"],
  ["కార్గో", "cargo"],
  ["హూడీ", "hoodie"],
  ["జాకెట్", "jacket"],
  ["బ్లేజర్", "blazer"],
  ["కుర్తా", "kurta"],
  ["పండుగ", "festive"],
  ["పెళ్లి", "wedding"],
  ["ఫంక్షన్", "party"],
  ["కాలేజీ", "college"],
  ["ఆఫీస్", "formal"],
  ["కిడ్స్", "kids"],
  ["పిల్లల", "kids"],
  ["క్రింద", "below"],
  ["లోపు", "below"],
  ["తక్కువ", "under"],
  ["రూపాయలు", "rupees"],
  ["చూపించు", "show"],
  ["కావాలి", "want"],
  ["నమస్కారం", "hello"],
  ["నమస్తే", "hello"],
];

export interface ParsedFashionIntent {
  rawQuery: string;
  normalizedQuery: string;
  correctedTerms: Array<{ from: string; to: string }>;
  isTelugu: boolean;
  category?: string;
  colors: string[];
  maxPrice?: number;
  minPrice?: number;
  size?: string;
  occasion?: string;
  styleTags: string[];
  inStockOnly?: boolean;
  needsMatchingFor?: string;
}

export function containsTeluguScript(text: string): boolean {
  return /[\u0C00-\u0C7F]/.test(text);
}

export function parseFashionQuery(rawInput: string): ParsedFashionIntent {
  const isTelugu = containsTeluguScript(rawInput);
  let text = rawInput.trim().toLowerCase();

  // Translate Telugu phrases cleanly
  for (const [te, en] of TELUGU_MAP) {
    if (text.includes(te)) {
      text = text.replaceAll(te, ` ${en} `);
    }
  }

  // Spelling correction token by token
  const correctedTerms: Array<{ from: string; to: string }> = [];
  const rawTokens = text
    .replace(/[^\p{L}\p{N}\s₹-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

  const tokens = rawTokens.map((tok) => {
    const clean = tok.replace(/[.,!?]/g, "");
    if (SPELL_MAP[clean] && SPELL_MAP[clean] !== clean) {
      correctedTerms.push({ from: clean, to: SPELL_MAP[clean] });
      return SPELL_MAP[clean];
    }
    return clean;
  });

  const normalized = tokens.join(" ");

  // Budget extraction (e.g., "under ₹1500", "below 1000", "between 1000 and 3000", "1500 లోపు")
  let maxPrice: number | undefined;
  let minPrice: number | undefined;

  const betweenMatch = normalized.match(/(\d{3,5})\s*(?:to|and|-)\s*(\d{3,5})/);
  if (betweenMatch) {
    minPrice = Number(betweenMatch[1]);
    maxPrice = Number(betweenMatch[2]);
  } else {
    const underMatch = normalized.match(/(?:under|below|less than|within|upto|up to|max)\s*₹?\s*(\d{3,5})/);
    const reverseUnder = normalized.match(/₹?\s*(\d{3,5})\s*(?:rupees|rs|inr)?\s*(?:under|below|lo|lopu)/);
    const bareAmount = normalized.match(/₹\s*(\d{3,5})/);
    if (underMatch) maxPrice = Number(underMatch[1]);
    else if (reverseUnder) maxPrice = Number(reverseUnder[1]);
    else if (bareAmount) maxPrice = Number(bareAmount[1]);
  }

  // Category detection
  let category: string | undefined;
  if (/\b(t-shirt|tshirt|tee|polo|crewneck)\b/.test(normalized)) category = "t-shirts";
  else if (/\b(shirt|shirts|overshirt)\b/.test(normalized)) category = "mens-shirts";
  else if (/\b(jeans|denim)\b/.test(normalized)) category = "jeans";
  else if (/\b(cargo|cargos)\b/.test(normalized)) category = "cargo-pants";
  else if (/\b(trouser|trousers|chino|chinos|slacks)\b/.test(normalized)) category = "trousers";
  else if (/\b(hoodie|hoodies|sweatshirt|fleece)\b/.test(normalized)) category = "hoodies";
  else if (/\b(jacket|jackets|blazer|blazers|tuxedo|coat)\b/.test(normalized)) category = "jackets";
  else if (/\b(kurta|kurtas|nehru|traditional|ethnic|sherwani|zari)\b/.test(normalized))
    category = "traditional-wear";
  else if (/\b(kid|kids|boy|boys|junior|child|children)\b/.test(normalized)) category = "kids-wear";
  else if (/\b(offer|offers|discount|sale|combo|bundle|deal)\b/.test(normalized))
    category = "special-offers";
  else if (/\b(trending|popular|hot|viral)\b/.test(normalized))
    category = "trending-collections";
  else if (/\b(new|latest|fresh|arrival|arrivals)\b/.test(normalized))
    category = "new-arrivals";

  // Matching intent (e.g. "matching jeans for white shirt")
  let needsMatchingFor: string | undefined;
  const matchMatch = normalized.match(/matching\s+(\w+)\s+(?:for|with)\s+([a-z\s]+)/);
  if (matchMatch) {
    needsMatchingFor = matchMatch[2].trim();
  }

  // Colour detection
  const colorKeywords = [
    "black",
    "obsidian",
    "noir",
    "white",
    "ivory",
    "champagne",
    "gold",
    "blue",
    "navy",
    "indigo",
    "emerald",
    "green",
    "olive",
    "charcoal",
    "grey",
    "gray",
    "sand",
    "bronze",
    "espresso",
  ];
  const colors = colorKeywords.filter((c) => normalized.includes(c));

  // Size detection
  const sizeMatch = normalized.match(/\b(xs|s|m|l|xl|xxl|28|30|32|34|36|38|40|42|44|46)\b/i);
  const size =
    sizeMatch && !["s", "m", "l"].includes(sizeMatch[1])
      ? sizeMatch[1].toUpperCase()
      : /\bsize\s+(xs|s|m|l|xl|xxl)\b/i.test(normalized)
      ? normalized.match(/\bsize\s+(xs|s|m|l|xl|xxl)\b/i)?.[1].toUpperCase()
      : undefined;

  // Occasion detection
  let occasion: string | undefined;
  if (/\b(wedding|reception|marriage|bridegroom)\b/.test(normalized)) occasion = "wedding";
  else if (/\b(festival|festive|diwali|sankranti|ugadi|eid|puja)\b/.test(normalized))
    occasion = "festival";
  else if (/\b(birthday|party|cocktail|night|club|dinner)\b/.test(normalized))
    occasion = "party";
  else if (/\b(office|formal|meeting|interview|executive|corporate)\b/.test(normalized))
    occasion = "formal";
  else if (/\b(college|campus|everyday|casual|weekend|hangout)\b/.test(normalized))
    occasion = "college";
  else if (/\b(street|streetwear|urban|boxy|oversized)\b/.test(normalized))
    occasion = "streetwear";
  else if (/\b(summer|light|breathable)\b/.test(normalized)) occasion = "summer";

  const styleTags: string[] = [];
  if (/\b(oversized|boxy|relaxed)\b/.test(normalized)) styleTags.push("relaxed");
  if (/\b(slim|tailored|sharp)\b/.test(normalized)) styleTags.push("tailored");
  if (/\b(premium|luxury|royal)\b/.test(normalized)) styleTags.push("luxury");
  if (/\b(cotton|silk|wool|denim|linen|velvet|terry)\b/.test(normalized)) {
    const m = normalized.match(/\b(cotton|silk|wool|denim|linen|velvet|terry)\b/g);
    if (m) styleTags.push(...m);
  }

  return {
    rawQuery: rawInput,
    normalizedQuery: normalized,
    correctedTerms,
    isTelugu,
    category,
    colors,
    maxPrice,
    minPrice,
    size,
    occasion,
    styleTags,
    inStockOnly: /\b(available|in stock|stock)\b/.test(normalized),
    needsMatchingFor,
  };
}

function colorMatchesProduct(colorQuery: string, product: Product): boolean {
  const q = colorQuery.toLowerCase();
  const hay = [
    product.name,
    product.description,
    ...product.colors.map((c) => c.name),
  ]
    .join(" ")
    .toLowerCase();
  if (q === "black") return hay.includes("black") || hay.includes("obsidian") || hay.includes("noir") || hay.includes("onyx");
  if (q === "white") return hay.includes("white") || hay.includes("ivory") || hay.includes("champagne");
  if (q === "blue") return hay.includes("blue") || hay.includes("navy") || hay.includes("indigo");
  if (q === "green") return hay.includes("green") || hay.includes("emerald") || hay.includes("olive");
  if (q === "grey" || q === "gray") return hay.includes("grey") || hay.includes("gray") || hay.includes("charcoal") || hay.includes("graphite");
  if (q === "gold") return hay.includes("gold") || hay.includes("champagne") || hay.includes("bronze");
  return hay.includes(q);
}

export async function semanticSearchProducts(
  rawQuery: string,
  limit = 8
): Promise<{
  intent: ParsedFashionIntent;
  products: Product[];
  alternatives: Product[];
}> {
  const intent = parseFashionQuery(rawQuery);
  const all = await listProducts();

  const scored = all.map((p) => {
    let score = 0;
    const hay = `${p.name} ${p.description} ${p.fabric} ${p.fit} ${p.category_slug} ${p.category_name || ""}`.toLowerCase();

    if (intent.category) {
      if (intent.category === "new-arrivals" && p.is_new_arrival) score += 28;
      else if (intent.category === "trending-collections" && p.is_trending) score += 28;
      else if (
        intent.category === "special-offers" &&
        (p.is_featured_offer || (p.original_price && p.original_price > p.price))
      )
        score += 28;
      else if (p.category_slug === intent.category) score += 35;
      else if (p.category_slug === "jackets" && intent.normalizedQuery.includes("blazer")) score += 32;
    }

    // Matching logic ("matching jeans for white shirt")
    if (intent.needsMatchingFor && (p.category_slug === "jeans" || p.category_slug === "trousers" || p.category_slug === "cargo-pants")) {
      score += 24;
    }

    // Occasion boosts
    if (intent.occasion === "wedding" && ["traditional-wear", "jackets", "mens-shirts"].includes(p.category_slug))
      score += 22;
    if (intent.occasion === "festival" && ["traditional-wear", "kids-wear", "mens-shirts"].includes(p.category_slug))
      score += 22;
    if (intent.occasion === "party" && ["mens-shirts", "jackets", "jeans"].includes(p.category_slug))
      score += 20;
    if (intent.occasion === "formal" && ["mens-shirts", "trousers", "jackets"].includes(p.category_slug))
      score += 24;
    if (intent.occasion === "college" && ["t-shirts", "jeans", "cargo-pants", "hoodies"].includes(p.category_slug))
      score += 22;
    if (intent.occasion === "streetwear" && ["cargo-pants", "hoodies", "t-shirts", "jeans"].includes(p.category_slug))
      score += 24;
    if (intent.occasion === "summer" && ["t-shirts", "mens-shirts"].includes(p.category_slug))
      score += 18;

    // Color matching
    for (const c of intent.colors) {
      if (colorMatchesProduct(c, p)) score += 18;
    }

    // Style & fabric tag matches
    for (const tag of intent.styleTags) {
      if (hay.includes(tag)) score += 12;
    }

    // Token substring matching
    const tokens = intent.normalizedQuery
      .split(/\s+/)
      .filter((t) => t.length > 2 && !["show", "want", "below", "under", "with", "for", "the", "and", "look", "best", "good", "matching", "rupees"].includes(t));
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 7;
    }

    // Size availability
    if (intent.size) {
      if (p.sizes.some((s) => s.toUpperCase() === intent.size)) score += 10;
      else score -= 8;
    }

    // Stock consideration
    if (p.stock_status === "in_stock") score += 4;
    else if (p.stock_status === "out_of_stock") score -= 18;

    // Budget matching
    let withinBudget = true;
    if (intent.maxPrice !== undefined && p.price > intent.maxPrice) {
      withinBudget = false;
      score -= 30;
    }
    if (intent.minPrice !== undefined && p.price < intent.minPrice) {
      withinBudget = false;
      score -= 15;
    }

    // Popularity tie-breaker
    score += Math.min(6, Math.round(p.inquiry_count / 12));

    return { product: p, score, withinBudget };
  });

  const matched = scored
    .filter((s) => s.score > 10 && s.withinBudget)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.product)
    .slice(0, limit);

  // Genuine alternatives when strict budget/filter yields 0 or few results
  const alternatives =
    matched.length === 0
      ? all
          .filter((p) => p.stock_status !== "out_of_stock")
          .sort((a, b) => {
            if (intent.category && a.category_slug === intent.category && b.category_slug !== intent.category) return -1;
            if (intent.category && b.category_slug === intent.category && a.category_slug !== intent.category) return 1;
            return a.price - b.price;
          })
          .slice(0, 4)
      : [];

  return { intent, products: matched, alternatives };
}

export async function generateOutfitCombination(params: {
  occasion: string;
  budget: number;
  color?: string;
  style?: string;
  size?: string;
}): Promise<{
  items: Product[];
  totalPrice: number;
  withinBudget: boolean;
  summary: string;
  tip: string;
}> {
  const all = (await listProducts()).filter((p) => p.stock_status !== "out_of_stock");
  const occ = params.occasion.toLowerCase();
  const colorPref = (params.color || "").toLowerCase();
  const sizePref = (params.size || "").toUpperCase();

  const scoreItem = (p: Product): number => {
    let s = 0;
    if (colorPref && colorPref !== "any" && colorMatchesProduct(colorPref, p)) s += 20;
    if (sizePref && sizePref !== "ANY" && p.sizes.some((sz) => sz.toUpperCase() === sizePref)) s += 10;
    if (params.style && p.fit.toLowerCase().includes(params.style.toLowerCase())) s += 8;
    if (p.is_trending) s += 4;
    if (p.is_bestseller) s += 3;
    return s;
  };

  const pickBest = (categories: string[], excludeIds: number[]): Product | null => {
    const candidates = all
      .filter((p) => categories.includes(p.category_slug) && !excludeIds.includes(p.id))
      .sort((a, b) => scoreItem(b) - scoreItem(a) || a.price - b.price);
    return candidates[0] || null;
  };

  const chosen: Product[] = [];
  const usedIds: number[] = [];

  if (occ.includes("wedding") || occ.includes("festival")) {
    const main = pickBest(["traditional-wear", "jackets"], usedIds);
    if (main) {
      chosen.push(main);
      usedIds.push(main.id);
    }
    const shirt = pickBest(["mens-shirts"], usedIds);
    if (shirt) {
      chosen.push(shirt);
      usedIds.push(shirt.id);
    }
    const bottom = pickBest(["trousers"], usedIds);
    if (bottom && chosen.reduce((s, i) => s + i.price, 0) + bottom.price <= params.budget * 1.15) {
      chosen.push(bottom);
    }
  } else if (occ.includes("formal") || occ.includes("office")) {
    const shirt = pickBest(["mens-shirts"], usedIds);
    if (shirt) {
      chosen.push(shirt);
      usedIds.push(shirt.id);
    }
    const trouser = pickBest(["trousers"], usedIds);
    if (trouser) {
      chosen.push(trouser);
      usedIds.push(trouser.id);
    }
    const blazer = pickBest(["jackets"], usedIds);
    if (blazer && chosen.reduce((s, i) => s + i.price, 0) + blazer.price <= params.budget * 1.05) {
      chosen.push(blazer);
    }
  } else if (occ.includes("birthday") || occ.includes("party")) {
    const shirt = pickBest(["mens-shirts", "jackets"], usedIds);
    if (shirt) {
      chosen.push(shirt);
      usedIds.push(shirt.id);
    }
    const bottom = pickBest(["jeans", "trousers"], usedIds);
    if (bottom) {
      chosen.push(bottom);
      usedIds.push(bottom.id);
    }
    const layer = pickBest(["jackets"], usedIds);
    if (layer && chosen.reduce((s, i) => s + i.price, 0) + layer.price <= params.budget * 1.05) {
      chosen.push(layer);
    }
  } else if (occ.includes("street")) {
    const top = pickBest(["hoodies", "t-shirts"], usedIds);
    if (top) {
      chosen.push(top);
      usedIds.push(top.id);
    }
    const bottom = pickBest(["cargo-pants", "jeans"], usedIds);
    if (bottom) {
      chosen.push(bottom);
      usedIds.push(bottom.id);
    }
  } else {
    // College / Everyday casual
    const top = pickBest(["t-shirts", "mens-shirts", "hoodies"], usedIds);
    if (top) {
      chosen.push(top);
      usedIds.push(top.id);
    }
    const bottom = pickBest(["jeans", "cargo-pants"], usedIds);
    if (bottom) {
      chosen.push(bottom);
      usedIds.push(bottom.id);
    }
  }

  // Fallback budget trimming if over budget and >2 items
  while (
    chosen.length > 2 &&
    chosen.reduce((s, i) => s + i.price, 0) > params.budget
  ) {
    chosen.pop();
  }

  const totalPrice = chosen.reduce((s, i) => s + i.price, 0);
  const withinBudget = totalPrice <= params.budget;

  const tips: Record<string, string> = {
    wedding: "Pair with polished black or tan loafers and a subtle metallic watch for effortless evening presence.",
    festival: "Leave the top button lightly undone on crisp silk-cotton collars and keep accessories warm gold.",
    party: "Roll the cuff neatly once to showcase contrast stitching or a minimalist bracelet.",
    formal: "Match belt leather tone with your shoes and choose crisp tailored hems with minimal break.",
    streetwear: "Balance structured cargos or selvedge denim with clean matte sneakers.",
    college: "Layering a lightweight overshirt or polo keeps your look sharp from morning classes to evening plans.",
  };

  const tipKey = Object.keys(tips).find((k) => occ.includes(k)) || "college";

  return {
    items: chosen,
    totalPrice,
    withinBudget,
    summary: withinBudget
      ? `Curated ${params.occasion} look assembled strictly from in-stock Vishnu Sai Readymades inventory within your ${formatINR(params.budget)} budget.`
      : `Closest in-stock ${params.occasion} combination totals ${formatINR(totalPrice)} (slightly above ${formatINR(params.budget)}). You can remove a piece or ask on WhatsApp for alternate showroom bundles.`,
    tip: tips[tipKey],
  };
}

export function buildComparisonSummary(products: Product[]): string {
  if (products.length < 2) {
    return "Select at least two products to compare price, fabric, fit, colours, sizes, and stock status.";
  }
  const cheapest = [...products].sort((a, b) => a.price - b.price)[0];
  const highestDiscount = [...products]
    .map((p) => ({
      p,
      pct: p.original_price && p.original_price > p.price
        ? Math.round(((p.original_price - p.price) / p.original_price) * 100)
        : 0,
    }))
    .sort((a, b) => b.pct - a.pct)[0];
  const mostSizes = [...products].sort((a, b) => b.sizes.length - a.sizes.length)[0];

  const parts = [
    `Lowest price: ${cheapest.name} at ${formatINR(cheapest.price)}.`,
  ];
  if (highestDiscount.pct > 0) {
    parts.push(`Highest savings: ${highestDiscount.p.name} (${highestDiscount.pct}% off MRP).`);
  }
  parts.push(
    `Widest size range: ${mostSizes.name} (${mostSizes.sizes.join(", ")}).`
  );
  const inStockCount = products.filter((p) => p.stock_status === "in_stock").length;
  parts.push(
    `${inStockCount} of ${products.length} compared items are currently In Stock for showroom trial.`
  );
  return parts.join(" ");
}

/**
 * Optional server-side Gemini API enhancement when GEMINI_API_KEY is configured.
 * Strictly server-side; never exposes secrets to the browser. Falls back cleanly to local engine.
 */
import { reserveExternalAiCall } from "./security";

export async function maybeGenerateGeminiReply(params: {
  userMessage: string;
  language: "en" | "te";
  matchedProducts: Product[];
}): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.length < 10) return null;
  if (!reserveExternalAiCall()) return null;

  const catalogLines = params.matchedProducts
    .slice(0, 5)
    .map(
      (p) =>
        `- ${p.name} | ₹${p.price} | Category: ${p.category_slug} | Fabric: ${p.fabric} | Colors: ${p.colors.map((c) => c.name).join(", ")} | Sizes: ${p.sizes.join(", ")} | Stock: ${p.stock_status}`
    )
    .join("\n");

  const systemPrompt =
    params.language === "te"
      ? `You are VSR Style AI for Vishnu Sai Readymades in Ongole, India. Reply concisely in natural Telugu mixed with simple English fashion terms. ONLY reference these real catalog items and never invent prices, discounts, or stock:\n${catalogLines}`
      : `You are VSR Style AI, a concise, luxury personal stylist for Vishnu Sai Readymades in Ongole, India. Recommend ONLY from these real catalog items. Never invent prices, discounts, fabrics, or stock counts:\n${catalogLines}`;

  try {
    // Pass API key via x-goog-api-key header (never in URL query string to avoid log leakage)
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemPrompt}\n\nCustomer: ${params.userMessage}` }],
            },
          ],
          generationConfig: { maxOutputTokens: 220, temperature: 0.45 },
        }),
        signal: AbortSignal.timeout(5500),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof reply === "string" && reply.trim() ? reply.trim() : null;
  } catch {
    return null;
  }
}
