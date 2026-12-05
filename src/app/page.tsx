import Capabilities from "@/components/capabilities";
import Cta from "@/components/cta";
import Hero from "@/components/hero";
import Metrics from "@/components/metrics";
import ProjectCard from "@/components/project-card";
import Reveal from "@/components/reveal";
import Ticker from "@/components/ticker";
import { getFeaturedProjects } from "@/lib/projects";

export default function Home() {
  const featured = getFeaturedProjects();

  return (
    <>
      <Hero />
      <Ticker />

      <section className="mx-auto max-w-6xl px-6 py-24 lg:py-32">
        <Reveal>
          <h2 className="max-w-2xl font-display text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
            Systems that shipped.
          </h2>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {featured.map((project, i) => {
            // The first card leads at full width. If that leaves an odd count
            // behind it, the last card spans too, so no card sits alone in a row.
            const wide = i === 0 || (i === featured.length - 1 && (featured.length - 1) % 2 === 1);
            return (
              <Reveal key={project.slug} delay={i === 0 ? 0 : 80} className={wide ? "h-full lg:col-span-2" : "h-full"}>
                <ProjectCard project={project} wide={wide} />
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="border-y border-line bg-ink-2/40">
        <Reveal className="mx-auto max-w-6xl px-6 py-16 lg:py-20">
          <Metrics
            items={[
              { value: 4, label: "flagship builds" },
              { value: 7021, label: "customers scored" },
              { value: 0.84, decimals: 2, label: "ROC-AUC, churn task" },
              { value: 25, label: "DAX measures shipped" },
            ]}
          />
        </Reveal>
      </section>

      <Capabilities />
      <Cta />
    </>
  );
}
