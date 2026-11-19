import type { ProjectMetadata } from "./validation";

export function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export function parseMetadata(formData: FormData): ProjectMetadata {
  const major = getString(formData, "major");
  return {
    titleTh: getString(formData, "titleTh"),
    titleEn: getString(formData, "titleEn") || null,
    abstract: getString(formData, "abstract"),
    keywords: getString(formData, "keywords"),
    academicYear: Number.parseInt(getString(formData, "academicYear"), 10),
    semester: Number.parseInt(getString(formData, "semester"), 10),
    major: major === "CS" || major === "IT" ? major : (major as "CS" | "IT"),
    advisor: getString(formData, "advisor") || null,
    authors: formData
      .getAll("authors")
      .filter((a): a is string => typeof a === "string")
      .map((a) => a.trim())
      .filter((a) => a.length > 0),
  };
}