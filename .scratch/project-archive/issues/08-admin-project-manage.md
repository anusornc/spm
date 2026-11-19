# 08: Admin จัดการโครงงาน — แก้ทุกใบ (ทันที) + ลบ

**What to build:** Admin แก้ metadata/ไฟล์ของโครงงานใด ๆ ได้โดยมีผลทันทีโดยไม่เปลี่ยนสถานะ (ไม่ต้องตกคิวอนุมัติ) และลบโครงงานพร้อมไฟล์บน disk ได้

**Blocked by:** 07 — เจ้าของแก้โครงงาน (ใช้กลไก edit ร่วมกัน)

**Status:** ready-for-agent

- [x] Admin แก้โครงงานใด ๆ ผ่านกลไก edit เดียวกับเจ้าของ แต่สถานะไม่เปลี่ยน (approved คง approved)
- [x] Admin ลบโครงงานได้ — record ใน DB และไฟล์ทั้งหมดบน disk หายไป
- [x] Student ใช้ action แก้/ลบแบบ admin ไม่ได้ (guard)
- [x] เทสต์ที่ seam: ผลทันทีไม่เปลี่ยนสถานะ, การลบไฟล์ครบ, guard บทบาท

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `1c616ce`; เทสต์ 83/83 ผ่าน (admin-projects ใหม่ 10), typecheck/build/lint เขียว
- ตรวจจริง: production server — guest เปิด /admin/projects และ /admin/projects/1/edit → 307 → /login (proxy matcher /admin/:path* ครอบอยู่แล้ว), หน้าแรกยัง public
- `adminUpdateProject`: แก้ได้ทุกสถานะโดย **ไม่แตะ status/rejectionReason/consentAt** (มีผลทันที — เทสต์ยืนยันผ่าน getProjectDetail ว่าชื่อใหม่โผล่สาธารณะเลย), กฎไฟล์เดียวกับเจ้าของ (ทับเฉพาะ kind ที่แนบ, thesis ต้องเหลือ), transaction + cleanup แบบเดียวกับ 07
- `adminDeleteProject`: ลบ project row → FK cascade ลบ authors/files rows, แล้วลบไฟล์บน disk หลัง commit — เทสต์ยืนยัน uploads ว่างและ rows หายครบ
- UI: หน้า /admin/projects (ทุกสถานะ + แก้ไข/ลบแบบสองขั้น), ปุ่มแก้ไข/ลบในคิวอนุมัติ, ลิงก์ "แก้ไข (admin)" บนหน้า detail สาธารณะเมื่อ viewer เป็น admin; ฟอร์มใช้ EditForm ร่วมกับ 07 (props onSave/warnReapproval/showConsent)
- Prefactor ที่ทำระหว่างทาง: ดึง getString/parseMetadata → `src/lib/projects/form-data.ts` (ใช้ร่วม 3 actions), ดึง loader → `loadEditableProject` ใน project-edit.ts — ลด duplication โดยเทสต์เดิมยังเขียวครบ
- บั๊กเทสต์ที่แก้ (ไม่ใช่บั๊ก app): วงเล็บ await/.ok, คอลัมน์ผิดใน where, helper register ซ้ำแล้ว session ค้าง, ลำดับ seed/login ในเคส list — บันทึกไว้เป็นบทเรียน pattern เดียวกับ ticket 04