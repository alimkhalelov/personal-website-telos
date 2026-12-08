import { getAllProjects } from "@/lib/projects-data";
import { AppStoreProjectCard } from "./app-store-project-card";
import { DockingHeader } from "@/components/home/docking-header";
import { AdminDraftsMarqueeGate } from "./admin-private-marquee";

interface FeaturedProjectsStripProps {
  className?: string;
  order?: string[];
  includeSlugs?: string[];
}

export function FeaturedProjectsStrip({ className = "", order, includeSlugs }: FeaturedProjectsStripProps) {
  const projects = getAllProjects();

  let featuredAppProjects = projects.filter(
    (p) => (p.isPublic || (includeSlugs && includeSlugs.includes(p.slug))) && p.appStoreLayout
  );
  if (order && order.length > 0) {
    featuredAppProjects = [...featuredAppProjects].sort((a, b) => {
      const idxA = order.indexOf(a.slug);
      const idxB = order.indexOf(b.slug);
      const posA = idxA === -1 ? 999 : idxA;
      const posB = idxB === -1 ? 999 : idxB;
      return posA - posB;
    });
  } else {
    featuredAppProjects = [...featuredAppProjects].sort((a, b) =>
      b.initiationDate.localeCompare(a.initiationDate)
    );
  }

  return (
    <section id="projects" className={`flex flex-col gap-8 w-full ${className}`}>
      {/* Dynamic Docking Section Header: In-flow above cards, glides left on scroll into left rail */}
      <DockingHeader
        sectionId="projects"
        title="Projects"
      />

      {/* Featured Public Apps in App Store Layout (Clean, No Dividers) */}
      <div className="flex flex-col gap-14 sm:gap-16">
        {featuredAppProjects.map((proj, idx) => (
          <div key={proj.slug}>
            <AppStoreProjectCard
              slug={proj.slug}
              title={proj.title}
              subtitle={proj.subtitle || proj.headline}
              iconSrc={proj.iconSrc || "/projects/tempo/icon.svg"}
              demoUrl={proj.demoUrl}
              isPublic={true}
              aspectRatio={proj.aspectRatio || "9/16"}
              videoSrc={proj.videoSrc}
              videoPoster={proj.videoPoster}
              videos={proj.videos}
              screenshots={proj.screenshots || []}
              priority={idx === 0}
            />
          </div>
        ))}
      </div>

      {/* Admin-only marquee lazy-loaded strictly when authenticated as admin */}
      <AdminDraftsMarqueeGate />
    </section>
  );
}
