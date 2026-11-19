# 04: คิวอนุมัติ admin — approve/reject + เหตุผล + public visibility

**What to build:** Admin เห็นคิวโครงงานรออนุมัติทั้งหมด อนุมัติให้แสดงสาธารณะหรือปฏิเสธพร้อมเหตุผลได้ นักศึกษาเห็นผลและเหตุผลใน dashboard ส่วน guest เห็นเฉพาะโครงงานที่อนุมัติแล้ว

**Blocked by:** 03 — อัปโหลดโครงงาน

**Status:** ready-for-agent

- [ ] หน้าคิว admin แสดงโครงงาน pending ทั้งหมด
- [ ] อนุมัติ → สถานะ approved; ปฏิเสธ → ต้องระบุเหตุผล → สถานะ rejected
- [ ] นักศึกษาเห็นสถานะล่าสุดและเหตุผลปฏิเสธใน dashboard ตัวเอง
- [ ] Query ฝั่ง guest คืนเฉพาะโครงงาน approved (pending/rejected ไม่หลุด)
- [ ] Student เรียก action อนุมัติ/ปฏิเสธไม่ได้ (role guard)
- [ ] เทสต์ที่ seam: transition approve/reject, การแสดงเหตุผล, กฎ visibility, guard บทบาท