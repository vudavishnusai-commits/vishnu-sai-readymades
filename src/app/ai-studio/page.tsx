import { Suspense } from "react";
import type { Metadata } from "next";
import { listProducts } from "@/lib/db";
import { AIStudioClient } from "@/components/AIStudioClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "VSR AI Fashion Studio | Outfit Generator & Visual Search",
  description:
    "Create complete outfits from live Ongole store inventory, search visually with privacy-first image matching, or preview styles in our optional Virtual Try-On studio.",
  alternates: {
    canonical: "/ai-studio",
  },
};

export default async function AIStudioPage() {
  const products = await listProducts();
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 pt-32 pb-20">
          <div className="h-12 w-72 rounded skeleton-gold mb-6" />
          <div className="h-80 rounded-3xl skeleton-gold" />
        </div>
      }
    >
      <AIStudioClient allProducts={products} />
    </Suspense>
  );
}
