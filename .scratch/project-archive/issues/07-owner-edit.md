# 07: เจ้าของแก้โครงงาน — edit + re-approval state machine

**What to build:** เจ้าของโครงงานแก้ metadata/ไฟล์ของโครงงานตัวเองได้: ใบ pending/rejected แก้แล้วพร้อมตรวจต่อ, ใบ approved แก้แล้วกลับสถานะรออนุมัติ (มีคำเตือนก่อน) และใบ rejected แก้แล้วส่งใหม่ได้

**Blocked by:** 04 — คิวอนุมัติ admin

**Status:** ready-for-agent

- [x] เจ้าของแก้ metadata/ไฟล์ของโครงงานตัวเองสถานะ pending หรือ rejected ได้
- [x] แก้โครงงาน approved → สถานะกลับ pending อัตโนมัติ; UI เตือนก่อนบันทึกว่าการแก้จะทำให้ต้องอนุมัติใหม่
- [x] rejected → เจ้าของแก้ → กลับ pending (ส่งใหม่เข้าคิว)
- [x] เปลี่ยนไฟล์ = ไฟล์ใหม่ทับไฟล์เดิม (ไม่มี version history); ไฟล์เก่าถูกลบจาก disk
- [x] แก้โครงงานของคนอื่นไม่ได้ (guard)
- [x] เทสต์ที่ seam: ทุก transition รวม re-approval, guard ownership, การทับไฟล์

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `72f1cfc`; เทสต์ 56/56 ผ่าน (ใหม่ 17 ใน src/test/edit.test.ts, เดิม 39 ยังผ่านครบ), typecheck/build/lint เขียว
- Action ใหม่ `src/lib/actions/project-edit.ts`: `getProjectForEdit` (เจ้าของเท่านั้น — guest throw AuthError, คนอื่น throw "คุณไม่มีสิทธิ์แก้ไขโครงงานนี้", ไม่พบ → "ไม่พบโครงงาน") และ `updateProject` คืน `{ok:true}|{ok:false,errors[]}` แบบ createProject; reuse validation.ts/storage.ts โดยไม่แก้โมดูลเดิม
- State machine: แก้แล้ว status → pending เสมอ (pending คงเดิม, approved → รออนุมัติใหม่, rejected → ส่งใหม่) ล้าง rejectionReason, ตั้ง updatedAt/consentAt ใหม่; DB เปลี่ยนใน transaction เดียว — ล้มเหลวลบไฟล์ใหม่ที่เขียนไปและคืน error ภาษาไทย
- กฎไฟล์: kind ที่แนบมาทับของเดิม (ลบไฟล์เก่าจาก disk หลัง commit สำเร็จ), kind ที่ไม่แนบคงไฟล์เดิม; ตรวจ validation บน "ไฟล์เสมือนรวมของเดิม" (สร้าง File จาก originalName/mime ที่บันทึกไว้) จึงใช้ validateFiles เดิมตรวจทั้ง extension/MIME และบังคับมี thesis บนผลลัพธ์สุดท้ายได้โดยไม่ต้องแก้ validation.ts
- UI: หน้า /dashboard/edit/[id] (instant=false + connection() + getCurrentUser redirect แบบ dashboard), ฟอร์ม prefilled ทุกฟิลด์รวม authors/ไฟล์ปัจจุบันราย kind/consent ติ๊กให้; ใบ approved มีแถบเตือนสีเหลือง + ขั้นตอนยืนยันสองจังหวะก่อนบันทึก (ปุ่มเปลี่ยนเป็น "ยืนยันการแก้ไข (กลับสถานะรออนุมัติ)"); ใบ rejected แสดงเหตุผลปฏิเสธ; สำเร็จ → push /dashboard + refresh; dashboard มีลิงก์ "แก้ไข" ทุกรายการ
- ตรวจจริงบน production server (next start, temp DB/uploads): guest เปิด /dashboard/edit/1 → 307 → /login (proxy matcher "/dashboard/:path*" ครอบอยู่แล้ว ไม่ต้องแก้ proxy), เจ้าของเห็น prefill ครบ (ชื่อ/ปี/สาขา/ผู้จัดทำ/ไฟล์ปัจจุบัน/consent checked), ใบ approved แสดงคำเตือน, คนอื่นเห็น error สิทธิ์, id มั่ว → "ไม่พบโครงงาน", dashboard มีลิงก์แก้ไขครบ — เก็บ server และข้อมูล temp แล้ว
- บทเรียน: worktree ใหม่ไม่มี next-env.d.ts (gitignored, next build สร้างให้) — typecheck ก่อน build จะฟ้อง LayoutProps ใน layout.tsx ทั้งที่ไม่ได้แก้ไฟล์นั้น; รัน build ก่อนแล้ว typecheck เขียวตามปกติ
- หมายเหตุ: การแก้ล้าง rejectionReason เมื่อกลับ pending (สอดคล้องกับ approve ที่ล้างเหตุผล) — dashboard แสดงเหตุผลเฉพาะสถานะ rejected อยู่แล้ว; ใบถัดไป 08 (admin แก้/ลบ) ใช้ state machine คนละแบบ: admin แก้แล้วสถานะไม่เปลี่ยน