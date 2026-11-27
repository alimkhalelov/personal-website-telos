import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function WikiLoading() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row gap-10 w-full">
      <aside className="w-full md:w-64 shrink-0 flex flex-col gap-4">
        <Skeleton className="h-8 w-36 rounded-lg" />
        <SkeletonText lines={6} />
      </aside>
      <section className="flex-1 flex flex-col gap-6">
        <Skeleton className="h-10 w-80 max-w-full rounded-xl" />
        <SkeletonText lines={4} />
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <SkeletonText lines={5} />
      </section>
    </main>
  );
}
