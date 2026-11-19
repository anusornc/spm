import { AuthError } from "./guards";

export function authErrorMessage(error: unknown): string {
  return error instanceof AuthError ? error.message : "เกิดข้อผิดพลาด กรุณาลองอีกครั้ง";
}