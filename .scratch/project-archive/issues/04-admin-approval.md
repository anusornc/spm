# 04: คิวอนุมัติ admin — approve/reject + เหตุผล + public visibility

**What to build:** Admin เห็นคิวโครงงานรออนุมัติทั้งหมด อนุมัติให้แสดงสาธารณะหรือปฏิเสธพร้อมเหตุผลได้ นักศึกษาเห็นผลและเหตุผลใน dashboard ส่วน guest เห็นเฉพาะโครงงานที่อนุมัติแล้ว

**Blocked by:** 03 — อัปโหลดโครงงาน

**Status:** ready-for-agent

- [x] หน้าคิว admin แสดงโครงงาน pending ทั้งหมด
- [x] อนุมัติ → สถานะ approved; ปฏิเสธ → ต้องระบุเหตุผล → สถานะ rejected
- [x] นักศึกษาเห็นสถานะล่าสุดและเหตุผลปฏิเสธใน dashboard ตัวเอง
- [x] Query ฝั่ง guest คืนเฉพาะโครงงาน approved (pending/rejected ไม่หลุด)
- [x] Student เรียก action อนุมัติ/ปฏิเสธไม่ได้ (role guard)
- [x] เทสต์ที่ seam: transition approve/reject, การแสดงเหตุผล, กฎ visibility, guard บทบาท

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `0cb7b36`; เทสต์ 39/39 ผ่าน (admin ใหม่ 9), typecheck/build/lint เขียว
- ตรวจจริง: production server — guest เปิด /admin → 307 → /login (proxy matcher ขยายครอบ /admin), หน้าแรกยัง public 200
- คิวเรียงเก่า→ใหม่ (FIFO) พร้อมข้อมูลครบสำหรับตัดสินใจ: ผู้ส่ง, ผู้จัดทำ, บทคัดย่อ, keywords, รายการไฟล์+ขนาด; ปฏิเสธต้องใส่เหตุผล (trim แล้วว่างไม่ได้); อนุมัติล้างเหตุผลปฏิเสธเดิม
- Visibility: listApprovedProjects (guest) เห็นเฉพาะ approved — เทสต์ยืนยันทั้ง approve แล้วโผล่ และ reject แล้วไม่โผล่; นักศึกษาเห็นสถานะ+เหตุผลผ่าน listMyProjects/dashboard (จาก ticket 03)
- บทบาท: query คิว throw AuthError สำหรับ guest/student; mutation คืน error ภาษาไทย ("กรุณาเข้าสู่ระบบ" / "เฉพาะผู้ดูแลระบบเท่านั้น") โดยสถานะไม่เปลี่ยน; หน้า /admin กันสองชั้น (proxy + page guard redirect นักศึกษาไปหน้าแรก)
- พบบั๊กเทสต์ระหว่างทาง (ไม่ใช่บั๊ก app): helper register() ล็อกอินนักศึกษาค้างไว้ ทำให้เคส "guest" รันในฐานะ student — แก้โดย logout() ก่อน assert
- หมายเหตุใบถัดไป: 05 (browse/download) และ 07 (owner edit) unblocked แล้ว; ปุ่มแก้/ลบในคิวเป็นของ 08