import type { Metadata } from "next";
import { TailoredPortfolioPage } from "@/components/home/tailored-portfolio-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Alim Khalelov | AI-Native Product Manager",
  description:
    "Product builder with 5+ years leading 0-to-1 interactive AI products, creator ecosystems, and monetization loops.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function RosebudPortfolioPage() {
  return (
    <TailoredPortfolioPage
      slug="rosebud"
      trackingTitle="Rosebud AI Targeted Portfolio (support@rosebud.ai)"
      subtitle="AI-Native Product Manager"
      resumeHref="/2026_Alim_Khalelov_Interactive_AI_PM_Resume.pdf"
      bio="Product builder with 5+ years leading 0-to-1 interactive AI products, creator ecosystems, and monetization loops. Built Rabbithole, a browser playground where users spin prompts into live mini-apps and remix builds in a shared feed, and won GameDev AI Hackathon 2025."
      projectOrder={["rabbithole", "tempo", "goal-classifier", "nebuly", "ocus", "residual-intellect"]}
    />
  );
}
