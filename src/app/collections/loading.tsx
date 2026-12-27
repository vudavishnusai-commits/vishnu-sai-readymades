export default function CollectionsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20 space-y-6" aria-busy="true" aria-label="Loading collections">
      <div className="space-y-2 border-b border-[#d4af37]/15 pb-6">
        <div className="h-3 w-36 rounded-full skeleton-gold" />
        <div className="h-10 w-60 rounded-xl skeleton-gold" />
      </div>
      <div className="flex gap-2 overflow-hidden">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="h-9 w-24 shrink-0 rounded-full skeleton-gold" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <div key={n} className="space-y-2.5">
            <div className="aspect-[3/4] rounded-2xl skeleton-gold" />
            <div className="h-4 w-4/5 rounded skeleton-gold" />
            <div className="h-3.5 w-1/2 rounded skeleton-gold" />
          </div>
        ))}
      </div>
    </div>
  );
}
