export function RestaurantCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="border-border bg-surface overflow-hidden rounded-2xl border shadow-[var(--shadow-card)]"
    >
      <div className="skeleton-shimmer aspect-4/3 w-full" />
      <div className="space-y-3 p-5">
        <div className="skeleton-shimmer h-5 w-3/4 rounded-md" />
        <div className="skeleton-shimmer h-4 w-1/2 rounded-full" />
        <div className="skeleton-shimmer h-4 w-2/3 rounded-md" />
        <div className="skeleton-shimmer h-3.5 w-1/2 rounded-md" />
        <div className="pt-2">
          <div className="skeleton-shimmer h-10 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
