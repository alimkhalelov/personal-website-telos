"use client";

import * as React from "react";

interface DockingHeaderProps {
  sectionId: string;
  title: string;
  rightAction?: React.ReactNode;
  className?: string;
}

export function DockingHeader({
  sectionId,
  title,
  rightAction,
  className = "",
}: DockingHeaderProps) {
  const anchorRef = React.useRef<HTMLDivElement>(null);
  const textRef = React.useRef<HTMLHeadingElement>(null);
  const floatingRef = React.useRef<HTMLDivElement>(null);

  const [isLg, setIsLg] = React.useState(false);
  const textWidthRef = React.useRef(130);

  // Check screen width for desktop breakpoint (>= 1024px)
  React.useEffect(() => {
    const checkWidth = () => {
      setIsLg(window.innerWidth >= 1024);
    };
    checkWidth();
    window.addEventListener("resize", checkWidth, { passive: true });
    return () => window.removeEventListener("resize", checkWidth);
  }, []);

  // Measure text width once mounted/resized
  React.useEffect(() => {
    if (textRef.current) {
      textWidthRef.current = textRef.current.offsetWidth || 130;
    }
  }, [title, isLg]);

  // Scroll-driven docking kinematics directly on DOM ref (zero React re-renders while scrolling)
  React.useEffect(() => {
    const el = floatingRef.current;
    if (!el) return;

    if (!isLg) {
      el.style.position = "relative";
      el.style.top = "";
      el.style.left = "";
      el.style.transform = "none";
      el.style.opacity = "0.85";
      return;
    }

    let rafId = 0;

    const updatePosition = () => {
      rafId = 0;
      const anchor = anchorRef.current;
      const target = floatingRef.current;
      if (!anchor || !target) return;

      const top = anchor.getBoundingClientRect().top;
      const sectionEl = document.getElementById(sectionId);
      const sectionBottom = sectionEl ? sectionEl.getBoundingClientRect().bottom : 9999;

      const dockY = 130;
      const takeoffY = 240;
      const exitThreshold = 220;
      const maxShiftX = -(textWidthRef.current + 40);

      if (top > takeoffY) {
        target.style.position = "relative";
        target.style.top = "";
        target.style.left = "";
        target.style.transform = "translate3d(0px, 0px, 0)";
        target.style.opacity = "0.85";
        return;
      }

      if (top > dockY && top <= takeoffY) {
        const rawProgress = (takeoffY - top) / (takeoffY - dockY);
        const eased = 1 - Math.pow(1 - rawProgress, 3);
        const currentX = maxShiftX * eased;
        const currentOpacity = 0.85 - eased * (0.85 - 0.35);

        target.style.position = "relative";
        target.style.top = "";
        target.style.left = "";
        target.style.transform = `translate3d(${currentX}px, 0px, 0)`;
        target.style.opacity = String(currentOpacity);
        return;
      }

      let exitY = 0;
      let exitOpacity = 0.35;
      if (sectionBottom < exitThreshold) {
        const exitProgress = Math.min(1, Math.max(0, (exitThreshold - sectionBottom) / 100));
        exitY = -exitProgress * 22;
        exitOpacity = 0.35 * (1 - exitProgress);
      }

      target.style.position = "fixed";
      target.style.top = "130px";
      target.style.left = "calc(50vw - 28rem + 1.5rem)";
      target.style.transform = `translate3d(${maxShiftX}px, ${exitY}px, 0)`;
      target.style.opacity = String(exitOpacity);
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updatePosition);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    updatePosition();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isLg, sectionId]);

  return (
    <div
      ref={anchorRef}
      className={`relative flex items-center justify-between pb-1 h-9 sm:h-10 w-full ${className}`}
    >
      <div
        ref={floatingRef}
        className="pointer-events-none select-none flex items-center"
        style={{
          position: "relative",
          opacity: 0.85,
          willChange: isLg ? "transform, opacity" : undefined,
          zIndex: 30,
        }}
      >
        <h2
          ref={textRef}
          className="text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.18)] whitespace-nowrap"
          style={{
            fontFamily:
              "var(--font-sf-pro-rounded), 'SF Pro Rounded', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
            lineHeight: 1.05,
          }}
        >
          {title}
        </h2>
      </div>

      {rightAction && (
        <div className="ml-auto flex items-center z-10 pointer-events-auto">
          {rightAction}
        </div>
      )}
    </div>
  );
}
