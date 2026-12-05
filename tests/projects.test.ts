import { describe, expect, it } from "vitest";
import { getAllProjectSlugs, getFeaturedProjects, getHomeProjects, getProjectHtml, getProjectMeta } from "../src/lib/projects";

const EXPECTED_FEATURED = [
  "marketfeed-lakehouse",
  "ai-usage-cost-reliability-monitor",
  "fineract-analytics-platform",
  "signaltel-churn-intelligence",
  "tembo-hotel-analysis",
];

// The home page shows the four case studies that speak most to data and AI roles.
const EXPECTED_HOME = [
  "marketfeed-lakehouse",
  "ai-usage-cost-reliability-monitor",
  "fineract-analytics-platform",
  "signaltel-churn-intelligence",
];

// A distinctive string that must survive compilation into each case study's HTML.
const MARKERS: Record<string, string> = {
  "marketfeed-lakehouse": "medallion",
  "fineract-analytics-platform": "diagram",
  "signaltel-churn-intelligence": "0.6129",
  "tembo-hotel-analysis": "Power BI",
  "ai-usage-cost-reliability-monitor": "simulator",
};

describe("content pipeline", () => {
  it("exposes exactly the featured case studies in display order", () => {
    expect(getFeaturedProjects().map((p) => p.slug)).toEqual(EXPECTED_FEATURED);
  });

  it("puts four featured case studies on the home page, in display order", () => {
    expect(getHomeProjects().map((p) => p.slug)).toEqual(EXPECTED_HOME);
  });

  it.each(getAllProjectSlugs())("%s has a cover that the dark theme can show", (slug) => {
    const { cover } = getProjectMeta(slug);
    // Covers are SVGs drawn in the site palette, because a light raster export
    // looks muddy on ink. A raster joins this list only once it is checked dark.
    const darkRasters = ["/assets/marketfeed/medallion-carousel.png"];
    if (cover && !darkRasters.includes(cover)) expect(cover).toMatch(/\.svg$/);
  });

  it("throws loudly for an unknown project", () => {
    expect(() => getProjectMeta("does-not-exist")).toThrow();
  });

  it.each(getAllProjectSlugs())("%s has complete, valid front-matter", (slug) => {
    const meta = getProjectMeta(slug);
    expect(meta.title.length).toBeGreaterThan(0);
    expect(meta.tagline.length).toBeGreaterThan(0);
    expect(meta.summary.length).toBeGreaterThan(0);
    expect(meta.date).toMatch(/^\d{4}-\d{2}$/);
    expect(meta.tags.length).toBeGreaterThan(0);
    expect(meta.repo).toMatch(/^https:\/\/github\.com\//);
  });

  it.each(getAllProjectSlugs())("%s compiles to article HTML with template sections", async (slug) => {
    const html = await getProjectHtml(slug);
    expect(html).toContain("<h2");
    expect(html).toContain("Context");
    expect(html).toContain("Results");
    expect(html).toContain(MARKERS[slug]);
    expect(html).not.toContain("[object Object]");
  });

  it("wraps every case-study table in a labelled, keyboard-scrollable region", async () => {
    const html = await getProjectHtml("signaltel-churn-intelligence");
    const tables = html.match(/<table/g)?.length ?? 0;
    const wrapped = html.match(/<div class="table-scroll" role="region" aria-label="[^"]+" tabindex="0"><table/g)?.length ?? 0;
    expect(tables).toBeGreaterThan(0);
    expect(wrapped).toBe(tables);
  });
});
