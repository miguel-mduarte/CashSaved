import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

function SkeletonMonthRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="mt-1 h-1.5 w-full rounded-full" />
      </div>
      <Skeleton className="h-5 w-28" />
    </div>
  );
}

function SkeletonPlannedRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-4 w-20 rounded-full" />
        </div>
      </div>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="size-7 rounded-md" />
    </div>
  );
}

export default function ForecastLoading() {
  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 flex-[2] sm:w-40 sm:flex-none" />
          <Skeleton className="h-9 flex-[1] sm:w-28 sm:flex-none" />
        </div>
      </div>

      {/* Timeline card */}
      <Card>
        <CardHeader className="border-b pb-3">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="divide-y divide-border px-0 pb-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonMonthRow key={i} />
          ))}
        </CardContent>
      </Card>

      {/* Planned expenses card */}
      <Card>
        <CardHeader className="border-b pb-3">
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent className="divide-y divide-border px-0 pb-0">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonPlannedRow key={i} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
