import fs from "node:fs";
import path from "node:path";

export type ExperienceEntry = {
  period: string;
  role: string;
  org: string;
  summary: string;
  tags: string[];
};

/** Reads content/experience.json and fails the build on a malformed entry. */
export function getExperience(): ExperienceEntry[] {
  const file = path.join(process.cwd(), "content", "experience.json");
  const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as { entries: ExperienceEntry[] };
  if (!Array.isArray(parsed.entries) || parsed.entries.length === 0) {
    throw new Error("content/experience.json must define a non-empty entries array");
  }
  for (const entry of parsed.entries) {
    for (const key of ["period", "role", "org", "summary"] as const) {
      if (typeof entry[key] !== "string" || entry[key].length === 0) {
        throw new Error(`Experience entry missing required field "${key}"`);
      }
    }
  }
  return parsed.entries;
}
