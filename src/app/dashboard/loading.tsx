import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

function SkeletonTransactionRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="size-9 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-4 w-20" />
    </div>
  );
}

function SkeletonCategoryRow() {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <Skeleton className="size-2.5 rounded-full" />
      <Skeleton className="h-3 flex-1" />
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-3 w-12" />
    </div>
  );
}

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-64" />
      </div>

      {/* BalanceHero */}
      <Card>
        <CardContent className="flex flex-col gap-5">
          {/* Month nav row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Skeleton className="size-7 rounded-full" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="size-7 rounded-full" />
            </div>
            <Skeleton className="size-7 rounded-full" />
          </div>

          {/* Balance + pills */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-3 w-32" />
            </div>
            <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
              <Skeleton className="h-14 rounded-2xl" />
              <Skeleton className="h-14 rounded-2xl" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick actions */}
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-16 shrink-0 rounded-2xl" />
        ))}
      </div>

      {/* Top categorias */}
      <Card>
        <CardContent className="flex flex-col gap-1 pt-4">
          <Skeleton className="mb-2 h-4 w-44" />
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCategoryRow key={i} />
          ))}
        </CardContent>
      </Card>

      {/* Transações recentes */}
      <Card>
        <CardContent className="divide-y divide-border px-0 pt-4 pb-0">
          <Skeleton className="mx-4 mb-3 h-4 w-40" />
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonTransactionRow key={i} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
