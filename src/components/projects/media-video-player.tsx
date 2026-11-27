"use client";

import * as React from "react";

interface MediaVideoPlayerProps {
  src: string;
  poster?: string;
  className?: string;
  roundedClassName?: string;
}

export function MediaVideoPlayer({
  src,
  poster,
  className = "",
  roundedClassName = "rounded-2xl",
}: MediaVideoPlayerProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [isFrameReady, setIsFrameReady] = React.useState(false);

  React.useEffect(() => {
    const video = videoRef.current;
    if (video && video.readyState >= 2) {
      setIsFrameReady(true);
    }
  }, [src]);

  return (
    <div
      className={`relative w-full aspect-video overflow-hidden bg-neutral-950 skeleton-shimmer ${roundedClassName} ${className}`}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        controls
        playsInline
        preload="metadata"
        onLoadedData={() => setIsFrameReady(true)}
        onCanPlay={() => setIsFrameReady(true)}
        className="w-full h-full object-cover"
      />
      <div
        aria-hidden="true"
        className={`absolute inset-0 skeleton-shimmer pointer-events-none transition-opacity duration-300 ${
          isFrameReady ? "opacity-0" : "opacity-35"
        }`}
      />
    </div>
  );
}
