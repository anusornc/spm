# 03: อัปโหลดโครงงาน — metadata + ไฟล์ + consent → รออนุมัติ

**What to build:** นักศึกษาที่ login แล้วอัปโหลดโครงงานที่เสร็จแล้วได้ครบขั้นตอน: กรอก metadata, แนบไฟล์หลายไฟล์, ติ๊กยินยอมเผยแพร่ แล้วเห็นโครงงานสถานะ "รออนุมัติ" ใน dashboard ตัวเอง

**Blocked by:** 02 — Auth

**Status:** ready-for-agent

- [x] ฟอร์มอัปโหลดมีฟิลด์บังคับครบ: ชื่อไทย, ผู้จัดทำ, ปีการศึกษา (พ.ศ.), ภาคเรียน (1/2), สาขา (CS/IT), บทคัดย่อ, keywords — และ optional: ชื่ออังกฤษ, อาจารย์ที่ปรึกษา
- [x] ผู้จัดทำเป็น free-text เพิ่มได้หลายคนเรียงลำดับ; คนอัปโหลดเป็นเจ้าของโครงงาน
- [x] แนบไฟล์: thesis PDF บังคับมี; คู่มือ PDF / source zip / slides pptx / video mp4 เป็น optional
- [x] ตรวจไฟล์ทั้ง extension + MIME: .pdf ≤ 50MB, .zip ≤ 200MB, .pptx/.mp4 ≤ 100MB — ไฟล์ผิดชนิด/เกินขนาดถูกปฏิเสธพร้อม error ภาษาไทยที่บอกขีดจำกัด
- [x] Checkbox ยินยอมให้เผยแพร่บังคับติ๊กก่อนอัปโหลดสำเร็จ และบันทึก timestamp
- [x] ไฟล์ถูกเก็บใต้ uploads volume ด้วยชื่อที่ generate ใหม่; ชื่อเดิม/ขนาด/MIME บันทึกลง DB
- [x] ฟิลด์บังคับไม่ครบ → error ภาษาไทยชี้จุดชัดเจน
- [x] โครงงานใหม่มีสถานะ pending และแสดงใน dashboard เจ้าของพร้อมสถานะ
- [x] เทสต์ที่ seam: happy path ครบขั้นตอน, การตรวจแต่ละกฎ (ชนิด/ขนาด/consent/ฟิลด์บังคับ/thesis บังคับ), ownership

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `d65f4a7`; เทสต์ 28/28 ผ่าน (upload ใหม่ 11), typecheck/build/lint เขียว
- ตรวจจริง: production server — guest เปิด /upload และ /dashboard → 307 → /login (proxy matcher ขยายครอบ /upload), หน้าแรกยัง public 200
- happy path ตรวจครบที่ seam: project pending + ownerId + consentAt, ผู้จัดทำเรียงลำดับ, ไฟล์บน disk ชื่อ UUID (content ตรง), DB เก็บชื่อเดิม/ขนาด/MIME; เคส oversize ใช้ไฟล์ 50MB+1 จริงและยืนยันว่าไม่มีไฟล์ค้างบน disk เมื่อถูกปฏิเสธ
- การบันทึกไฟล์ + DB อยู่ใน transaction เดียว — ถ้า insert ล้มเหลว ไฟล์ที่เขียนไปแล้วถูกลบ (removeStoredFiles)
- หมายเหตุใบถัดไป: dashboard แสดงสถานะ + เหตุผลปฏิเสธแล้ว (อ่านอย่างเดียว); ปุ่มแก้/เปลี่ยนไฟล์เป็นของ ticket 07; หน้าคิวอนุมัติเป็นของ ticket 04