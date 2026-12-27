import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, rateLimit } from "@/lib/security";
import { logSanitizedAppError } from "@/lib/agents/manager";

const errorSchema = z.object({
  source: z.string().trim().min(2).max(40).default("client"),
  route: z.string().trim().max(120).optional(),
  message: z.string().trim().min(2).max(240),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`err-report:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  try {
    const parsed = errorSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    await logSanitizedAppError(parsed.data.source, parsed.data.route ?? null, parsed.data.message);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
