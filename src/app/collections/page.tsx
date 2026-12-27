import { Suspense } from "react";
import type { Metadata } from "next";
import { getFilterFacets, listCategories, listProducts } from "@/lib/db";
import { CollectionsClient } from "@/components/CollectionsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections | Luxury Men's, Traditional & Kids' Wear",
  description:
    "Explore men's shirts, T-shirts, selvedge jeans, formal trousers, cargo pants, hoodies, jackets, traditional silk kurtas, and kids' festive wear at Vishnu Sai Readymades, Ongole.",
  alternates: {
    canonical: "/collections",
  },
};

export default async function CollectionsPage() {
  const [categories, products, facets] = await Promise.all([
    listCategories(),
    listProducts(),
    getFilterFacets(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 pt-32 pb-20">
          <div className="h-10 w-64 rounded skeleton-gold mb-8" />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="aspect-[3/4] rounded-2xl skeleton-gold" />
            ))}
          </div>
        </div>
      }
    >
      <CollectionsClient
        categories={categories}
        initialProducts={products}
        facets={facets}
      />
    </Suspense>
  );
}
