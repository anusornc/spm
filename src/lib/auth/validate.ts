export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function credentialError(email: string, password: string): string | null {
  if (!EMAIL_RE.test(email)) return "รูปแบบอีเมลไม่ถูกต้อง";
  if (password.length < 8) return "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร";
  return null;
}