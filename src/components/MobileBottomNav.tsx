"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Grid2X2, Heart, Home, Phone, ShoppingBag } from "lucide-react";
import { useStore } from "./StoreProvider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { wishlist, bagCount } = useStore();

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register")
  )
    return null;

  const items = [
    { href: "/", label: "Home", icon: Home, badge: 0 },
    { href: "/collections", label: "Collections", icon: Grid2X2, badge: 0 },
    { href: "/wishlist", label: "Wishlist", icon: Heart, badge: wishlist.length },
    { href: "/enquiry-bag", label: "Bag", icon: ShoppingBag, badge: bagCount },
    { href: "/store", label: "Contact", icon: Phone, badge: 0 },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-[#d4af37]/25 bg-[#09090c]/92 backdrop-blur-xl pb-safe"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-2 pt-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
                active ? "text-[#f1d78a]" : "text-[#9f988b] hover:text-[#e5d8b8]"
              }`}
            >
              <div className="relative">
                <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.7} />
                {item.badge > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-metallic px-1 text-[9px] font-bold text-[#09090b]">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-[0.04em]">
                {item.label}
              </span>
              {active && (
                <span className="absolute bottom-0 h-0.5 w-6 rounded-full bg-gold-metallic" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
