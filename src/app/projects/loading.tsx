import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function ProjectsLoading() {
  return (
    <main className="max-w-3xl mx-auto px-6 pt-8 pb-20 flex flex-col gap-12 w-full">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <Skeleton className="h-4 w-16 rounded-md" />
        <Skeleton className="h-4 w-20 rounded-md" />
      </div>

      <section className="flex flex-col gap-3">
        <Skeleton className="h-10 sm:h-12 w-64 rounded-xl" />
        <SkeletonText lines={2} className="max-w-xl" />
      </section>

      <section className="flex flex-col gap-12">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22%] shrink-0" />
              <div className="flex flex-col gap-2 w-full max-w-md">
                <Skeleton className="h-7 w-40 rounded-lg" />
                <Skeleton className="h-4 w-64 max-w-full rounded-md" />
              </div>
            </div>
            <div className="flex gap-4 overflow-hidden">
              <Skeleton className="flex-none w-[300px] sm:w-[420px] aspect-video rounded-[20px]" />
              <Skeleton className="flex-none w-[300px] sm:w-[420px] aspect-video rounded-[20px]" />
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
