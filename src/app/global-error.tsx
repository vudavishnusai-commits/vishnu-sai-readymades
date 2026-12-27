"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh flex items-center justify-center bg-[#070707] text-[#f8f5ee] px-4">
        <div className="w-full max-w-md rounded-3xl border border-[#d4af37]/30 bg-[#0d0d11] p-8 text-center space-y-4">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#d4af37]">
            Vishnu Sai Readymades
          </p>
          <h1 className="text-2xl font-semibold text-[#f3dc94]">
            Unexpected Error
          </h1>
          <p className="text-sm text-[#a8a194]">
            A temporary issue interrupted loading. Tap below to reload cleanly.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#f3dc94] to-[#d4af37] px-7 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#09090b] cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      </body>
    </html>
  );
}
