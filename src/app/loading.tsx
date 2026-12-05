import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function HomeLoading() {
  return (
    <main className="max-w-4xl mx-auto px-6 py-16 sm:py-28 flex flex-col gap-16 sm:gap-20 w-full relative z-10">
      {/* Lightweight Hero Skeleton */}
      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-12 sm:h-16 w-72 sm:w-96 rounded-2xl" />
          <Skeleton className="h-6 w-52 rounded-lg" />
        </div>
        <div className="flex items-center gap-3.5 sm:gap-4 pt-1">
          <Skeleton className="w-12 h-12 rounded-[16px]" />
          <Skeleton className="w-12 h-12 rounded-[16px]" />
          <Skeleton className="w-12 h-12 rounded-[16px]" />
          <Skeleton className="w-12 h-12 rounded-[16px]" />
          <Skeleton className="w-28 h-12 rounded-[16px]" />
        </div>
        <SkeletonText lines={2} className="max-w-2xl pt-1" />
      </section>

      {/* Lightweight Single Project Card Skeleton */}
      <section className="flex flex-col gap-8">
        <Skeleton className="h-9 w-32 rounded-xl" />
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22%] shrink-0" />
            <div className="flex flex-col gap-2 w-full max-w-md">
              <Skeleton className="h-7 w-40 rounded-lg" />
              <Skeleton className="h-4 w-72 max-w-full rounded-md" />
            </div>
          </div>
          <div className="flex gap-4 sm:gap-5 overflow-hidden">
            <Skeleton className="flex-none w-[300px] sm:w-[420px] md:w-[480px] aspect-video rounded-[20px]" />
            <Skeleton className="flex-none w-[300px] sm:w-[420px] md:w-[480px] aspect-video rounded-[20px]" />
          </div>
        </div>
      </section>
    </main>
  );
}
