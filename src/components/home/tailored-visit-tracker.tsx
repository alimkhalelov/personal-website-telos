"use client";

import * as React from "react";

interface TailoredVisitTrackerProps {
  slug: string;
  title: string;
}

/**
 * Fires a non-blocking analytics beacon after first paint so tailored outreach
 * routes stay statically cached at the CDN edge without serverless cold starts.
 */
export function TailoredVisitTracker({ slug, title }: TailoredVisitTrackerProps) {
  const sentRef = React.useRef(false);

  React.useEffect(() => {
    let rafId = 0;
    let timerId = 0;

    const sendVisit = () => {
      if (sentRef.current) return;
      sentRef.current = true;

      const payload = JSON.stringify({
        slug,
        title,
        referer: document.referrer || "Direct Email / Outreach",
      });

      if (typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        if (navigator.sendBeacon("/api/visit", blob)) {
          return;
        }
      }

      fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        credentials: "same-origin",
      }).catch(() => {});
    };

    rafId = window.requestAnimationFrame(() => {
      timerId = window.setTimeout(sendVisit, 0);
    });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, [slug, title]);

  return null;
}
