import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="size-9 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-44" />
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-3 w-14" />
      </div>
    </div>
  );
}

export default function TransactionsLoading() {
  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Skeleton className="h-9 flex-[2] sm:w-40 sm:flex-none" />
            <Skeleton className="h-9 flex-[1] sm:w-28 sm:flex-none" />
          </div>
          <Skeleton className="h-9 w-full sm:w-32" />
        </div>
      </div>

      {/* Transaction list card */}
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-28 rounded-full" />
            <Skeleton className="size-8 rounded-md" />
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-border px-0 pb-0">
          {Array.from({ length: 10 }).map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
