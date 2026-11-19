# 05: Public browse — หน้าแรก + หน้าโครงงาน + ดาวน์โหลด + counter

**What to build:** Guest เข้าหน้าแรกเห็นโครงงานล่าสุดและยอดนิยม เปิดหน้าโครงงานอ่าน metadata/บทคัดย่อ ดูรายการไฟล์ เปิด PDF ใน browser และดาวน์โหลดไฟล์ทุกชนิดได้โดยไม่ต้อง login โดยยอดดาวน์โหลดของโครงงานเพิ่มขึ้นจริง

**Blocked by:** 04 — คิวอนุมัติ admin

**Status:** ready-for-agent

- [x] หน้าแรกแสดงโครงงาน approved ล่าสุด + ยอดนิยม (เรียงตามยอดดาวน์โหลด)
- [x] หน้าโครงงานแสดง metadata ครบ (ชื่อไทย/อังกฤษ, ผู้จัดทำ, ที่ปรึกษา, ปี/ภาค, สาขา, keywords) + บทคัดย่อ + รายการไฟล์พร้อมชนิดและขนาด
- [x] Thesis PDF เปิดใน browser ได้ (inline); ไฟล์อื่นดาวน์โหลดด้วยชื่อไฟล์เดิม
- [x] Download route เสิร์ฟเฉพาะไฟล์ของโครงงาน approved — ไฟล์ของ pending/rejected ถูกบล็อก
- [x] ทุกดาวน์โหลดเพิ่ม counter รายโครงงาน; การเรียงยอดนิยมตามยอดนี้
- [x] เทสต์ที่ seam: กฎการเข้าถึงของ guest, การนับ counter, การเสิร์ฟไฟล์, การบล็อกดาวน์โหลดโครงงานไม่ approved

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `7c15c07`; เทสต์ 46/46 ผ่าน (public ใหม่ 7), typecheck/build/lint เขียว
- ตรวจจริงบน production server (seed ผ่าน app actions): หน้าแรกมีลิงก์ /projects/1, หน้า detail แสดงชื่อ+บทคัดย่อ+ปุ่มเปิดอ่าน/ดาวน์โหลด, thesis → `inline; filename*=UTF-8''thesis.pdf` + bytes ตรง, zip → `attachment` + ชื่อเดิม, ไฟล์ของโครงงาน pending → 404, counter เพิ่มเป็น 2 หลังดาวน์โหลด 2 ครั้ง และ listPopularProjects เรียงตามยอด
- Nuance Next 16: หน้า /projects/[id] เป็น PPR (dynamic params) — notFound() ตอน request ให้ **200 + streamed not-found + meta noindex** (พฤติกรรมตามเอกสาร loading.md) ตรวจแล้วไม่มีเนื้อหา pending รั่ว; ถ้าต้องการ HTTP 404 จริงต้องตรวจก่อน streaming (เช่นใน proxy) — เกินจำเป็นสำหรับ v1, download route เป็น 404 จริงอยู่แล้ว
- Download route stream ไฟล์ผ่าน Readable.toWeb(createReadStream) — ไม่โหลดทั้งไฟล์เข้า memory; นับ counter ทุกครั้งที่เสิร์ฟ (รวมเปิด PDF inline)
- หมายเหตุใบถัดไป: 06 (search) และ 09 (users+stats) unblocked แล้ว; หน้า detail พร้อมให้ 06 เพิ่มช่องค้น/ลิงก์กลับ