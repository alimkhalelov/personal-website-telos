"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";

interface SectionConfig {
  id: string;
  label: string;
}

const SECTIONS: SectionConfig[] = [
  { id: "hero", label: "hey, I'm" },
  { id: "projects", label: "Projects" },
  { id: "resume", label: "Experience" },
  { id: "posts", label: "Posts" },
  { id: "network", label: "Network" },
  { id: "book-call", label: "Schedule" },
];

export function LeftRailSectionIndicator() {
  const [activeId, setActiveId] = React.useState<string>("hero");
  const [hasEntered, setHasEntered] = React.useState(false);
  const [heroDocTop, setHeroDocTop] = React.useState<number>(175);
  const heroAsideRef = React.useRef<HTMLDivElement>(null);

  // Sync baseline of "hey, I'm" to the bottom baseline of "Alim Khalelov"
  // Uses document coordinates so "hey, I'm" is positioned absolutely and
  // scrolls hardware-locked with the hero section on the compositor thread with 0 lag.
  const syncBaseline = React.useCallback(() => {
    const heroProbe = document.getElementById("hero-baseline-probe");
    const indDot = document.getElementById("indicator-baseline-dot");
    const container = heroAsideRef.current;

    if (heroProbe && container) {
      const heroRect = heroProbe.getBoundingClientRect();
      const offsetParent = container.offsetParent as HTMLElement | null;
      const parentTop = offsetParent ? offsetParent.getBoundingClientRect().top : 0;

      // Distance from document / parent top to hero baseline (bottom edge of "Alim Khalelov")
      const heroBaselineInParent = heroRect.bottom - parentTop;

      if (indDot) {
        const indRect = indDot.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        // Distance from container top to the indicator text baseline
        const probeOffsetInContainer = indRect.bottom - containerRect.top;
        setHeroDocTop(heroBaselineInParent - probeOffsetInContainer);
      } else {
        // Fallback estimate before probe is ready (lg:text-[2rem] with leading 1.05 has baseline ~27px)
        setHeroDocTop(heroBaselineInParent - 27);
      }
    }
  }, []);

  // Measure on mount, window resize, and font load
  React.useEffect(() => {
    syncBaseline();
    window.addEventListener("resize", syncBaseline);
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(syncBaseline);
    }
    return () => window.removeEventListener("resize", syncBaseline);
  }, [syncBaseline]);

  // Delay the initial entrance of "hey, I'm" by 800ms
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setHasEntered(true);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  // Re-sync baseline once the indicator probe mounts
  React.useEffect(() => {
    if (hasEntered) {
      const id = requestAnimationFrame(() => {
        syncBaseline();
      });
      return () => cancelAnimationFrame(id);
    }
  }, [hasEntered, syncBaseline]);

  // Track active section on scroll (throttled via rAF to avoid layout thrashing)
  React.useEffect(() => {
    let rafId = 0;

    const updateActive = () => {
      rafId = 0;
      const projectsEl = document.getElementById("projects");
      const resumeEl = document.getElementById("resume");
      const postsEl = document.getElementById("posts");
      const networkEl = document.getElementById("network");
      const bookEl = document.getElementById("book-call");

      const threshold = 260;

      if (bookEl && bookEl.getBoundingClientRect().top <= threshold) {
        setActiveId("book-call");
      } else if (networkEl && networkEl.getBoundingClientRect().top <= threshold) {
        setActiveId("network");
      } else if (postsEl && postsEl.getBoundingClientRect().top <= threshold) {
        setActiveId("posts");
      } else if (resumeEl && resumeEl.getBoundingClientRect().top <= threshold) {
        setActiveId("resume");
      } else if (projectsEl && projectsEl.getBoundingClientRect().top <= threshold) {
        setActiveId("projects");
      } else {
        setActiveId("hero");
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateActive);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    updateActive();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const currentSection = SECTIONS.find((s) => s.id === activeId) || SECTIONS[1];

  return (
    <>
      {/* 1. HERO INDICATOR: Absolute position in document flow.
          Scrolls synchronously with "Alim Khalelov" on the GPU compositor with ZERO lag. */}
      <div
        ref={heroAsideRef}
        aria-label="Hero section indicator"
        className="hidden lg:flex absolute z-30 pointer-events-none select-none flex-col items-end"
        style={{
          left: 0,
          width: "calc(50vw - 28rem + 0.5rem)",
          top: `${heroDocTop}px`,
        }}
      >
        <div className="pr-5 sm:pr-6 flex items-center justify-end relative">
          {/* Static reference probe for 100% accurate baseline measurement without transform jitter */}
          <span
            id="indicator-baseline-probe"
            aria-hidden="true"
            className="text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight whitespace-nowrap opacity-0 pointer-events-none select-none absolute right-5 sm:right-6 invisible"
            style={{
              fontFamily:
                "var(--font-sf-pro-rounded), 'SF Pro Rounded', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              lineHeight: 1.05,
            }}
          >
            hey, I&apos;m
            <span
              id="indicator-baseline-dot"
              className="inline-block w-0 h-0 align-baseline pointer-events-none select-none"
            />
          </span>

          <AnimatePresence>
            {hasEntered && activeId === "hero" && (
              <motion.span
                initial={{ opacity: 0, filter: "blur(8px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(8px)" }}
                transition={{
                  duration: 0.85,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight text-white/35 drop-shadow-[0_2px_12px_rgba(0,0,0,0.18)] whitespace-nowrap text-right"
                style={{
                  fontFamily:
                    "var(--font-sf-pro-rounded), 'SF Pro Rounded', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                  lineHeight: 1.05,
                }}
              >
                hey, I&apos;m
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 2. STANDALONE SECTIONS (Posts, Network): Fixed eye-level rail at 130px */}
      <aside
        aria-label="Current section indicator"
        className="hidden lg:flex fixed z-30 pointer-events-none select-none flex-col items-end"
        style={{
          left: 0,
          width: "calc(50vw - 28rem + 0.5rem)",
          top: "130px",
        }}
      >
        <div className="pr-5 sm:pr-6 flex items-center justify-end">
          <AnimatePresence mode="wait">
            {["network", "posts"].includes(activeId) && (
              <motion.span
                key={activeId}
                initial={{ opacity: 0, y: 14, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -14, filter: "blur(8px)" }}
                transition={{
                  duration: 0.6,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight text-white/35 drop-shadow-[0_2px_12px_rgba(0,0,0,0.18)] whitespace-nowrap text-right"
                style={{
                  fontFamily:
                    "var(--font-sf-pro-rounded), 'SF Pro Rounded', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                  lineHeight: 1.05,
                }}
              >
                {currentSection.label}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </aside>
    </>
  );
}