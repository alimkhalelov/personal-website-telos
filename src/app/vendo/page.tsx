import type { Metadata } from "next";
import { TailoredPortfolioPage } from "@/components/home/tailored-portfolio-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Alim Khalelov | AI-Native Product Manager",
  description:
    "Product builder with 5+ years leading 0-to-1 roadmaps across AI software, generative UI tools, and monetization systems.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function VendoPortfolioPage() {
  return (
    <TailoredPortfolioPage
      slug="vendo"
      trackingTitle="Vendo Targeted Portfolio (hiring@vendo.run)"
      subtitle="AI-Native Product Manager"
      resumeHref="/2026_Alim_Khalelov_Generative_UI_PM_Resume.pdf"
      bio="Product builder with 5+ years leading 0-to-1 roadmaps across AI software, generative UI tools, and monetization systems. Built Rabbithole, a sandboxed mini-app playground where users turn short prompts and HTML into live micro-apps using 24 modular blocks and a spatial canvas."
      projectOrder={["rabbithole", "ocus", "goal-classifier", "nebuly", "tempo", "residual-intellect"]}
    />
  );
}
