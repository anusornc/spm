import { FILE_KINDS, FILE_RULES, type FileKind } from "@/lib/projects/validation";

export const STATUS_LABEL: Record<string, string> = {
  pending: "รออนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ถูกปฏิเสธ",
};

export const FILE_KIND_LABEL = Object.fromEntries(
  FILE_KINDS.map((kind) => [kind, FILE_RULES[kind].label]),
) as Record<FileKind, string>;

export function fileKindLabel(kind: string): string {
  return (FILE_KIND_LABEL as Record<string, string>)[kind] ?? kind;
}

export const FILE_INPUTS = FILE_KINDS.map((kind) => {
  const rule = FILE_RULES[kind];
  const ext = rule.ext.slice(1).toUpperCase();
  const maxMb = rule.maxBytes / (1024 * 1024);
  return {
    kind,
    label: `${rule.label} (${ext}, ≤ ${maxMb}MB)`,
    accept: rule.ext,
    required: rule.required,
  };
});