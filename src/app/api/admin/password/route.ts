import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { requireRole } from "@/lib/authorization";
import { getLocalAuthDb } from "@/lib/local-auth-db";
import { getClientIp, rateLimit } from "@/lib/security";

const schema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12, "New password must be at least 12 characters.").max(200),
});

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  const admin = guard.admin;

  const ip = getClientIp(req);
  const rl = rateLimit(`admin-pw:${ip}:${admin.id}`, 5, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many password change attempts." }, { status: 429 });
  }

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password input." },
        { status: 400 }
      );
    }

    const db = getLocalAuthDb();
    if (!db) {
      return NextResponse.json(
        { error: "Password changes are managed through Supabase Auth in cloud mode." },
        { status: 400 }
      );
    }
    const row = db
      .prepare("SELECT password_hash FROM admins WHERE id = ?")
      .get(admin.id) as { password_hash: string } | undefined;

    if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
    }

    const nextHash = hashPassword(parsed.data.newPassword);
    db.prepare("UPDATE admins SET password_hash = ? WHERE id = ?").run(nextHash, admin.id);
    // Invalidate all existing sessions to force clean re-auth after rotation
    db.prepare("DELETE FROM sessions WHERE admin_id = ?").run(admin.id);

    return NextResponse.json({ ok: true, message: "Password rotated. Please sign in again." });
  } catch (err) {
    console.error("POST /api/admin/password error:", err);
    return NextResponse.json({ error: "Failed to update password." }, { status: 500 });
  }
}
