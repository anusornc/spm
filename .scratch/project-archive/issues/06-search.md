# 06: Search — FTS5 trigram ไทย/อังกฤษ + filters

**What to build:** ผู้ใช้ค้นโครงงานด้วยคำบางส่วนภาษาไทย/อังกฤษจากชื่อโครงงาน บทคัดย่อ keywords และชื่อผู้จัดทำ แล้วกรองตามปีการศึกษา/สาขา/อาจารย์ที่ปรึกษาพร้อมคำค้นได้ — ค้นไทยได้จริงโดยไม่ต้องเว้นวรรค

**Blocked by:** 05 — Public browse

**Status:** ready-for-agent

- [x] FTS5 virtual table ใช้ trigram tokenizer ครอบคลุมชื่อไทย/อังกฤษ, บทคัดย่อ, keywords, ชื่อผู้จัดทำ — sync ทุกครั้งที่เขียนโครงงาน (รวมข้อมูลที่มีอยู่แล้ว)
- [x] ค้น substring ไทยได้: "ระบบจัด" เจอ "ระบบจัดการคลังสินค้า"; อังกฤษไม่สนตัวพิมพ์
- [x] Filter ปีการศึกษา / สาขา / อาจารย์ที่ปรึกษา ใช้ร่วมกับคำค้นได้
- [x] ผลค้นของ guest มีเฉพาะโครงงาน approved
- [x] หน้าแรกมีช่องค้นหา + filter + แสดงผลค้น
- [x] เทสต์ที่ seam: substring ไทย, อังกฤษ, filter แต่ละตัว, ใช้ร่วมกัน, กฎ visibility

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `52f6a1a`; เทสต์ 55/55 ผ่าน (search ใหม่ 9), typecheck/build/lint เขียว
- สถาปัตยกรรม: migration `0001_projects-fts.sql` สร้าง FTS5 trigram (title_th/title_en/abstract/keywords/authors + project_id UNINDEXED) + backfill + **triggers 6 ตัว** บน projects และ project_authors — sync อัตโนมัติทุก write path (upload/edit/admin/delete) โดยไม่ต้องแก้ action ไฟล์ใด (ปลอดภัยกับงานขนาน ticket 07); visibility กรองตอน query ด้วย JOIN projects WHERE status='approved'
- Query: q ≥ 3 ตัวอักษร → FTS MATCH (escape `"` เป็น `""`, เรียงตาม rank); q 1–2 ตัว → LIKE fallback (trigram ต้องการ ≥3); filter ปี/สาขา = exact, ที่ปรึกษา = LIKE บางส่วน; LIMIT 50
- ตรวจจริง: production DB มี projects_fts + triggers 6, MATCH "ระบบจัด" เจอ project 1; หน้าแรก render ช่องค้นหา + filter ปี/สาขา/ที่ปรึกษา ครบ + ลิงก์ผลล่าสุด
- เทสต์ sync พิสูจน์: แก้ชื่อผ่าน DB update → ค้นชื่อใหม่เจอ/ชื่อเก่าไม่เจอ, เพิ่มผู้จัดทำ → ค้นชื่อเจอ, ลบโครงงาน → หายจาก index
- หมายเหตุ: rank ของ trigram เรียงตามความเกี่ยวข้องแบบ substring; ถ้าต้องการ weighting (ชื่อ > บทคัดย่อ) ค่อยปรับใน v2