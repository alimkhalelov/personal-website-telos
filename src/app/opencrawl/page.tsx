import type { Metadata } from "next";
import { TailoredPortfolioPage } from "@/components/home/tailored-portfolio-page";
import profiles from "@/content/tailored-profiles.json";

const profile = profiles.opencrawl;

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Alim Khalelov | ${profile.subtitle}`,
  description: profile.summary,
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OpenCrawlPortfolioPage() {
  return (
    <TailoredPortfolioPage
      slug={profile.slug}
      trackingTitle={profile.trackingTitle}
      subtitle={profile.subtitle}
      resumeHref={`/${profile.filename}`}
      bio={profile.summary}
      projectOrder={profile.projectOrder}
    />
  );
}
