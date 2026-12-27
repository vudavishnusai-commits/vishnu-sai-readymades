import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateOutfitCombination } from "@/lib/ai-engine";
import { logAiUsage } from "@/lib/db";
import { getClientIp, rateLimit } from "@/lib/security";

const schema = z.object({
  occasion: z.string().min(2).max(80),
  budget: z.number().min(1000).max(50000),
  color: z.string().max(40).optional(),
  style: z.string().max(40).optional(),
  size: z.string().max(20).optional(),
});

export async function POST(req: NextRequest) {
  const start = Date.now();
  const ip = getClientIp(req);
  const rl = rateLimit(`ai-outfit:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please pause briefly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid outfit criteria" }, { status: 400 });
    }
    const result = await generateOutfitCombination(parsed.data);
    void logAiUsage(
      "outfit_generator",
      "local-catalog-ai",
      `${parsed.data.occasion} ₹${parsed.data.budget}`,
      Date.now() - start
    );
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/ai/outfit error:", err);
    return NextResponse.json({ error: "Failed to generate outfit" }, { status: 500 });
  }
}
