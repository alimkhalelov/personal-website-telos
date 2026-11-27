"use client";

import * as React from "react";
import { DockingHeader } from "@/components/home/docking-header";
import { Skeleton } from "@/components/ui/skeleton";

declare global {
  interface Window {
    Cal?: any;
  }
}

const CAL_LINK = "alim-xjzgyu/30min";
const CAL_NAMESPACE = "30min";

/**
 * Native inline Cal.com booking widget anchored at the bottom of the page.
 * Uses DockingHeader (matching Projects) and transparent glass CSS variables
 * so the calendar sits directly inside a single frosted One UI glass surface.
 */
export function CalBookingSection() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [calReady, setCalReady] = React.useState(false);

  React.useEffect(() => {
    const section = sectionRef.current;
    const container = containerRef.current;
    if (!section || !container) return;

    let started = false;
    let fallbackTimer: number | null = null;
    const mutationObserver = new MutationObserver(() => {
      const iframe = container.querySelector("iframe");
      if (iframe) {
        iframe.addEventListener("load", () => setCalReady(true), { once: true });
        window.setTimeout(() => setCalReady(true), 1200);
        mutationObserver.disconnect();
      }
    });

    const initCal = () => {
      if (started || typeof window === "undefined") return;
      started = true;
      container.innerHTML = "";
      mutationObserver.observe(container, { childList: true, subtree: true });
      fallbackTimer = window.setTimeout(() => setCalReady(true), 5000);

      if (!window.Cal) {
        (function (C: any, A: string, L: string) {
          const p = function (a: any, ar: any) {
            a.q.push(ar);
          };
          const d = C.document;
          C.Cal =
            C.Cal ||
            function () {
              const cal = C.Cal;
              const ar = arguments;
              if (!cal.loaded) {
                cal.ns = {};
                cal.q = cal.q || [];
                const script = d.createElement("script");
                script.src = A;
                script.async = true;
                d.head.appendChild(script);
                cal.loaded = true;
              }
              if (ar[0] === L) {
                const api: any = function () {
                  p(api, arguments);
                };
                const namespace = ar[1];
                api.q = api.q || [];
                if (typeof namespace === "string") {
                  cal.ns[namespace] = cal.ns[namespace] || api;
                  p(cal.ns[namespace], ar);
                  p(cal, ["initNamespace", namespace]);
                } else {
                  p(cal, ar);
                }
                return;
              }
              p(cal, ar);
            };
        })(window, "https://app.cal.com/embed/embed.js", "init");
      }

      window.Cal("init", CAL_NAMESPACE, { origin: "https://cal.com" });

      const ns = window.Cal.ns?.[CAL_NAMESPACE];
      if (ns) {
        ns("inline", {
          elementOrSelector: "#my-cal-inline-30min",
          config: { layout: "month_view", theme: "dark" },
          calLink: CAL_LINK,
        });

        ns("ui", {
          theme: "dark",
          cssVarsPerTheme: {
            dark: {
              "cal-bg": "transparent",
              "cal-bg-emphasis": "rgba(255, 255, 255, 0.14)",
              "cal-bg-subtle": "rgba(255, 255, 255, 0.04)",
              "cal-bg-muted": "transparent",
              "cal-border": "rgba(255, 255, 255, 0.16)",
              "cal-border-booker": "rgba(255, 255, 255, 0.14)",
              "cal-border-subtle": "rgba(255, 255, 255, 0.12)",
              "cal-border-emphasis": "rgba(255, 255, 255, 0.32)",
              "cal-brand": "#ffffff",
              "cal-brand-emphasis": "rgba(255, 255, 255, 0.92)",
              "cal-brand-text": "#0f172a",
              "cal-text": "#ffffff",
              "cal-text-emphasis": "#ffffff",
              "cal-text-subtle": "rgba(255, 255, 255, 0.90)",
              "cal-text-muted": "rgba(255, 255, 255, 0.74)",
            },
          },
          hideEventTypeDetails: false,
          layout: "month_view",
        });
      }
    };

    const viewportObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          initCal();
          viewportObserver.disconnect();
        }
      },
      { rootMargin: "450px" }
    );
    viewportObserver.observe(section);

    return () => {
      viewportObserver.disconnect();
      mutationObserver.disconnect();
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <section ref={sectionRef} id="book-call" className="flex flex-col gap-6 pt-2">
      <DockingHeader
        sectionId="book-call"
        title="Book a Call"
        rightAction={
          <a
            href={`https://cal.com/${CAL_LINK}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-white/60 hover:text-white transition-colors !no-underline"
            style={{ fontFamily: "'Google Sans', sans-serif" }}
          >
            Open in Cal.com →
          </a>
        }
      />

      <div className="relative w-full min-h-[420px] rounded-[24px] border border-white/20 bg-slate-950/38 backdrop-blur-2xl overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.22)]">
        {!calReady && (
          <div aria-hidden="true" className="p-6 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-40 rounded-md" />
                <Skeleton className="h-4 w-56 rounded-md" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-16 rounded-lg" />
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
            </div>
            <div className="grid grid-cols-7 gap-2.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={`hdr-${i}`} className="h-4 rounded" />
              ))}
              {Array.from({ length: 28 }).map((_, i) => (
                <Skeleton key={`cell-${i}`} className="h-10 rounded-xl" />
              ))}
            </div>
          </div>
        )}
        <div
          ref={containerRef}
          id="my-cal-inline-30min"
          className="w-full"
          style={{ width: "100%", overflow: "hidden" }}
        />
      </div>
    </section>
  );
}
