import { Skeleton, PanelSkeleton } from "@/components/ui/skeleton";

/*
  Mirrors `plan-view.tsx` row for row, carrying the identical column template and
  col-span strings so the grid does not jump when the data lands.
*/

export default function Loading() {
  return (
    <div className="space-y-5 md:space-y-6 lg:space-y-8">
      <Skeleton className="h-5 w-24" />

      {/* Row A — header + weekly load. */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_clamp(300px,26vw,360px)] lg:gap-6">
        <PanelSkeleton h={200} />
        <PanelSkeleton h={200} />
      </div>

      {/* Row B — seven days + the library. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 7 }, (_, i) => (
          <PanelSkeleton key={i} h={240} className="col-span-1" />
        ))}
        <PanelSkeleton h={240} className="col-span-1 sm:col-span-2 lg:col-span-2 xl:col-span-1" />
      </div>
    </div>
  );
}
