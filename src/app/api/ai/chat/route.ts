import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  containsTeluguScript,
  getCached,
  maybeGenerateGeminiReply,
  semanticSearchProducts,
  setCached,
} from "@/lib/ai-engine";
import { logAiUsage, logSearchQuery } from "@/lib/db";
import { recordLightweightEventRun } from "@/lib/agents/manager";
import { getClientIp, rateLimit } from "@/lib/security";
import { formatINR } from "@/lib/utils";

const schema = z.object({
  message: z.string().min(1).max(320),
  language: z.enum(["en", "te", "auto"]).optional().default("auto"),
  device: z.enum(["mobile", "desktop", "tablet"]).optional().default("desktop"),
});

export async function POST(req: NextRequest) {
  const start = Date.now();
  const ip = getClientIp(req);
  const rl = rateLimit(`ai-chat:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many messages right now. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid chat message" }, { status: 400 });
    }

    const { message, language, device } = parsed.data;
    const isTelugu = language === "te" || (language === "auto" && containsTeluguScript(message));
    const lang: "en" | "te" = isTelugu ? "te" : "en";
    const cacheKey = `chat:${lang}:${message.trim().toLowerCase()}`;

    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      return NextResponse.json({ ...cached, cached: true });
    }

    const { intent, products, alternatives } = await semanticSearchProducts(message, 6);
    void logSearchQuery(message, products.length, "vsr_ai_chat", device);

    const geminiReply = await maybeGenerateGeminiReply({
      userMessage: message,
      language: lang,
      matchedProducts: products.length > 0 ? products : alternatives,
    });

    let reply = geminiReply;
    const provider = geminiReply ? "gemini-2.0-flash" : "local-catalog-ai";

    if (!reply) {
      if (/\b(hello|hi|hey|namaste|నమస్కారం|నమస్తే)\b/i.test(message) && products.length === 0) {
        reply = isTelugu
          ? "నమస్కారం! నేను VSR Style AI — విష్ణు సాయి రెడీమేడ్స్ (ఒంగోలు) స్టైలిస్ట్. మీరు ఏ రకమైన దుస్తులు, రంగు లేదా బడ్జెట్‌లో చూస్తున్నారో చెప్పండి. ఉదా: \"₹1500 లోపు బ్లాక్ షర్ట్\"."
          : "Hello! Welcome to Vishnu Sai Readymades, Ongole. I'm VSR Style AI — tell me the style, colour, occasion, or budget you're looking for (for example, \"black shirts under ₹2500\" or \"wedding outfit\").";
      } else if (products.length > 0) {
        const budgetNote = intent.maxPrice
          ? isTelugu
            ? ` ${formatINR(intent.maxPrice)} లోపు`
            : ` under ${formatINR(intent.maxPrice)}`
          : "";
        const correctionNote =
          intent.correctedTerms.length > 0
            ? isTelugu
              ? ` (${intent.correctedTerms.map((c) => `${c.from} → ${c.to}`).join(", ")})`
              : ` (Corrected: ${intent.correctedTerms.map((c) => `${c.from} → ${c.to}`).join(", ")})`
            : "";

        reply = isTelugu
          ? `మా ఒంగోలు షోరూమ్ కలెక్షన్‌లో${budgetNote} మీకు సరిపోయే ${products.length} అందుబాటులో ఉన్న స్టైల్స్ ఇక్కడ ఉన్నాయి${correctionNote}. ఏదైనా నచ్చితే నేరుగా WhatsApp ద్వారా సైజు & లభ్యత నిర్ధారించుకోండి.`
          : `I found ${products.length} real in-catalogue ${products.length === 1 ? "match" : "matches"}${budgetNote} from Vishnu Sai Readymades${correctionNote}. Tap any item below to view full details, check sizes, or send a WhatsApp enquiry.`;
      } else if (alternatives.length > 0) {
        const budgetMsg = intent.maxPrice
          ? isTelugu
            ? `${formatINR(intent.maxPrice)} లోపు ఖచ్చితమైన మ్యాచ్ ప్రస్తుతం స్టాక్‌లో లేదు.`
            : `I couldn't find an exact in-catalogue match under ${formatINR(intent.maxPrice)} right now.`
          : isTelugu
          ? "మీ ప్రశ్నకు ఖచ్చితమైన మ్యాచ్ ప్రస్తుతం కనిపించలేదు."
          : "I couldn't find an exact match for that query right now.";
        reply = isTelugu
          ? `${budgetMsg} కానీ ఇవి అందుబాటులో ఉన్న దగ్గరగా ఉండే ప్రత్యామ్నాయాలు — మీరు మా షోరూమ్‌ను WhatsApp లో సంప్రదించి కొత్త స్టాక్ అడగవచ్చు.`
          : `${budgetMsg} Here are our closest available alternatives in stock — or message our Ongole showroom on WhatsApp for newly arrived pieces.`;
      }
    }

    const payload = {
      reply,
      language: lang,
      provider,
      intent: {
        category: intent.category || null,
        colors: intent.colors,
        maxPrice: intent.maxPrice ?? null,
        occasion: intent.occasion || null,
        correctedTerms: intent.correctedTerms,
      },
      products,
      alternatives,
    };

    const duration = Date.now() - start;
    setCached(cacheKey, payload);
    void logAiUsage("vsr_style_ai_chat", provider, message, duration);
    void recordLightweightEventRun(
      "fashion_ai",
      "vsr_style_ai",
      duration,
      `Served ${products.length || alternatives.length} catalogue matches (${provider})`,
      provider === "gemini-2.0-flash" ? 1 : 0
    );
    return NextResponse.json(payload);
  } catch (err) {
    console.error("POST /api/ai/chat error:", err);
    return NextResponse.json(
      { error: "AI assistant unavailable. Please browse collections normally." },
      { status: 500 }
    );
  }
}
