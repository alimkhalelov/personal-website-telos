"use client";

import { useEffect, useRef } from "react";

/**
 * Floating iOS/macOS-style overlay scrollbar:
 * - Native system scrollbar is hidden via CSS.
 * - Updates transform and opacity directly on DOM refs inside requestAnimationFrame
 *   so scrolling triggers zero React re-renders.
 */
export function ScrollController() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let hideTimeout: number | null = null;
    let rafId = 0;
    let cachedScrollHeight = 0;
    let cachedClientHeight = 0;
    let cachedThumbHeight = 40;
    let cachedScrollable = false;

    const measure = () => {
      cachedScrollHeight = document.documentElement.scrollHeight;
      cachedClientHeight = window.innerHeight;
      cachedScrollable = cachedScrollHeight > cachedClientHeight + 10;
      if (cachedScrollable) {
        cachedThumbHeight = Math.max(36, (cachedClientHeight / cachedScrollHeight) * cachedClientHeight);
        if (thumbRef.current) {
          thumbRef.current.style.height = `${cachedThumbHeight}px`;
        }
      } else if (trackRef.current) {
        trackRef.current.style.opacity = "0";
      }
    };

    const paintPosition = () => {
      rafId = 0;
      if (!cachedScrollable || !trackRef.current || !thumbRef.current) return;
      const maxScroll = Math.max(1, cachedScrollHeight - cachedClientHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const top = progress * (cachedClientHeight - cachedThumbHeight);
      thumbRef.current.style.transform = `translate3d(0, ${top}px, 0)`;
      trackRef.current.style.opacity = "1";
    };

    const handleScroll = () => {
      if (!cachedScrollable) measure();
      if (!rafId) {
        rafId = requestAnimationFrame(paintPosition);
      }
      if (hideTimeout !== null) {
        window.clearTimeout(hideTimeout);
      }
      hideTimeout = window.setTimeout(() => {
        if (trackRef.current) {
          trackRef.current.style.opacity = "0";
        }
      }, 700);
    };

    measure();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", measure);
      if (rafId) cancelAnimationFrame(rafId);
      if (hideTimeout !== null) window.clearTimeout(hideTimeout);
    };
  }, []);

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className="fixed top-0 right-1 sm:right-1.5 bottom-0 w-1.5 pointer-events-none z-50 transition-opacity duration-300"
      style={{ opacity: 0 }}
    >
      <div
        ref={thumbRef}
        className="w-1 sm:w-1.5 rounded-full bg-white/40 dark:bg-white/45 shadow-xs"
        style={{ height: "40px", transform: "translate3d(0, 0, 0)", willChange: "transform" }}
      />
    </div>
  );
}
