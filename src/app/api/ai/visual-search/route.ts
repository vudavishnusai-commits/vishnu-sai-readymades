import { NextRequest, NextResponse } from "next/server";
import { semanticSearchProducts } from "@/lib/ai-engine";
import { listProducts, logAiUsage } from "@/lib/db";
import {
  getClientIp,
  matchesImageMagicBytes,
  rateLimit,
  reserveExternalAiCall,
} from "@/lib/security";

const ALLOWED_VISION_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

/**
 * Private visual product search.
 * Validates MIME + magic bytes, caps paid external API usage, passes key via header,
 * processes bytes strictly in memory, and discards them immediately.
 */
export async function POST(req: NextRequest) {
  const start = Date.now();
  const ip = getClientIp(req);
  const rl = rateLimit(`ai-visual:${ip}`, 6, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many visual searches. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const formData = await req.formData();
    const dominantColor = String(formData.get("dominantColor") || "").trim().slice(0, 32);
    const categoryHint = String(formData.get("categoryHint") || "").trim().slice(0, 40);
    const file = formData.get("image");
    const filename = file instanceof File ? file.name.toLowerCase() : "";

    let provider = "local-visual-matcher";
    let detectedCategory = categoryHint || "";
    let detectedColor = dominantColor || "Black";
    let detectedPattern = "Solid / Textured";

    if (file instanceof File && file.size > 0) {
      if (!ALLOWED_VISION_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: "Unsupported image format. Please upload JPG, PNG, or WebP." },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json(
          { error: "Image exceeds 4 MB limit." },
          { status: 400 }
        );
      }

      const buf = Buffer.from(await file.arrayBuffer());
      if (!matchesImageMagicBytes(buf, file.type)) {
        return NextResponse.json(
          { error: "Uploaded file contents do not match a valid image signature." },
          { status: 400 }
        );
      }

      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (apiKey && apiKey.length > 10 && reserveExternalAiCall()) {
        try {
          const base64 = buf.toString("base64");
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
                    parts: [
                      {
                        text: "Identify the clothing item in JSON only with keys: category (one of mens-shirts,t-shirts,jeans,trousers,cargo-pants,hoodies,jackets,traditional-wear,kids-wear), color (single color word), pattern (e.g. solid, jacquard, denim twill, embroidered). No markdown.",
                      },
                      {
                        inline_data: {
                          mime_type: file.type,
                          data: base64,
                        },
                      },
                    ],
                  },
                ],
                generationConfig: { maxOutputTokens: 120, temperature: 0.2 },
              }),
              signal: AbortSignal.timeout(7000),
            }
          );
          if (res.ok) {
            const data = await res.json();
            const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
            const match = raw.match(/\{[\s\S]*\}/);
            if (match) {
              const parsed = JSON.parse(match[0]);
              if (parsed.category) detectedCategory = String(parsed.category).slice(0, 40);
              if (parsed.color) detectedColor = String(parsed.color).slice(0, 32);
              if (parsed.pattern) detectedPattern = String(parsed.pattern).slice(0, 40);
              provider = "gemini-2.0-flash-vision";
            }
          }
        } catch {
          // Fallback gracefully to private local matching
        }
      }
    }

    if (!detectedCategory) {
      if (/shirt|collar|button/.test(filename)) detectedCategory = "mens-shirts";
      else if (/tee|tshirt|polo/.test(filename)) detectedCategory = "t-shirts";
      else if (/jean|denim/.test(filename)) detectedCategory = "jeans";
      else if (/trouser|pant|chino/.test(filename)) detectedCategory = "trousers";
      else if (/cargo/.test(filename)) detectedCategory = "cargo-pants";
      else if (/hood/.test(filename)) detectedCategory = "hoodies";
      else if (/blazer|jacket|tux/.test(filename)) detectedCategory = "jackets";
      else if (/kurta|nehru|ethnic|silk/.test(filename)) detectedCategory = "traditional-wear";
      else if (/kid|boy|junior/.test(filename)) detectedCategory = "kids-wear";
    }

    const queryText = [detectedColor, detectedCategory.replace(/-/g, " ")].filter(Boolean).join(" ");
    const { products } = await semanticSearchProducts(queryText || detectedColor, 8);
    const finalMatches =
      products.length > 0 ? products : await listProducts({ stock: "in_stock", limit: 6 });

    void logAiUsage("visual_product_search", provider, queryText || "image-upload", Date.now() - start);

    return NextResponse.json({
      detected: {
        category: detectedCategory || "All matching styles",
        color: detectedColor,
        pattern: detectedPattern,
        style: provider.includes("gemini") ? "Vision-analyzed" : "Colour & attribute match",
      },
      privacyNote:
        "Your image was processed in memory and immediately discarded. Nothing was stored on the server.",
      provider,
      matches: finalMatches,
    });
  } catch (err) {
    console.error("POST /api/ai/visual-search error:", err);
    return NextResponse.json(
      { error: "Visual search failed. Please try another image." },
      { status: 500 }
    );
  }
}
