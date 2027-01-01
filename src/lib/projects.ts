import { projects, contributedProjects } from "@/data/projects";

/** URL form of a tag: "Gitlab CI/CD" -> "gitlab-ci-cd". Spellings that differ only in case merge. */
export const tagSlug = (tag: string) => tag.toLowerCase().replace(/[\s/]+/g, "-");

export interface ProjectTag {
  slug: string;
  /** Spelling used by the first project that has the tag. */
  label: string;
  count: number;
}

/** Every project tag, most used first, then alphabetically. */
export function projectTags(): ProjectTag[] {
  const tags = new Map<string, ProjectTag>();
  for (const label of [...projects, ...contributedProjects].flatMap((p) => p.tags)) {
    const slug = tagSlug(label);
    const tag = tags.get(slug) ?? { slug, label, count: 0 };
    tags.set(slug, { ...tag, count: tag.count + 1 });
  }
  return [...tags.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
