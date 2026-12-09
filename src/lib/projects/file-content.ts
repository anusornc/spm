import { fileTypeFromBuffer } from "file-type";
import { FILE_RULES, type FileKind } from "./validation";

export async function validateFileContent(
  file: File,
  kind: FileKind,
): Promise<{ valid: boolean; error?: string }> {
  const rule = FILE_RULES[kind];

  // Read first 4100 bytes (enough for most magic bytes)
  const buffer = Buffer.from(await file.slice(0, 4100).arrayBuffer());

  // Detect actual file type
  const detected = await fileTypeFromBuffer(buffer);

  if (!detected) {
    return {
      valid: false,
      error: `ไม่สามารถระบุชนิดไฟล์ของ ${rule.label} ได้`,
    };
  }

  // Check if detected MIME matches expected
  const matches = rule.mimes.some((mime) => detected.mime === mime);

  if (!matches) {
    return {
      valid: false,
      error: `เนื้อหาไฟล์ ${rule.label} ไม่ตรงกับชนิดที่ระบุ (พบ: ${detected.mime}, คาดหวัง: ${rule.mimes.join(" หรือ ")})`,
    };
  }

  return { valid: true };
}
