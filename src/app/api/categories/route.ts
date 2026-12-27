import { NextResponse } from "next/server";
import { listCategories } from "@/lib/db";

export async function GET() {
  try {
    return NextResponse.json(
      { categories: await listCategories() },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}
