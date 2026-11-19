# 07: เจ้าของแก้โครงงาน — edit + re-approval state machine

**What to build:** เจ้าของโครงงานแก้ metadata/ไฟล์ของโครงงานตัวเองได้: ใบ pending/rejected แก้แล้วพร้อมตรวจต่อ, ใบ approved แก้แล้วกลับสถานะรออนุมัติ (มีคำเตือนก่อน) และใบ rejected แก้แล้วส่งใหม่ได้

**Blocked by:** 04 — คิวอนุมัติ admin

**Status:** ready-for-agent

- [ ] เจ้าของแก้ metadata/ไฟล์ของโครงงานตัวเองสถานะ pending หรือ rejected ได้
- [ ] แก้โครงงาน approved → สถานะกลับ pending อัตโนมัติ; UI เตือนก่อนบันทึกว่าการแก้จะทำให้ต้องอนุมัติใหม่
- [ ] rejected → เจ้าของแก้ → กลับ pending (ส่งใหม่เข้าคิว)
- [ ] เปลี่ยนไฟล์ = ไฟล์ใหม่ทับไฟล์เดิม (ไม่มี version history); ไฟล์เก่าถูกลบจาก disk
- [ ] แก้โครงงานของคนอื่นไม่ได้ (guard)
- [ ] เทสต์ที่ seam: ทุก transition รวม re-approval, guard ownership, การทับไฟล์