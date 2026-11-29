import { Skeleton, PanelSkeleton, CardSkeleton } from "@/components/ui/skeleton";

/*
  House rule: a route's skeleton mirrors its real grid row for row, carrying the
  *identical* col-span strings — otherwise the layout visibly jumps at every
  breakpoint the moment the data lands.
*/

export default function Loading() {
  return (
    <div className="space-y-6 sm:space-y-7">
      <div className="space-y-1">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="mt-1 h-4 w-56" />
      </div>

      {/* Row A — four KPI tiles. */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>

      {/* Row B — the bento, same spans as `workout-dashboard.tsx`. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6 xl:grid-cols-12 xl:gap-6">
        <PanelSkeleton h={220} className="col-span-1 sm:col-span-2 lg:col-span-4 xl:col-span-8" />
        <PanelSkeleton h={220} className="col-span-1 sm:col-span-2 lg:col-span-2 xl:col-span-4" />
        <PanelSkeleton h={300} className="col-span-1 sm:col-span-2 lg:col-span-4 xl:col-span-7" />
        <PanelSkeleton h={300} className="col-span-1 sm:col-span-2 lg:col-span-2 xl:col-span-5" />
        <PanelSkeleton h={260} className="col-span-1 sm:col-span-1 lg:col-span-3 xl:col-span-5" />
        <PanelSkeleton h={260} className="col-span-1 sm:col-span-1 lg:col-span-3 xl:col-span-4" />
        <PanelSkeleton h={280} className="col-span-1 sm:col-span-2 lg:col-span-6 xl:col-span-3" />
      </div>

      {/* Row C — the year heatmap. */}
      <PanelSkeleton h={180} />
    </div>
  );
}
