# 01: Walking skeleton — scaffold + DB + test harness + หน้าแรกไทย

**What to build:** ทีม dev รัน app แล้วเห็นหน้าแรกภาษาไทย "SPM — คลังโครงงาน CS/IT" ที่ดึงข้อมูลจากฐานข้อมูลจริง (แสดง empty state เมื่อไม่มีโครงงาน) และระบบเทสต์พร้อมใช้ที่ seam server-action — เป็น tracer bullet ที่ตัดครบทุกชั้น: schema → query → UI → test

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Next.js (App Router, TypeScript) + Tailwind CSS + better-sqlite3 + Drizzle ORM ติดตั้งครบ; คำสั่ง dev/build/typecheck/test ใช้งานได้
- [ ] Schema พื้นฐานครบตาม spec: users, projects, project_authors, files (รวมฟิลด์สถานะ pending/approved/rejected, ปี พ.ศ., ภาคเรียน 1/2, สาขา CS/IT, ยอดดาวน์โหลด)
- [ ] Vitest harness: แต่ละเทสต์ใช้ SQLite จริงไฟล์ temp + โฟลเดอร์ uploads temp, เรียก server actions/route handlers ตรง ๆ — ไม่ mock DB/filesystem
- [ ] ยืนยันว่า FTS5 trigram tokenizer ใช้ได้กับ SQLite ที่ better-sqlite3 bundle (≥ 3.34)
- [ ] หน้าแรกภาษาไทยแสดงชื่อระบบ และ query โครงงาน approved จาก DB (empty state เมื่อไม่มีข้อมูล)
- [ ] มี integration test ที่ seam อย่างน้อย 1 ตัวผ่าน (query หน้าแรกคืนรายการว่างบน DB เปล่า)