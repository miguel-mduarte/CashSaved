import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const rowWidths = ["45%", "60%", "38%", "55%", "42%", "65%", "50%", "35%"];

function SkeletonCategoryRow({ index }: { index: number }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="size-3 shrink-0 rounded-full" />
      <Skeleton className="h-3.5 flex-1" style={{ maxWidth: rowWidths[index % rowWidths.length] }} />
      <Skeleton className="h-5 w-16 rounded-full" />
      <Skeleton className="size-7 rounded-md" />
    </div>
  );
}

export default function CategoriesLoading() {
  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-full sm:w-36" />
      </div>

      {/* Category list card */}
      <Card>
        <CardHeader className="border-b pb-3">
          {/* Filter tabs skeleton */}
          <Skeleton className="h-9 w-full rounded-lg" />
        </CardHeader>
        <CardContent className="divide-y divide-border px-0 pb-0">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCategoryRow key={i} index={i} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
