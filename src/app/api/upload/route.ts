import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/authorization";
import { getClientIp, matchesImageMagicBytes, rateLimit } from "@/lib/security";
import { isSupabaseConfigured, uploadToSupabaseStorage } from "@/lib/supabase-admin";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const guard = await requireRole(req, ["owner", "manager"]);
  if (!guard.ok) return guard.response;
  const admin = guard.admin;

  const ip = getClientIp(req);
  const rl = rateLimit(`admin-upload:${ip}:${admin.id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Upload rate limit exceeded." }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll("files");
    const single = formData.get("file");
    const allFiles = [...files, ...(single ? [single] : [])].filter(
      (f): f is File => f instanceof File && f.size > 0
    );

    if (allFiles.length === 0) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }
    if (allFiles.length > 8) {
      return NextResponse.json({ error: "Maximum 8 images per upload." }, { status: 400 });
    }

    const uploadedUrls: string[] = [];

    for (const file of allFiles) {
      const ext = ALLOWED_TYPES[file.type];
      if (!ext) {
        return NextResponse.json(
          { error: `Unsupported file type: ${file.type}. Use JPG, PNG, WebP, or AVIF.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json(
          { error: `File "${file.name}" exceeds 5 MB limit.` },
          { status: 400 }
        );
      }

      const buf = Buffer.from(await file.arrayBuffer());
      if (!matchesImageMagicBytes(buf, file.type)) {
        return NextResponse.json(
          { error: `File "${file.name}" does not have a valid image header.` },
          { status: 400 }
        );
      }

      const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
      if (isSupabaseConfigured()) {
        const publicUrl = await uploadToSupabaseStorage({
          bucket: "product-images",
          objectPath: filename,
          bytes: buf,
          contentType: file.type === "image/jpg" ? "image/jpeg" : file.type,
        });
        uploadedUrls.push(publicUrl);
      } else {
        const uploadDir = path.join(process.cwd(), "public", "uploads");
        fs.mkdirSync(uploadDir, { recursive: true });
        const target = path.join(uploadDir, filename);
        fs.writeFileSync(target, buf);
        uploadedUrls.push(`/uploads/${filename}`);
      }
    }

    return NextResponse.json({
      ok: true,
      url: uploadedUrls[0],
      urls: uploadedUrls,
      storage: isSupabaseConfigured() ? "supabase" : "local",
    });
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
