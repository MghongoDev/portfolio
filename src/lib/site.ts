export const site = {
  name: "David Mghongo Mwandairo",
  role: "Data Engineer & Data Scientist",
  tagline:
    "I design pipelines, models, and dashboards that survive contact with real data, from raw API JSON to boardroom-ready answers.",
  url: "https://dmwandairo.vercel.app",
  /** Shows the "open to roles" line in the hero. Set to false when not looking. */
  openToRoles: true,
  links: {
    email: "mwandairodavid@gmail.com",
    phone: "+254 705 197 185",
    github: "https://github.com/MghongoDev",
    githubUser: "MghongoDev",
    linkedin: "https://www.linkedin.com/in/david-mwandairo/",
  },
} as const;

export type ShowcaseProject = {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  repo: string;
  year: string;
};

// Not Case Studies: shown on the Projects index only, linking to their repos.
export const showcaseProjects: ShowcaseProject[] = [
  {
    slug: "duebell",
    title: "Duebell",
    summary:
      "Describe a job in plain English and Duebell sends a PayPal invoice, scores how likely the client is to pay late, and drafts a reminder you approve. The model only fills a form that the usual checks validate; the last live parsing test got 50 of 50 fields right.",
    tags: ["Python", "FastAPI", "LLM", "PayPal API", "SQLite"],
    repo: "https://github.com/MghongoDev/Duebell",
    year: "2026",
  },
  {
    slug: "thusfar",
    title: "Thusfar",
    summary:
      "Two agents in a team chat. The scribe logs each decision with who made it and why; the builder reads that log before every task and challenges a request that breaks a decision until a human overrides it. Six scripted scenarios test both agents.",
    tags: ["AI agents", "Python", "PostgreSQL", "Docker"],
    repo: "https://github.com/MghongoDev/Thusfar",
    year: "2026",
  },
  {
    slug: "duewright",
    title: "Duewright",
    summary:
      "A task manager with one tested core and two thin interfaces, a CLI and REST API over the same business logic. The core is built test-first with ADRs; follow-up work on PostgreSQL persistence and published docs is in progress.",
    tags: ["Python", "pytest", "FastAPI", "Domain design"],
    repo: "https://github.com/MghongoDev/Duewright",
    year: "2026",
  },
];
