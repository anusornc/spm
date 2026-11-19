# 02: Auth — สมัคร/login/logout + session + role guards + seed admin

**What to build:** นักศึกษาสมัครสมาชิกด้วย email/password แล้ว login เข้าเห็น dashboard เปล่าของตัวเองได้, guest เข้าหน้า protected ไม่ได้, และผู้ติดตั้งสร้างบัญชี admin แรกด้วย seed script ได้

**Blocked by:** 01 — Walking skeleton

**Status:** ready-for-agent

- [x] สมัครสมาชิกด้วย email + password สำเร็จ; password เก็บเป็น bcrypt hash; email ซ้ำถูกปฏิเสธพร้อม error ภาษาไทย
- [x] Login สร้าง session cookie (HTTP-only) ที่คงอยู่ข้ามหน้า; logout ทำลาย session
- [x] Role guards (guest/student/admin) ใช้ซ้ำได้ที่ชั้น server action: guest ถูกกันจาก dashboard/อัปโหลด/admin, student ถูกกันจาก admin
- [x] Seed script สร้าง admin คนแรก (รับ email/password ทาง env หรือ argument) และรันซ้ำได้โดยไม่สร้างซ้ำ
- [x] Dashboard นักศึกษา (รายการโครงงานตัวเอง — ว่างได้ในใบนี้) เข้าถึงได้เฉพาะ student ที่ login แล้ว
- [x] เทสต์ที่ seam: สมัคร/login/logout, session คงอยู่, guards ทุกบทบาท, email ซ้ำ, seed admin

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `a246b45`; เทสต์ 17/17 ผ่าน (auth ใหม่ 14), typecheck/build/lint เขียว
- ตรวจจริง: รัน `seed:admin` ซ้ำสองครั้ง → created → exists (แถว admin เดียว); production server: guest เปิด /dashboard → **307 → /login**, cookie ปลอม → ยังถูกกันที่ชั้น page (ไม่มีเนื้อหา dashboard รั่ว), /login /register / → 200
- bcryptjs 3 (hash $2b$, compare ตรวจแล้ว), session = HMAC-signed cookie (HTTP-only, sameSite lax, 7 วัน) ผ่าน `SESSION_SECRET`; guards ตรวจสถานะบัญชีจาก DB ทุกครั้ง → suspension มีผลทันทีแม้ cookie ยังอายุ
- บทเรียน Next 16: (1) `cacheComponents` — หน้า auth ที่ต้อง redirect ก่อน render ใช้ `export const instant = false` + `await connection()`; request-time redirect ใน page เป็น 200 + streamed redirect เสมอ — ถ้าอยากได้ 307 จริงต้องตรวจที่ `src/proxy.ts` (middleware เดิมถูก rename เป็น proxy) (2) ESLint สแกนเข้า worktree ของ agent ใต้ .qwen/ — เพิ่ม `.qwen/**` ใน globalIgnores แล้ว
- การทดสอบที่ seam ใช้ `SESSION_ADAPTER=test` → cookie jar ใน memory (pattern เดียวกับ temp DB) — ไม่ mock next/headers; production ใช้ cookies() จริง
- หมายเหตุสำหรับใบถัดไป: ขยาย matcher ใน proxy.ts เมื่อมีหน้า admin (ticket 04); ตั้ง SESSION_SECRET จริงตอน deploy (ticket 10 รับ passthrough แล้ว)