import { after, NextRequest, NextResponse } from "next/server";
import {
  OWNER_COOKIE,
  isAutomatedBotOrProbe,
  verifyOwnerToken,
} from "@/lib/admin-auth";
import { recordClick } from "@/lib/link-tracker";
import profiles from "@/content/tailored-profiles.json";

export const dynamic = "force-dynamic";

const PROFILE_MAP: Record<string, { trackingTitle?: string }> = profiles;
const ALLOWED_VISIT_SLUGS = new Set([...Object.keys(PROFILE_MAP), "laminar"]);

function sanitizeText(value: unknown, maxLen: number): string {
  return String(value ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.text();
    let body: Record<string, unknown> | null = null;
    try {
      body = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const slug = sanitizeText(body?.slug, 64).toLowerCase();
    if (!slug || !ALLOWED_VISIT_SLUGS.has(slug)) {
      return NextResponse.json({ error: "Invalid visit slug" }, { status: 400 });
    }

    const isOwner = verifyOwnerToken(req.cookies.get(OWNER_COOKIE)?.value);
    if (isOwner) {
      return NextResponse.json(
        { ok: true, skipped: "owner" },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const defaultTitle = PROFILE_MAP[slug]?.trackingTitle || slug;
    const title = sanitizeText(body?.title, 140) || defaultTitle;
    const referer =
      sanitizeText(body?.referer, 300) ||
      req.headers.get("referer") ||
      "Direct Email / Outreach";
    const userAgent = req.headers.get("user-agent") || "";

    if (isAutomatedBotOrProbe(userAgent, slug, title, referer)) {
      return NextResponse.json(
        { ok: true, skipped: "bot" },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";
    const country = req.headers.get("x-vercel-ip-country") || "Unknown";
    const city = safeDecode(req.headers.get("x-vercel-ip-city") || "") || "Unknown";
    const region = req.headers.get("x-vercel-ip-country-region") || "";

    after(() =>
      recordClick({
        slug,
        targetUrl: `https://alim.dest.page/${slug}`,
        title,
        ip,
        country,
        city,
        region,
        referer,
        userAgent,
      }).catch((err) => {
        console.error(`[/api/visit/${slug}] recordClick failed:`, err);
      })
    );

    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[/api/visit] request failed:", err);
    return NextResponse.json({ error: "Failed to record visit" }, { status: 500 });
  }
}
