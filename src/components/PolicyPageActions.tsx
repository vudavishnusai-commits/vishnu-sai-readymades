"use client";

import Link from "next/link";
import { ArrowLeft, MessageCircle, Printer } from "lucide-react";
import { useStore } from "./StoreProvider";
import { buildGeneralStoreMessage } from "@/lib/utils";

export function PolicyPageActions({ policyTitle }: { policyTitle: string }) {
  const { settings, triggerWhatsApp } = useStore();

  return (
    <div className="flex flex-wrap items-center gap-2.5 print:hidden">
      <Link
        href="/"
        className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.14em]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
      </Link>
      <button
        type="button"
        onClick={() => window.print()}
        className="btn-outline-gold inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] uppercase tracking-[0.14em] cursor-pointer"
      >
        <Printer className="h-3.5 w-3.5" /> Print Policy
      </button>
      <button
        type="button"
        onClick={() =>
          triggerWhatsApp({
            title: `Support — ${policyTitle}`,
            message: `${buildGeneralStoreMessage(settings, "general")}\n\nQuestion regarding: ${policyTitle}`,
            enquiry: {
              product_name: `Policy Support: ${policyTitle}`,
              enquiry_type: "whatsapp_product",
            },
          })
        }
        className="btn-gold-shimmer inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] cursor-pointer"
      >
        <MessageCircle className="h-3.5 w-3.5" /> Contact Support
      </button>
    </div>
  );
}
