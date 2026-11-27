import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function ProjectDetailLoading() {
  return (
    <main className="max-w-3xl mx-auto px-6 pt-6 pb-16 sm:pt-8 sm:pb-20 flex flex-col gap-10 w-full">
      {/* Hero Group Skeleton */}
      <div className="flex flex-col gap-4 w-full">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-36 rounded-md" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <div className="flex flex-col gap-3 pt-1">
          <Skeleton className="h-10 sm:h-12 w-72 rounded-xl" />
          <SkeletonText lines={2} />
        </div>
      </div>

      {/* TL;DR Skeleton */}
      <section className="flex flex-col gap-3 p-6 sm:p-7 rounded-2xl border border-border/60">
        <Skeleton className="h-8 w-24 rounded-lg" />
        <SkeletonText lines={3} />
      </section>

      {/* Specs & Diagram Skeleton */}
      <section className="flex flex-col gap-6 pt-6 border-t border-border">
        <Skeleton className="h-8 w-64 rounded-lg" />
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <SkeletonText lines={4} />
      </section>
    </main>
  );
}
