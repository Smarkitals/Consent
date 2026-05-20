import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function Shimmer({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-[var(--border-soft)]/80", className)} />;
}

export function StatCardSkeleton() {
  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
      <CardHeader className="pb-2">
        <Shimmer className="h-3 w-20" />
        <Shimmer className="mt-3 h-9 w-16" />
      </CardHeader>
      <CardContent>
        <Shimmer className="h-4 w-28" />
      </CardContent>
    </Card>
  );
}

export function RecentEngagementsSkeleton() {
  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-3">
      <CardHeader>
        <Shimmer className="h-6 w-48" />
        <Shimmer className="mt-2 h-4 w-full max-w-md" />
      </CardHeader>
      <CardContent className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Shimmer key={i} className="h-10 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

export function RecentActivitySkeleton() {
  return (
    <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-2">
      <CardHeader>
        <Shimmer className="h-6 w-36" />
        <Shimmer className="mt-2 h-4 w-52" />
      </CardHeader>
      <CardContent className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="space-y-2 border-b border-[var(--border-soft)]/70 pb-4 last:border-0">
            <Shimmer className="h-4 w-3/4" />
            <Shimmer className="h-3 w-1/2" />
            <Shimmer className="h-3 w-2/3" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
