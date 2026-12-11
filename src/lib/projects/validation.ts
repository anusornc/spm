export const FILE_KINDS = ["thesis", "manual", "source", "slides", "video"] as const;
export type FileKind = (typeof FILE_KINDS)[number];

type FileRule = {
  label: string;
  ext: string;
  mimes: string[];
  maxBytes: number;
  required: boolean;
};

const MB = 1024 * 1024;

export const FILE_RULES: Record<FileKind, FileRule> = {
  thesis: { label: "Thesis", ext: ".pdf", mimes: ["application/pdf"], maxBytes: 50 * MB, required: true },
  manual: { label: "คู่มือ", ext: ".pdf", mimes: ["application/pdf"], maxBytes: 50 * MB, required: false },
  source: {
    label: "source code",
    ext: ".zip",
    mimes: ["application/zip", "application/x-zip-compressed"],
    maxBytes: 200 * MB,
    required: false,
  },
  slides: {
    label: "slides",
    ext: ".pptx",
    mimes: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
    maxBytes: 100 * MB,
    required: false,
  },
  video: { label: "video", ext: ".mp4", mimes: ["video/mp4"], maxBytes: 100 * MB, required: false },
};

export type ProjectMetadata = {
  titleTh: string;
  titleEn: string | null;
  abstract: string;
  keywords: string;
  academicYear: number;
  semester: number;
  major: string;
  advisor: string | null;
  githubUrl: string | null;
  authors: string[];
};

export function validateMetadata(meta: ProjectMetadata): string[] {
  const errors: string[] = [];
  if (!meta.titleTh) errors.push("กรุณากรอกชื่อโครงงานภาษาไทย");
  if (meta.authors.length === 0) errors.push("กรุณาระบุผู้จัดทำอย่างน้อย 1 คน");
  if (!Number.isInteger(meta.academicYear) || meta.academicYear <= 0) {
    errors.push("ปีการศึกษาไม่ถูกต้อง");
  }
  if (meta.semester !== 1 && meta.semester !== 2) errors.push("ภาคเรียนต้องเป็น 1 หรือ 2");
  if (meta.major !== "CS" && meta.major !== "IT") errors.push("สาขาต้องเป็น CS หรือ IT");
  if (!meta.abstract) errors.push("กรุณากรอกบทคัดย่อ");
  if (!meta.keywords) errors.push("กรุณากรอก keywords");

  // Validate GitHub URL if provided
  if (meta.githubUrl) {
    try {
      const url = new URL(meta.githubUrl);
      if (url.hostname !== "github.com") {
        errors.push("ลิงก์ GitHub ต้องเป็น github.com เท่านั้น");
      }
    } catch {
      errors.push("รูปแบบลิงก์ GitHub ไม่ถูกต้อง");
    }
  }

  return errors;
}

export type UploadEntry = { kind: FileKind; file: File };

export function validateFiles(entries: UploadEntry[]): string[] {
  const errors: string[] = [];
  if (!entries.some((e) => e.kind === "thesis")) {
    errors.push("กรุณาแนบไฟล์ Thesis (PDF)");
  }
  for (const { kind, file } of entries) {
    const rule = FILE_RULES[kind];
    if (!file.name.toLowerCase().endsWith(rule.ext)) {
      errors.push(`ไฟล์${rule.label}ต้องเป็น ${rule.ext} เท่านั้น`);
    } else if (!rule.mimes.includes(file.type)) {
      errors.push(`ชนิดไฟล์ (MIME) ของ${rule.label}ไม่ถูกต้อง`);
    }
    if (file.size > rule.maxBytes) {
      errors.push(`ไฟล์${rule.label}มีขนาดเกิน ${rule.maxBytes / MB}MB`);
    }
  }
  return errors;
}