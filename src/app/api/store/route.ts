import { NextResponse } from "next/server";
import { getStoreSettings, listBanners, listOffers, listTestimonials } from "@/lib/db";

export async function GET() {
  try {
    const [settings, banners, offers, testimonials] = await Promise.all([
      getStoreSettings(),
      listBanners(true),
      listOffers(true),
      listTestimonials(true),
    ]);
    return NextResponse.json(
      {
        settings,
        banners,
        offers,
        testimonials,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/store error:", err);
    return NextResponse.json({ error: "Failed to load store info" }, { status: 500 });
  }
}
