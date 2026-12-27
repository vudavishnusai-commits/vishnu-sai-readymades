import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentAdmin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/supabase-auth";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Crown,
  Gem,
  MapPin,
  MessageCircle,
  Phone,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Tag,
} from "lucide-react";
import {
  getStoreSettings,
  listBanners,
  listCategories,
  listOffers,
  listProducts,
  listTestimonials,
} from "@/lib/db";
import { CategoryCard } from "@/components/CategoryCard";
import { ProductCard } from "@/components/ProductCard";
import { BrandLogo } from "@/components/BrandLogo";
import { RecommendedSection } from "@/components/RecommendedSection";
import { RecentlyViewedSection } from "@/components/RecentlyViewedSection";
import { Hero3DButton, Hero3DLayer } from "@/components/Hero3DLayer";
import { StoreContactButtons } from "@/components/StoreContactButtons";
import { GoldenSweepDivider } from "@/components/LuxuryMotion";
import { getDirectionsHref, isGoogleMapsEmbedUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vishnu Sai Readymades | Luxury Clothing Store in Ongole",
  description:
    "Vishnu Sai Readymades in Ongole, Andhra Pradesh — luxury men's shirts, T-shirts, jeans, trousers, cargo pants, hoodies, jackets, traditional silk kurtas & kids' wear. Browse & enquire via WhatsApp.",
  alternates: {
    canonical: "/",
  },
};

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  href,
  ctaLabel = "View All",
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  href?: string;
  ctaLabel?: string;
}) {
  return (
    <div className="mb-8 sm:mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
          <span className="h-px w-6 bg-gradient-to-r from-[#d4af37] to-[#f1d78a]" />
          {eyebrow}
        </p>
        <h2 className="mt-2 font-display text-2xl sm:text-4xl font-medium tracking-[0.06em] text-[#faf7f0]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 max-w-xl text-sm text-[#a8a194] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#d4af37]/35 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f1d78a] hover:border-[#f1d78a] hover:bg-[#d4af37]/10 transition-all shrink-0 touch-press"
        >
          {ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  // Require sign-in first when opening the root URL; after login, customers return to "/"
  // and authorized administrators go to "/admin".
  const [localAdmin, authState] = await Promise.all([
    getCurrentAdmin(),
    getAuthenticatedMember(),
  ]);
  if (!localAdmin && !authState.member) {
    redirect(authState.expired ? "/login?status=expired" : "/login");
  }

  const [categories, newArrivalsPool, trendingPool, bestsellersPool, offers, banners, testimonials, settings] =
    await Promise.all([
      listCategories(),
      listProducts({ newArrival: true, limit: 12 }),
      listProducts({ trending: true, limit: 12 }),
      listProducts({ bestseller: true, limit: 12 }),
      listOffers(true),
      listBanners(true),
      listTestimonials(true),
      getStoreSettings(),
    ]);

  // Reduce repeated products across New Arrivals, Trending, and Best-Sellers
  const usedHomeIds = new Set<number>();
  const pickDistinct = (pool: typeof newArrivalsPool, count = 4) => {
    const fresh = pool.filter((p) => !usedHomeIds.has(p.id));
    const chosen = fresh.slice(0, count);
    if (chosen.length < count) {
      for (const p of pool) {
        if (chosen.length >= count) break;
        if (!chosen.some((c) => c.id === p.id)) chosen.push(p);
      }
    }
    for (const p of chosen) usedHomeIds.add(p.id);
    return chosen;
  };
  const newArrivals = pickDistinct(newArrivalsPool, 4);
  const trending = pickDistinct(trendingPool, 4);
  const bestsellers = pickDistinct(bestsellersPool, 4);
  const activeBanner = banners[0];

  return (
    <div className="relative overflow-x-clip">
      {/* 1. PREMIUM FULL-SCREEN CINEMATIC HERO (Zero-JS LCP + Optional On-Demand 3D) */}
      <section className="relative flex min-h-[100svh] w-full items-center overflow-hidden pt-20">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/lookbook-banner.jpg"
            alt="Vishnu Sai Readymades Luxury Fashion Showcase"
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            quality={68}
            className="object-cover object-center opacity-58 scale-105"
          />
          <Hero3DLayer />
        </div>

        {/* Soft Ambient Golden Glow Pool */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-[20%] z-[1] hidden md:block h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.22),transparent_68%)]"
        />

        {/* Cinematic dark gradients for crisp foreground legibility */}
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-r from-[#070707]/95 via-[#070707]/70 to-transparent" />
        <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#070707] via-transparent to-[#070707]/50" />

        {/* Subtle Floating Glass Accents on Desktop */}
        <div className="pointer-events-none absolute right-10 top-28 z-[2] hidden xl:flex flex-col gap-3">
          <div className="glass-panel rounded-2xl px-4 py-3 animate-float-slow">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#d4af37]">Curated Collection</p>
            <p className="mt-0.5 font-display text-sm text-[#f8f5ee]">Obsidian &amp; Gold Edit</p>
          </div>
        </div>
        <div className="pointer-events-none absolute right-14 bottom-24 z-[2] hidden xl:block">
          <div
            className="glass-panel rounded-2xl px-4 py-3 animate-float-slow"
            style={{ animationDelay: "1.4s" }}
          >
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#d4af37]">Ongole Showroom</p>
            <p className="mt-0.5 text-xs text-[#e8d9b5]">Personal Fitting • WhatsApp Reserve</p>
          </div>
        </div>

        {/* Immediate First-Paint Foreground Copy */}
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-28 sm:py-16 lg:py-20">
          <div className="max-w-2xl">
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <BrandLogo compact idSuffix="hero" />
              <span className="inline-flex items-center gap-2 rounded-full border border-[#d4af37]/42 bg-[#121216]/80 px-3.5 py-1 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.24em] text-[#f1d78a]">
                <Sparkles className="h-3 w-3 text-[#d4af37]" />
                {settings.city}, {settings.state}
              </span>
            </div>

            <h1
              style={{ textShadow: "0 10px 28px rgba(0,0,0,0.85)" }}
              className="font-display text-[32px] sm:text-6xl lg:text-[66px] font-semibold leading-[1.08] tracking-[0.04em] sm:tracking-[0.06em] text-gold-animated break-words"
            >
              {settings.hero_heading || "VISHNU SAI READYMADES"}
            </h1>

            <p className="mt-4 font-editorial text-2xl sm:text-3xl italic tracking-[0.04em] text-[#f4ead4]">
              {settings.hero_tagline || "Style That Defines You."}
            </p>

            <p className="mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-[#bdb5a5]">
              Discover refined menswear, crisp formal shirts, tailored streetwear, royal festive kurtas, and kids&apos; celebration wear — curated for comfortable style and personal in-store trials in Ongole.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4">
              <Link
                href="/collections"
                className="btn-gold-shimmer md:btn-gold-auto-sheen inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-4 text-xs uppercase tracking-[0.18em] touch-press"
              >
                Explore Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/store"
                className="btn-outline-gold inline-flex items-center justify-center gap-2.5 rounded-full px-8 py-4 text-xs font-semibold uppercase tracking-[0.18em] touch-press"
              >
                <Store className="h-4 w-4" />
                Visit Our Store
              </Link>
              <Hero3DButton />
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.18em] text-[#b4ab98]">
              <span className="inline-flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5 text-[#d4af37]" /> 12 Curated Categories
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-[#d4af37]" /> Instant WhatsApp Enquiry
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#d4af37]" /> Authentic Quality Assured
              </span>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="hidden sm:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex-col items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-[#a59d8d]">
          <span>Scroll to Explore</span>
          <div className="h-7 w-px bg-gradient-to-b from-[#d4af37] to-transparent" />
        </div>
      </section>

      {/* Infinite GPU-Smooth Luxury Marquee Ticker */}
      <div className="vsr-marquee-wrap relative border-y border-[#d4af37]/25 bg-[#0b0b0e]/92 py-3.5 overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#070707] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#070707] to-transparent" />
        <div className="vsr-marquee-track text-[11px] font-medium uppercase tracking-[0.26em] text-[#e5cf94]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={dup === 1}>
              <span>Men&apos;s Luxury Shirts</span>
              <span className="text-[#d4af37]/55">◆</span>
              <span>Selvedge Denim</span>
              <span className="text-[#d4af37]/55">◆</span>
              <span>Evening Blazers</span>
              <span className="text-[#d4af37]/55">◆</span>
              <span>Royal Silk Kurtas</span>
              <span className="text-[#d4af37]/55">◆</span>
              <span>Utility Cargo Pants</span>
              <span className="text-[#d4af37]/55">◆</span>
              <span>Kids&apos; Festive Wear</span>
              <span className="text-[#d4af37]/55">◆</span>
              <span>Ongole Flagship Showroom</span>
              <span className="text-[#d4af37]/55">◆</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. SHOP BY CATEGORY */}
      <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHeading
          eyebrow="Curated Departments"
          title="Shop By Category"
          subtitle="Explore every wardrobe chapter — from razor-sharp dress shirts and evening blazers to everyday luxury streetwear and festive Indian couture."
          href="/collections"
          ctaLabel="All Collections"
        />
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((cat) => (
            <CategoryCard key={cat.id} category={cat} />
          ))}
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 4. NEW ARRIVALS */}
      <section className="cv-auto relative py-16 sm:py-20 bg-gradient-to-b from-transparent via-[#0f0f13]/70 to-transparent">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Just Landed"
            title="New Arrivals"
            subtitle="Fresh seasonal pieces now on display at our Ongole showroom — reserve your preferred size via WhatsApp."
            href="/collections?category=new-arrivals"
            ctaLabel="Shop New Arrivals"
          />
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 5. TRENDING COLLECTIONS */}
      <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <SectionHeading
          eyebrow="Most Enquired"
          title="Trending Collections"
          subtitle="The silhouettes Ongole customers are saving and enquiring about most this season."
          href="/collections?category=trending-collections"
          ctaLabel="See Trending"
        />
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {trending.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* AI PERSONALIZED RECOMMENDATIONS & COMPLETE YOUR LOOK */}
      <RecommendedSection />

      {/* RECENTLY VIEWED PRODUCTS */}
      <RecentlyViewedSection />

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 6. BEST-SELLING PRODUCTS */}
      <section className="cv-auto relative py-16 sm:py-20 bg-gradient-to-b from-transparent via-[#100f0b]/60 to-transparent">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Showroom Icons"
            title="Best-Selling Products"
            subtitle="Proven favourites praised for tailored fit, breathable fabric, and effortless luxury presence."
            href="/collections?sort=popular"
            ctaLabel="Explore Icons"
          />
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {bestsellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 7. EXCLUSIVE OFFERS (Zero-JS Server Rendered) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <SectionHeading
          eyebrow="Showroom Privileges"
          title="Exclusive Offers"
          subtitle="Visit our store in Ongole or message us on WhatsApp to unlock curated seasonal bundles."
          href="/collections?category=special-offers"
          ctaLabel="View Offer Pieces"
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="group metallic-sweep glass-panel relative flex h-full flex-col overflow-hidden rounded-2xl border-[#d4af37]/30 transition-all hover:border-[#f1d78a]/75"
            >
              <div className="relative h-48 overflow-hidden">
                <Image
                  src={offer.image_url}
                  alt={offer.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  quality={65}
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-106"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d10] via-[#0d0d10]/35 to-transparent" />
                <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-gold-metallic px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#09090b]">
                  <Tag className="h-3 w-3" /> {offer.discount_label}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#d4af37]">
                  {offer.valid_until}
                </p>
                <h3 className="mt-1.5 font-display text-lg text-[#faf7f0]">{offer.title}</h3>
                <p className="mt-2 flex-1 text-xs sm:text-sm leading-relaxed text-[#aca597]">
                  {offer.description}
                </p>
                <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                  {offer.code && (
                    <span className="rounded-md border border-dashed border-[#d4af37]/50 bg-[#d4af37]/8 px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] text-[#f1d78a]">
                      {offer.code}
                    </span>
                  )}
                  <Link
                    href={
                      offer.category_slug
                        ? `/collections?category=${offer.category_slug}`
                        : "/collections?category=special-offers"
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#f1d78a] hover:text-white"
                  >
                    Explore <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 8. PREMIUM FASHION LOOKBOOK (Zero-JS Server Rendered) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <SectionHeading
          eyebrow="Editorial Campaign"
          title="Premium Fashion Lookbook"
          subtitle="Sharp black tailoring, festive zari craftsmanship, and luminous champagne silks styled for modern Indian wardrobes."
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 relative min-h-[340px] sm:min-h-[440px] overflow-hidden rounded-3xl border border-[#d4af37]/30 group">
            <Image
              src={activeBanner?.image_url || "/images/lookbook-banner.jpg"}
              alt={activeBanner?.title || "Vishnu Sai Readymades Lookbook"}
              fill
              sizes="(max-width: 1024px) 100vw, 66vw"
              quality={68}
              className="object-cover object-center transition-transform duration-700 group-hover:scale-105 md:animate-ken-burns"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/95 via-[#060608]/40 to-transparent" />
            <div className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-10">
              <p className="text-[11px] uppercase tracking-[0.26em] text-[#f1d78a]">
                {activeBanner?.eyebrow || "SIGNATURE CAPSULE"}
              </p>
              <h3 className="mt-2 max-w-xl font-display text-2xl sm:text-4xl text-[#faf7f0]">
                {activeBanner?.title || "The Obsidian & Gold Evening Edit"}
              </h3>
              <p className="mt-2 max-w-lg text-sm text-[#cec5b2]">
                {activeBanner?.subtitle ||
                  "Refined silhouettes curated for weddings, celebrations, and elevated nights in Ongole."}
              </p>
              <Link
                href={activeBanner?.cta_href || "/collections?category=jackets"}
                className="btn-gold-shimmer mt-5 inline-flex w-fit items-center gap-2 rounded-full px-6 py-3 text-xs uppercase tracking-[0.16em]"
              >
                {activeBanner?.cta_label || "Explore Evening Edit"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
            <Link
              href="/collections?category=traditional-wear"
              className="metallic-sweep relative flex h-full min-h-[210px] overflow-hidden rounded-3xl border border-[#d4af37]/25 group"
            >
              <Image
                src="/images/traditional-wear.jpg"
                alt="Royal Festive Kurta Lookbook"
                fill
                sizes="(max-width: 1024px) 50vw, 33vw"
                quality={65}
                className="object-cover object-top transition-transform duration-700 group-hover:scale-106"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/90 via-transparent to-transparent" />
              <div className="relative z-10 flex h-full flex-col justify-end p-5">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#d4af37]">
                  Festive Couture
                </p>
                <p className="font-display text-lg text-[#faf7f0]">Silk &amp; Zari Sets</p>
              </div>
            </Link>
            <Link
              href="/collections?category=mens-shirts"
              className="metallic-sweep relative flex h-full min-h-[210px] overflow-hidden rounded-3xl border border-[#d4af37]/25 group"
            >
              <Image
                src="/images/new-arrivals.jpg"
                alt="Luxury Shirt Lookbook"
                fill
                sizes="(max-width: 1024px) 50vw, 33vw"
                quality={65}
                className="object-cover object-top transition-transform duration-700 group-hover:scale-106"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/90 via-transparent to-transparent" />
              <div className="relative z-10 flex h-full flex-col justify-end p-5">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#d4af37]">
                  Modern Tailoring
                </p>
                <p className="font-display text-lg text-[#faf7f0]">Evening Shirts</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 9. WHY CHOOSE US (Zero-JS Server Rendered) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <SectionHeading
          eyebrow="The Vishnu Sai Standard"
          title="Why Choose Us"
          subtitle="Elevated fashion retail crafted around trust, fabric integrity, and personal showroom care."
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Gem,
              title: "Curated Luxury Fabrics",
              desc: "Handpicked satin cotton, mercerized Supima-grade knits, tropical wool blends, selvedge denim, and pure festive silks.",
            },
            {
              icon: Ruler,
              title: "Personal Fitting Guidance",
              desc: "Try silhouettes directly at our Ongole showroom with honest sizing and pairing advice from our experienced team.",
            },
            {
              icon: MessageCircle,
              title: "Effortless WhatsApp Reserve",
              desc: "Build your Enquiry Bag online and verify stock, colour, and sizes on WhatsApp before stepping into the store.",
            },
            {
              icon: Crown,
              title: "Wardrobe Under One Roof",
              desc: "From crisp boardroom shirts and trending cargo pants to royal wedding kurtas and kids' celebration wear.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="glass-panel h-full rounded-2xl p-6 transition-all hover:border-[#d4af37]/55 hover:-translate-y-1"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 text-[#f1d78a]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base text-[#faf7f0]">{item.title}</h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#a8a194]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. ABOUT VISHNU SAI READYMADES (Zero-JS Server Rendered) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="glass-panel grid grid-cols-1 lg:grid-cols-2 overflow-hidden rounded-3xl border-[#d4af37]/30">
          <div className="relative min-h-[300px] lg:min-h-[440px] overflow-hidden">
            <Image
              src="/images/store-interior.jpg"
              alt="Vishnu Sai Readymades Luxury Showroom Interior"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              quality={68}
              className="object-cover transition-transform duration-1000 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090b]/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0d0d10]/85" />
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#d4af37]">
              Our Story • {settings.city}
            </p>
            <h2 className="mt-3 font-display text-2xl sm:text-4xl text-[#faf7f0]">
              About {settings.store_name}
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#bdb5a5]">
              {settings.about_story}
            </p>
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#d4af37]/20 pt-6">
              <div>
                <p className="font-display text-2xl sm:text-3xl text-gold-gradient">12+</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9e988c]">Categories</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl text-gold-gradient">100%</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9e988c]">In-Store Care</p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl text-gold-gradient">Direct</p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9e988c]">WhatsApp Help</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 11. CUSTOMER TESTIMONIALS (Zero-JS Server Rendered) */}
      <section className="cv-auto mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <SectionHeading
          eyebrow="Client Voices"
          title="Customer Testimonials"
          subtitle="Trusted by families, professionals, and style enthusiasts across Ongole and Prakasam District."
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="glass-panel h-full rounded-2xl p-6 flex flex-col justify-between transition-all hover:border-[#d4af37]/45"
            >
              <div>
                <div className="mb-4 flex items-center gap-1 text-[#d4af37]">
                  {Array.from({ length: Math.min(5, t.rating || 5) }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="font-editorial text-lg italic leading-relaxed text-[#f0e8d7]">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-white/10">
                <p className="font-display text-sm text-[#f1d78a]">{t.author}</p>
                <p className="text-xs text-[#9b9589]">{t.location}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <GoldenSweepDivider className="mx-auto max-w-7xl" />

      {/* 12. STORE LOCATION & DIRECTIONS + 13. CONTACT & WHATSAPP */}
      <section className="cv-auto relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 overflow-hidden">
        <SectionHeading
          eyebrow="Visit The Showroom"
          title="Store Location & Contact"
          subtitle="Walk in for personalized styling, fabric inspection, and effortless fitting in Ongole."
          href="/store"
          ctaLabel="Full Store Info"
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 min-w-0 glass-panel rounded-3xl p-5 sm:p-8 flex flex-col justify-between space-y-6 overflow-hidden">
            <div className="space-y-5 min-w-0">
              <div>
                <h3 className="font-display text-xl text-gold-gradient break-words">
                  {settings.store_name}
                </h3>
                <p className="text-xs uppercase tracking-[0.2em] text-[#b4ab98] mt-1">
                  {settings.city}, {settings.state}, {settings.country}
                </p>
              </div>

              <div className="space-y-3.5 text-sm min-w-0">
                <div className="flex items-start gap-3 min-w-0">
                  <MapPin className="h-4 w-4 text-[#d4af37] shrink-0 mt-1" />
                  <div className="text-[#d6cebe] min-w-0 break-words">
                    <p>{settings.address_line1}</p>
                    {settings.address_line2 && (
                      <p className="text-xs text-[#a5a095]">{settings.address_line2}</p>
                    )}
                    {settings.landmark && (
                      <p className="text-xs text-[#a5a095]">{settings.landmark}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3 min-w-0">
                  <Clock className="h-4 w-4 text-[#d4af37] shrink-0 mt-1" />
                  <p className="text-[#d6cebe] min-w-0 break-words">{settings.opening_hours}</p>
                </div>
                <div className="flex items-center gap-3 min-w-0">
                  <Phone className="h-4 w-4 text-[#d4af37] shrink-0" />
                  <span className="text-[#d6cebe] min-w-0 break-words">
                    {settings.phone_display}
                  </span>
                </div>
              </div>
            </div>

            <StoreContactButtons />
          </div>

          <div className="lg:col-span-7 relative min-h-[320px] overflow-hidden rounded-3xl border border-[#d4af37]/30 bg-[#0d0d11]">
            {isGoogleMapsEmbedUrl(settings.maps_embed_url) ? (
              <iframe
                src={settings.maps_embed_url}
                title="Vishnu Sai Readymades Location Map"
                className="h-full w-full min-h-[340px] border-0 grayscale-[35%] contrast-[1.05]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <div className="relative flex h-full min-h-[340px] w-full flex-col items-center justify-center p-8 text-center">
                <Image
                  src="/images/store-interior.jpg"
                  alt="Ongole showroom preview"
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  quality={55}
                  className="object-cover opacity-30"
                />
                <div className="relative z-10 glass-panel rounded-2xl p-6 max-w-md border-[#d4af37]/40">
                  <MapPin className="mx-auto h-8 w-8 text-[#d4af37]" />
                  <h4 className="mt-3 font-display text-lg text-[#faf7f0]">
                    Ongole, Andhra Pradesh
                  </h4>
                  <p className="mt-1.5 text-xs text-[#c5bca8] leading-relaxed">
                    Open our verified showroom location directly in Google Maps for turn-by-turn directions.
                  </p>
                  <a
                    href={getDirectionsHref(settings.maps_directions_url, settings.maps_embed_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold-shimmer mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[11px] uppercase tracking-[0.14em]"
                  >
                    Open Google Maps Directions <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
