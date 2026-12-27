export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-28 pb-20" aria-busy="true" aria-label="Loading product details">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-6 aspect-[3/4] rounded-3xl skeleton-gold" />
        <div className="lg:col-span-6 space-y-5">
          <div className="h-3.5 w-28 rounded-full skeleton-gold" />
          <div className="h-10 w-3/4 rounded-xl skeleton-gold" />
          <div className="h-8 w-36 rounded-xl skeleton-gold" />
          <div className="h-20 w-full rounded-2xl skeleton-gold" />
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-11 w-14 rounded-xl skeleton-gold" />
            ))}
          </div>
          <div className="h-12 w-full rounded-xl skeleton-gold" />
        </div>
      </div>
    </div>
  );
}
