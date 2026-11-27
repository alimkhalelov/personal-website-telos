import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function BlogArticleLoading() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12 sm:py-20 flex flex-col gap-8 w-full">
      <Skeleton className="h-4 w-28 rounded-md" />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-32 rounded-md" />
        <Skeleton className="h-10 sm:h-12 w-full max-w-xl rounded-xl" />
        <Skeleton className="h-5 w-3/4 rounded-md" />
      </div>
      <div className="flex flex-col gap-6 pt-4">
        <SkeletonText lines={4} />
        <Skeleton className="h-6 w-48 rounded-lg" />
        <SkeletonText lines={5} />
        <SkeletonText lines={4} />
      </div>
    </main>
  );
}
