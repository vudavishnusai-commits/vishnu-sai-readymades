import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Category } from "@/lib/types";
import { TiltCard } from "./TiltCard";

export function CategoryCard({ category }: { category: Category }) {
  const featuredGlow = Boolean(category.badge);

  return (
    <TiltCard maxTilt={8} className="group rounded-2xl">
      <Link
        href={`/collections?category=${category.slug}`}
        className={`metallic-sweep relative flex aspect-[3/4] w-full flex-col justify-end overflow-hidden rounded-2xl border bg-[#0e0e12] shadow-[0_22px_55px_-20px_rgba(0,0,0,0.88)] transition-all duration-500 hover:border-[#f1d78a]/80 hover:shadow-[0_26px_65px_-16px_rgba(212,175,55,0.36)] ${
          featuredGlow ? "md:animate-border-glow border-[#d4af37]/30" : "border-[#d4af37]/25"
        }`}
      >
        <Image
          src={category.image_url}
          alt={category.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          quality={68}
          className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
        />

        {/* Golden ambient spotlight pool */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute -top-12 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(241,215,138,0.22),transparent_70%)] opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/45 to-transparent opacity-92 transition-opacity duration-500 group-hover:opacity-82" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f1d78a]/60 to-transparent opacity-60 group-hover:opacity-100 transition-opacity" />

        {category.badge && (
          <span className="absolute left-3 top-3 z-10 rounded-full border border-[#d4af37]/55 bg-[#09090b]/90 px-2.5 py-0.5 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f1d78a] depth-layer-sm">
            {category.badge}
          </span>
        )}

        <div className="relative z-10 p-4 sm:p-5 depth-layer-md transition-transform duration-300 group-hover:-translate-y-1">
          {typeof category.product_count === "number" && (
            <p className="mb-1 text-[10px] uppercase tracking-[0.22em] text-[#d4af37]/92">
              {category.product_count} {category.product_count === 1 ? "Style" : "Styles"}
            </p>
          )}
          <h3 className="font-display text-lg sm:text-xl font-medium tracking-[0.06em] text-[#faf7f0] group-hover:text-[#f3dc94] transition-colors">
            {category.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs text-[#bbb3a2] leading-relaxed">
            {category.description}
          </p>

          <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#d4af37]/48 bg-[#111115]/90 px-3 py-1.5 text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f1d78a] transition-all duration-300 group-hover:bg-gold-metallic group-hover:text-[#09090b] group-hover:border-transparent group-hover:shadow-[0_0_22px_-4px_rgba(241,215,138,0.7)]">
            Explore Collection
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
