import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getStoreSettings } from "@/lib/db";
import { StoreProvider } from "@/components/StoreProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { EnquiryBagDrawer } from "@/components/EnquiryBagDrawer";
import { WhatsAppPreviewModal } from "@/components/WhatsAppPreviewModal";
import { SiteFooter } from "@/components/SiteFooter";
import { ToastContainer } from "@/components/ToastContainer";
import { BrandIntroOverlay } from "@/components/BrandIntroOverlay";
import { ScrollProgressBar } from "@/components/ScrollProgressBar";
import { VSRStyleAI } from "@/components/VSRStyleAI";
import { CompareBar } from "@/components/CompareBar";
import { PwaRegistrar } from "@/components/PwaRegistrar";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#070707",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusai-readymades.vercel.app"
  ),
  title: {
    default: "Vishnu Sai Readymades | Luxury Clothing Store in Ongole",
    template: "%s | Vishnu Sai Readymades",
  },
  description:
    "Vishnu Sai Readymades in Ongole, Andhra Pradesh — luxury men's shirts, T-shirts, jeans, trousers, cargo pants, hoodies, jackets, traditional wear & kids' wear. Browse & enquire via WhatsApp or visit our showroom.",
  keywords: [
    "Vishnu Sai Readymades",
    "Vishnu Sai Readymades Ongole",
    "Readymade clothing store in Ongole",
    "Men's clothing store in Ongole",
    "Fashion store in Ongole",
    "Shirts and jeans in Ongole",
    "Traditional wear Ongole",
    "Luxury menswear Andhra Pradesh",
  ],
  openGraph: {
    title: "Vishnu Sai Readymades — Style That Defines You.",
    description:
      "Discover luxury men's shirts, denim, formal trousers, evening jackets, traditional silk kurtas, and kids' festive wear at Vishnu Sai Readymades, Ongole.",
    type: "website",
    locale: "en_IN",
    siteName: "Vishnu Sai Readymades",
    images: [
      {
        url: "/images/lookbook-banner.jpg",
        width: 1200,
        height: 675,
        alt: "Vishnu Sai Readymades Luxury Fashion Collection",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vishnu Sai Readymades | Ongole",
    description: "Style That Defines You.",
    images: ["/images/lookbook-banner.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg" }],
  },
  manifest: "/manifest.json",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getStoreSettings();

  const siteBase = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://vishnusai-readymades.vercel.app"
  ).replace(/\/+$/, "");
  const waDigits = (settings.whatsapp_raw || "").replace(/\D/g, "");
  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ClothingStore",
        "@id": `${siteBase}/#store`,
        name: settings.store_name,
        description: settings.about_story,
        image: `${siteBase}/images/store-interior.jpg`,
        ...(settings.phone_display && !settings.phone_display.startsWith("[")
          ? { telephone: settings.phone_display }
          : {}),
        ...(settings.email && !settings.email.startsWith("[")
          ? { email: settings.email }
          : {}),
        ...(settings.maps_directions_url ? { hasMap: settings.maps_directions_url } : {}),
        ...(waDigits.length >= 10 ? { sameAs: [`https://wa.me/${waDigits}`] } : {}),
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          ...(settings.phone_display && !settings.phone_display.startsWith("[")
            ? { telephone: settings.phone_display }
            : {}),
          ...(settings.email && !settings.email.startsWith("[")
            ? { email: settings.email }
            : {}),
          areaServed: `${settings.city}, ${settings.state}, India`,
          availableLanguage: ["English", "Telugu"],
        },
        address: {
          "@type": "PostalAddress",
          ...(settings.address_line1 && !settings.address_line1.startsWith("[")
            ? {
                streetAddress: [settings.address_line1, settings.address_line2]
                  .filter((v) => v && !v.startsWith("["))
                  .join(", "),
              }
            : {}),
          addressLocality: settings.city,
          addressRegion: settings.state,
          postalCode: "523280",
          addressCountry: "IN",
        },
        priceRange: "₹₹ - ₹₹₹",
        currenciesAccepted: "INR",
        url: siteBase,
      },
      {
        "@type": "WebSite",
        "@id": `${siteBase}/#website`,
        url: siteBase,
        name: settings.store_name,
        publisher: { "@id": `${siteBase}/#store` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteBase}/collections?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html lang="en" className="dark">
      <head>
        <link rel="alternate" type="text/plain" title="AI & Agentic Browsing Catalog Guide" href="/llms.txt" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          id="vsr-google-fonts"
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
          media="print"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var l=document.getElementById('vsr-google-fonts');if(!l)return;var s=function(){l.media='all';};if(l.sheet){s();}else{l.addEventListener('load',s);setTimeout(s,1500);}})();`,
          }}
        />
        <noscript>
          <link
            href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap"
            rel="stylesheet"
          />
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
      </head>
      <body className="min-h-dvh flex flex-col bg-[#070707] text-[#f8f5ee] antialiased overflow-x-clip">
        <StoreProvider initialSettings={settings}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-lg focus:bg-[#d4af37] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#09090b]"
          >
            Skip to main content
          </a>
          <ScrollProgressBar />
          <BrandIntroOverlay enabled={settings.intro_enabled} storeName={settings.store_name} />
          <SiteHeader />
          <main id="main-content" className="flex-1 pb-24 lg:pb-0">{children}</main>
          <SiteFooter />
          <MobileBottomNav />
          <FloatingWhatsApp />
          <VSRStyleAI />
          <CompareBar />
          <PwaRegistrar />
          <EnquiryBagDrawer />
          <WhatsAppPreviewModal />
          <ToastContainer />
        </StoreProvider>
      </body>
    </html>
  );
}
