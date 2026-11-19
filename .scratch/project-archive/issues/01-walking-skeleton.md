# 01: Walking skeleton — scaffold + DB + test harness + หน้าแรกไทย

**What to build:** ทีม dev รัน app แล้วเห็นหน้าแรกภาษาไทย "SPM — คลังโครงงาน CS/IT" ที่ดึงข้อมูลจากฐานข้อมูลจริง (แสดง empty state เมื่อไม่มีโครงงาน) และระบบเทสต์พร้อมใช้ที่ seam server-action — เป็น tracer bullet ที่ตัดครบทุกชั้น: schema → query → UI → test

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Next.js (App Router, TypeScript) + Tailwind CSS + better-sqlite3 + Drizzle ORM ติดตั้งครบ; คำสั่ง dev/build/typecheck/test ใช้งานได้
- [x] Schema พื้นฐานครบตาม spec: users, projects, project_authors, files (รวมฟิลด์สถานะ pending/approved/rejected, ปี พ.ศ., ภาคเรียน 1/2, สาขา CS/IT, ยอดดาวน์โหลด)
- [x] Vitest harness: แต่ละเทสต์ใช้ SQLite จริงไฟล์ temp + โฟลเดอร์ uploads temp, เรียก server actions/route handlers ตรง ๆ — ไม่ mock DB/filesystem
- [x] ยืนยันว่า FTS5 trigram tokenizer ใช้ได้กับ SQLite ที่ better-sqlite3 bundle (≥ 3.34)
- [x] หน้าแรกภาษาไทยแสดงชื่อระบบ และ query โครงงาน approved จาก DB (empty state เมื่อไม่มีข้อมูล)
- [x] มี integration test ที่ seam อย่างน้อย 1 ตัวผ่าน (query หน้าแรกคืนรายการว่างบน DB เปล่า)

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `6f61628` (Next.js 16.4.6, React 19.3, Tailwind 4, better-sqlite3 13.2 / SQLite 3.54.1, Drizzle 0.45, Vitest 5.1)
- ตรวจแล้ว: typecheck / tests (3 ตัว) / lint / production build เขียวทั้งหมด; dev และ production server render หน้าแรกไทย + empty state; seed โครงงาน approved แล้วหน้าแรกแสดงทันที (request-time จริง), ลบข้อมูลแล้วกลับ empty state
- พบบั๊กและแก้ระหว่างทาง: `cacheComponents` prerender ผล query ฝังแบบ static — แก้ด้วย `await connection()` ใน Suspense child (route กลายเป็น Partial Prerender ◐) — ใบถัด ๆ ที่อ่าน DB ตอน request ต้องใช้ pattern นี้
- หมายเหตุ: AGENTS.md ถูก scaffold ทับโดยไม่ตั้งใจ แล้วกู้คืนให้บล็อก Agent skills อยู่ร่วมกับบล็อก nextjs-agent-rules (managed ระหว่าง marker — build/dev ไม่แตะเนื้อหานอก marker)
- npm 11 allowScripts: approve install scripts ของ better-sqlite3 + esbuild แล้ว