"use client";

import * as React from "react";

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
  const [heroDocTop, setHeroDocTop] = React.useState<number>(175);
  const heroAsideRef = React.useRef<HTMLDivElement>(null);

  const syncBaseline = React.useCallback(() => {
    const heroProbe = document.getElementById("hero-baseline-probe");
    const indDot = document.getElementById("indicator-baseline-dot");
    const container = heroAsideRef.current;

    if (heroProbe && container) {
      const heroRect = heroProbe.getBoundingClientRect();
      const offsetParent = container.offsetParent as HTMLElement | null;
      const parentTop = offsetParent ? offsetParent.getBoundingClientRect().top : 0;
      const heroBaselineInParent = heroRect.bottom - parentTop;

      if (indDot) {
        const indRect = indDot.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const probeOffsetInContainer = indRect.bottom - containerRect.top;
        setHeroDocTop(heroBaselineInParent - probeOffsetInContainer);
      } else {
        setHeroDocTop(heroBaselineInParent - 27);
      }
    }
  }, []);

  React.useEffect(() => {
    syncBaseline();
    window.addEventListener("resize", syncBaseline, { passive: true });
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(syncBaseline);
    }
    return () => window.removeEventListener("resize", syncBaseline);
  }, [syncBaseline]);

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
  const showStandalone = ["network", "posts"].includes(activeId);

  return (
    <>
      {/* 1. HERO INDICATOR: Zero-delay compositor-locked CSS visibility */}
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

          <span
            className={`text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight text-white/35 drop-shadow-[0_2px_12px_rgba(0,0,0,0.18)] whitespace-nowrap text-right transition-opacity duration-200 ease-out ${
              activeId === "hero" ? "opacity-100" : "opacity-0"
            }`}
            style={{
              fontFamily:
                "var(--font-sf-pro-rounded), 'SF Pro Rounded', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              lineHeight: 1.05,
            }}
          >
            hey, I&apos;m
          </span>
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
          <span
            className={`text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight text-white/35 drop-shadow-[0_2px_12px_rgba(0,0,0,0.18)] whitespace-nowrap text-right transition-all duration-200 ease-out ${
              showStandalone ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
            }`}
            style={{
              fontFamily:
                "var(--font-sf-pro-rounded), 'SF Pro Rounded', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
              lineHeight: 1.05,
            }}
          >
            {currentSection.label}
          </span>
        </div>
      </aside>
    </>
  );
}
