"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "@/components/auth-context";

export interface AppStoreVideoItem {
  src: string;
  poster?: string;
  label?: string;
  ambient?: boolean;
}

export interface AppStoreCardProps {
  title: string;
  subtitle: string;
  iconSrc: string;
  demoUrl: string;
  screenshots: (string | { src: string; caption?: string })[];
  videoSrc?: string;
  videoPoster?: string;
  videos?: AppStoreVideoItem[];
  isPublic?: boolean;
  className?: string;
  aspectRatio?: "9/16" | "16/9";
  slug?: string;
  priority?: boolean;
}

interface AppStoreVideoCardProps {
  src: string;
  poster?: string;
  label?: string;
  ambient?: boolean;
  is169: boolean;
  title: string;
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  priority?: boolean;
}

// Single shared post-load gate so video streams and offscreen media never delay window.load.
let postLoadReady = false;
let postLoadScheduled = false;
const postLoadListeners = new Set<() => void>();

function subscribePostLoad(cb: () => void): () => void {
  if (postLoadReady) {
    cb();
    return () => {};
  }
  postLoadListeners.add(cb);
  if (!postLoadScheduled && typeof window !== "undefined") {
    postLoadScheduled = true;
    const unlock = () => {
      window.setTimeout(() => {
        postLoadReady = true;
        postLoadListeners.forEach((fn) => fn());
        postLoadListeners.clear();
      }, 150);
    };
    if (document.readyState === "complete") {
      unlock();
    } else {
      window.addEventListener("load", unlock, { once: true });
    }
  }
  return () => {
    postLoadListeners.delete(cb);
  };
}

