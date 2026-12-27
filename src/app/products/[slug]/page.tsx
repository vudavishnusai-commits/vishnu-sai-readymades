import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, listProducts } from "@/lib/db";
import { ProductDetailClient } from "@/components/ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.name,
    description: `${product.name} — ${product.fabric}, ${product.fit}. Available at Vishnu Sai Readymades, Ongole. Enquire via WhatsApp.`,
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} | Vishnu Sai Readymades`,
      description: product.description,
      images: product.images[0] ? [{ url: product.images[0] }] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const similar = (await listProducts({ category: product.category_slug, limit: 8 }))
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusai-readymades.vercel.app"
  ).replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.name,
        description: product.description,
        category: product.category_name || product.category_slug,
        url: `${siteBase}/products/${product.slug}`,
        image: product.images.map((img) => (img.startsWith("http") ? img : `${siteBase}${img}`)),
        brand: {
          "@type": "Brand",
          name: "Vishnu Sai Readymades",
        },
        offers: {
          "@type": "Offer",
          url: `${siteBase}/products/${product.slug}`,
          priceCurrency: "INR",
          price: product.price,
          itemCondition: "https://schema.org/NewCondition",
          availability:
            product.stock_status === "out_of_stock"
              ? "https://schema.org/OutOfStock"
              : "https://schema.org/InStock",
          seller: {
            "@type": "Organization",
            name: "Vishnu Sai Readymades",
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${siteBase}/` },
          { "@type": "ListItem", position: 2, name: "Collections", item: `${siteBase}/collections` },
          {
            "@type": "ListItem",
            position: 3,
            name: product.category_name || product.category_slug,
            item: `${siteBase}/collections?category=${product.category_slug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: product.name,
            item: `${siteBase}/products/${product.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={product} similar={similar} />
    </>
  );
}
