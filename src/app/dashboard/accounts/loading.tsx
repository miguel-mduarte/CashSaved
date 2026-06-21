import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

function SkeletonAccountRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Skeleton className="size-8 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-4 w-24" />
    </div>
  );
}

function SkeletonCardRow() {
  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-center gap-3">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="ml-11 h-1.5 w-full rounded-full" />
    </div>
  );
}

export default function AccountsLoading() {
  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 flex-[2] sm:w-32 sm:flex-none" />
          <Skeleton className="h-9 flex-[1] sm:w-32 sm:flex-none" />
        </div>
      </div>

      {/* Summary card */}
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-5 w-32" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Accounts list */}
      <Card>
        <CardHeader className="border-b pb-3">
          <Skeleton className="h-5 w-24" />
        </CardHeader>
        <CardContent className="divide-y divide-border px-0 pb-0">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonAccountRow key={i} />
          ))}
        </CardContent>
      </Card>

      {/* Credit cards list */}
      <Card>
        <CardHeader className="border-b pb-3">
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent className="divide-y divide-border px-0 pb-0">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCardRow key={i} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