function AppStoreVideoCard({
  src,
  poster,
  label,
  ambient = false,
  is169,
  title,
  scrollRootRef,
  priority = false,
}: AppStoreVideoCardProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [isMuted, setIsMuted] = React.useState(true);
  const [isPageLoaded, setIsPageLoaded] = React.useState(false);
  const [isNearViewport, setIsNearViewport] = React.useState(priority);
  const [isFrameReady, setIsFrameReady] = React.useState(false);
  const [activeSrc, setActiveSrc] = React.useState<string | undefined>(undefined);
  const [shouldPlay, setShouldPlay] = React.useState(false);

  React.useEffect(() => {
    return subscribePostLoad(() => setIsPageLoaded(true));
  }, []);

  const attemptPlay = React.useCallback((video: HTMLVideoElement | null) => {
    if (!video || !video.src || !video.paused) return;
    video.play().catch(() => {
      video.muted = true;
      setIsMuted(true);
      video.play().catch(() => {});
    });
  }, []);

  // Dual-axis visibility: defer stream src until post-load AND visible on both axes.
  React.useEffect(() => {
    const container = containerRef.current;
    const scrollRoot = scrollRootRef.current;
    if (!container) return;

    let verticalVisible = priority;
    let horizontalVisible = !scrollRoot || priority;
    let settleTimer: number | null = null;

    const syncVisibility = () => {
      if (settleTimer !== null) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }

      if (verticalVisible && horizontalVisible) {
        setIsNearViewport(true);
      }

      const visible = isPageLoaded && verticalVisible && horizontalVisible;
      if (visible) {
        settleTimer = window.setTimeout(() => {
          setActiveSrc((prev) => prev || src);
          setShouldPlay(true);
        }, 120);
      } else {
        setShouldPlay(false);
        const v = videoRef.current;
        if (v && !v.paused) {
          v.pause();
        }
      }
    };

    const verticalObserver = new IntersectionObserver(
      ([entry]) => {
        verticalVisible = entry.isIntersecting;
        syncVisibility();
      },
      { threshold: 0.05 }
    );
    verticalObserver.observe(container);

    let horizontalObserver: IntersectionObserver | null = null;
    if (scrollRoot) {
      horizontalObserver = new IntersectionObserver(
        ([entry]) => {
          horizontalVisible = entry.isIntersecting;
          syncVisibility();
        },
        { root: scrollRoot, threshold: 0.25 }
      );
      horizontalObserver.observe(container);
    }

    syncVisibility();

    return () => {
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      verticalObserver.disconnect();
      horizontalObserver?.disconnect();
    };
  }, [src, scrollRootRef, priority, isPageLoaded]);

  // Trigger playback directly since preload="none" only buffers once play() or load() runs.
  React.useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSrc) return;

    if (shouldPlay) {
      attemptPlay(video);
    } else if (!video.paused) {
      video.pause();
    }
  }, [activeSrc, shouldPlay, attemptPlay]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (!activeSrc) {
      setActiveSrc(src);
      setShouldPlay(true);
      video.src = src;
      video.load();
      attemptPlay(video);
      return;
    }

    if (video.paused) {
      setShouldPlay(true);
      attemptPlay(video);
    } else {
      setShouldPlay(false);
      video.pause();
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const shouldRenderPoster = Boolean(poster && (priority || isNearViewport || isPageLoaded));

  return (
    <div
      ref={containerRef}
      onClick={togglePlay}
      className={`relative flex-none overflow-hidden bg-neutral-950 snap-start group cursor-pointer select-none ${
        poster ? "" : "skeleton-shimmer"
      } ${
        is169
          ? "w-[300px] sm:w-[420px] md:w-[480px] aspect-video rounded-[20px]"
          : "w-[205px] sm:w-[245px] md:w-[280px] aspect-[9/16] rounded-[24px]"
      }`}
    >
      <video
        ref={videoRef}
        src={activeSrc}
        playsInline
        loop
        muted={isMuted}
        preload="none"
        onLoadedData={() => {
          setIsFrameReady(true);
          if (shouldPlay) attemptPlay(videoRef.current);
        }}
        onCanPlay={() => {
          setIsFrameReady(true);
          if (shouldPlay) attemptPlay(videoRef.current);
        }}
        className="w-full h-full object-cover"
        aria-label={`${title} launch video preview`}
      />

      {/* Render poster via Image instead of <video poster> so offscreen posters never bypass lazy loading */}
      {shouldRenderPoster && poster && (
        <Image
          src={poster}
          alt={`${title} preview poster`}
          fill
          unoptimized={true}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "low"}
          decoding="async"
          sizes={
            is169
              ? "(max-width: 640px) 300px, (max-width: 1024px) 420px, 480px"
              : "(max-width: 640px) 205px, (max-width: 1024px) 245px, 280px"
          }
          className={`object-cover pointer-events-none transition-opacity duration-300 ${
            isFrameReady ? "opacity-0" : "opacity-100"
          }`}
        />
      )}

      {/* Non-blocking shimmer veil only when no poster exists and stream hasn't decoded yet */}
      {!poster && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 skeleton-shimmer pointer-events-none transition-opacity duration-300 ${
            isFrameReady ? "opacity-0" : "opacity-35"
          }`}
        />
      )}

      {/* Bottom Controls Overlay: Preview Badge & Sound Toggle (omitted for silent ambient loops) */}
      {!ambient && (
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 flex items-center justify-between opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pointer-events-none">
          <span className="text-[10px] sm:text-xs font-mono uppercase tracking-wider text-white/90 bg-black/60 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/15 pointer-events-auto shadow-sm">
            {label || "Preview"}
          </span>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute video" : "Mute video"}
            className="p-1.5 sm:p-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white/90 hover:text-white transition-all pointer-events-auto shadow-sm"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function AppStoreScreenshotCard({
  src,
  alt,
  is169,
  priority = false,
}: {
  src: string;
  alt: string;
  is169: boolean;
  priority?: boolean;
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const placeholderRef = React.useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = React.useState(priority);

  React.useEffect(() => {
    if (priority || shouldLoad) return;

    const unsubscribe = subscribePostLoad(() => setShouldLoad(true));
    const el = containerRef.current;
    if (!el) return unsubscribe;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150px 150px" }
    );
    observer.observe(el);

    return () => {
      unsubscribe();
      observer.disconnect();
    };
  }, [priority, shouldLoad]);

  const hidePlaceholder = React.useCallback(() => {
    if (placeholderRef.current) {
      placeholderRef.current.style.display = "none";
    }
  }, []);

  const handleImgRef = React.useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth > 0) {
        hidePlaceholder();
      }
    },
    [hidePlaceholder]
  );

  return (
    <div
      ref={containerRef}
      className={`relative flex-none overflow-hidden bg-neutral-950 snap-start transition-all ${
        is169
          ? "w-[300px] sm:w-[420px] md:w-[480px] aspect-video rounded-[20px]"
          : "w-[205px] sm:w-[245px] md:w-[280px] aspect-[9/16] rounded-[24px]"
      }`}
    >
      <div
        ref={placeholderRef}
        aria-hidden="true"
        className="absolute inset-0 skeleton-shimmer pointer-events-none"
      />
      {shouldLoad && (
        <Image
          ref={handleImgRef}
          src={src}
          alt={alt}
          fill
          unoptimized={true}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "low"}
          decoding="async"
          onLoad={hidePlaceholder}
          onError={hidePlaceholder}
          sizes={
            is169
              ? "(max-width: 640px) 300px, (max-width: 1024px) 420px, 480px"
              : "(max-width: 640px) 205px, (max-width: 1024px) 245px, 280px"
          }
          className="object-cover"
        />
      )}
    </div>
  );
}

/**
 * Build a C2-continuous (quintic smootherstep) horizontal alpha mask gradient
 * so cards fade from 0% to 100% visibility with zero Mach-band cut lines at either edge.
 */
function buildSmoothLeftFadeMask(fadeWidth: number): string {
  const steps = 12;
  const stops: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const smoother = t * t * t * (t * (t * 6 - 15) + 10);
    const alpha = Math.pow(smoother, 1.35);
    const px = Math.round(t * fadeWidth * 10) / 10;
    const roundedAlpha = i === 0 ? 0 : i === steps ? 1 : Number(alpha.toFixed(4));
    stops.push(`rgba(0, 0, 0, ${roundedAlpha}) ${px}px`);
  }
  stops.push("rgba(0, 0, 0, 1) 100%");
  return `linear-gradient(to right, ${stops.join(", ")})`;
}

export function AppStoreProjectCard({
  title,
  subtitle,
  iconSrc,
  demoUrl,
  screenshots,
  videoSrc,
  videoPoster,
  videos,
  isPublic = true,
  className = "",
  aspectRatio = "9/16",
  priority = false,
}: AppStoreCardProps) {
  const { isAdmin } = useAuth();
  const headerRef = React.useRef<HTMLDivElement>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [fadeWidth, setFadeWidth] = React.useState(80);

  // Responsive disappearance window clamped to available left gutter so overflow-x: clip never clips mid-fade
  React.useEffect(() => {
    const updateFade = () => {
      const target = window.innerWidth < 640 ? 24 : 128;
      const headerLeft = headerRef.current?.getBoundingClientRect().left;
      if (typeof headerLeft === "number" && headerLeft > 0) {
        setFadeWidth(Math.max(24, Math.min(target, Math.floor(headerLeft))));
      } else {
        setFadeWidth(window.innerWidth < 640 ? 24 : 80);
      }
    };
    updateFade();
    window.addEventListener("resize", updateFade);
    return () => window.removeEventListener("resize", updateFade);
  }, []);

  const leftMaskImage = React.useMemo(
    () => buildSmoothLeftFadeMask(fadeWidth),
    [fadeWidth]
  );

  // Ensure scrollLeft starts at 0 upon load/refresh
  React.useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
    }
  }, []);

  // If not public and user is not admin, do not render
  if (!isPublic && !isAdmin) {
    return null;
  }

  const isDimmed = !isPublic && isAdmin;

  const normalizedScreenshots = screenshots.map((s) =>
    typeof s === "string" ? { src: s } : s
  );

  const normalizedVideos: AppStoreVideoItem[] =
    videos && videos.length > 0
      ? videos
      : videoSrc
        ? [{ src: videoSrc, poster: videoPoster }]
        : [];

  return (
    <div
      className={`relative w-full flex flex-col gap-6 transition-all ${
        isDimmed ? "opacity-40 hover:opacity-85" : ""
      } ${className}`}
    >
      {/* Admin Private Banner if applicable */}
      {isDimmed && (
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono self-start">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Private Project — Visible to Admin Only</span>
        </div>
      )}

      {/* 1. Header: Icon in squircle + Title & Subtitle */}
      <div ref={headerRef} className="flex items-center gap-4 sm:gap-5 min-w-0">
        {/* App Icon (Apple Squircle rounded-[22%]) - Borderless clean luxury */}
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-[22%] overflow-hidden skeleton-shimmer">
          <Image
            ref={(img) => {
              if (img && img.complete && img.naturalWidth > 0) {
                img.parentElement?.classList.remove("skeleton-shimmer");
              }
            }}
            src={iconSrc}
            alt={`${title} App Icon`}
            fill
            onLoad={(e) => e.currentTarget.parentElement?.classList.remove("skeleton-shimmer")}
            onError={(e) => e.currentTarget.parentElement?.classList.remove("skeleton-shimmer")}
            className="object-cover"
            priority={priority}
          />
        </div>

        {/* Title & Subtitle block (Clean Title Case, no all-caps, no delimiters) */}
        <div className="flex flex-col min-w-0 gap-1">
          {demoUrl ? (
            demoUrl.startsWith("/") ? (
              <Link
                href={demoUrl}
                className="text-2xl sm:text-3xl font-bold tracking-tight text-white hover:text-sky-400 transition-colors !no-underline inline-flex items-center gap-1.5"
                style={{ fontFamily: "'Google Sans', system-ui, sans-serif" }}
              >
                <span>{title}</span>
                <ArrowRight className="w-5 h-5 text-white/50" />
              </Link>
            ) : (
              <a
                href={demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-white hover:text-sky-400 transition-colors !no-underline inline-flex items-center gap-1.5"
                style={{ fontFamily: "'Google Sans', system-ui, sans-serif" }}
              >
                <span>{title}</span>
                <ArrowUpRight className="w-5 h-5 text-white/50" />
              </a>
            )
          ) : (
            <span
              className="text-2xl sm:text-3xl font-bold tracking-tight text-white inline-flex items-center"
              style={{ fontFamily: "'Google Sans', system-ui, sans-serif" }}
            >
              {title}
            </span>
          )}

          {/* Subtitle - Clean sentence/title case */}
          <p className="text-sm sm:text-base text-neutral-300 font-normal leading-snug">
            {subtitle}
          </p>
        </div>
      </div>

      {/* 2. Horizontal Screenshots in 9:16 or 16:9:
          - Starts precisely at the left vertical line of the App icon (-fadeWidth margin + fadeWidth padding)
          - Extends across and out to the right edge of the screen (marginRight breakout)
          - Wide smooth disappearance window strictly ON THE LEFT of the App icon line (towards Projects)
          - Zero paint/mask in the viewing area to the right of the line; zero paint/mask on the right side
      */}
      <div
        ref={scrollContainerRef}
        className="w-auto overflow-x-auto pt-2 pb-12 sm:pb-14 -mb-8 scrollbar-none snap-x snap-mandatory"
        style={{
          marginLeft: `-${fadeWidth}px`,
          marginRight: "calc(-1 * max(0px, (100vw - 100%) / 2))",
          scrollPaddingLeft: `${fadeWidth}px`,
          WebkitMaskImage: leftMaskImage,
          maskImage: leftMaskImage,
        }}
      >
        <div 
          className="flex gap-4 sm:gap-5 min-w-max"
          style={{
            paddingLeft: `${fadeWidth}px`,
            paddingRight: "3rem",
          }}
        >
          {/* Optional animated GIF lead card if present */}
          {normalizedScreenshots.length > 0 && normalizedScreenshots[0].src.endsWith(".gif") && (
            <AppStoreScreenshotCard
              key={normalizedScreenshots[0].src}
              src={normalizedScreenshots[0].src}
              alt={`${title} live interactive preview`}
              is169={aspectRatio === "16/9"}
              priority={priority}
            />
          )}

          {/* Launch Video Previews */}
          {normalizedVideos.map((video, vIdx) => (
            <AppStoreVideoCard
              key={video.src}
              src={video.src}
              poster={video.poster}
              label={video.label}
              ambient={video.ambient}
              is169={aspectRatio === "16/9"}
              title={title}
              scrollRootRef={scrollContainerRef}
              priority={priority && vIdx === 0}
            />
          ))}

          {/* Remaining screenshots (skip first if it was already rendered as lead GIF) */}
          {(normalizedScreenshots.length > 0 && normalizedScreenshots[0].src.endsWith(".gif")
            ? normalizedScreenshots.slice(1)
            : normalizedScreenshots
          ).map((s, idx) => (
            <AppStoreScreenshotCard
              key={s.src}
              src={s.src}
              alt={`${title} screenshot ${idx + 1}`}
              is169={aspectRatio === "16/9"}
              priority={priority && idx === 0 && normalizedVideos.length <= 1}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
