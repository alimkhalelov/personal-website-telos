"use client";

import * as React from "react";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

interface LiveIframeRunnerProps {
  src: string;
  title: string;
  allow?: string;
}

export function LiveIframeRunner({
  src,
  title,
  allow = "accelerometer; autoplay; encrypted-media; gyroscope",
}: LiveIframeRunnerProps) {
  const [isLoaded, setIsLoaded] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => setIsLoaded(true), 4500);
    return () => window.clearTimeout(timer);
  }, [src]);

  return (
    <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] rounded-2xl overflow-hidden border border-border bg-neutral-950 skeleton-shimmer shadow-xl">
      <iframe
        src={src}
        title={title}
        onLoad={() => setIsLoaded(true)}
        className="relative z-10 w-full h-full border-0"
        allow={allow}
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 z-20 p-6 sm:p-8 flex flex-col justify-between bg-neutral-950/85 pointer-events-none transition-opacity duration-300 ${
          isLoaded ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-full" />
            <Skeleton className="h-4 w-36 rounded-md" />
          </div>
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
        <div className="max-w-md flex flex-col gap-3">
          <Skeleton className="h-6 w-3/4 rounded-md" />
          <SkeletonText lines={3} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
