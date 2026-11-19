# 02: Auth — สมัคร/login/logout + session + role guards + seed admin

**What to build:** นักศึกษาสมัครสมาชิกด้วย email/password แล้ว login เข้าเห็น dashboard เปล่าของตัวเองได้, guest เข้าหน้า protected ไม่ได้, และผู้ติดตั้งสร้างบัญชี admin แรกด้วย seed script ได้

**Blocked by:** 01 — Walking skeleton

**Status:** ready-for-agent

- [ ] สมัครสมาชิกด้วย email + password สำเร็จ; password เก็บเป็น bcrypt hash; email ซ้ำถูกปฏิเสธพร้อม error ภาษาไทย
- [ ] Login สร้าง session cookie (HTTP-only) ที่คงอยู่ข้ามหน้า; logout ทำลาย session
- [ ] Role guards (guest/student/admin) ใช้ซ้ำได้ที่ชั้น server action: guest ถูกกันจาก dashboard/อัปโหลด/admin, student ถูกกันจาก admin
- [ ] Seed script สร้าง admin คนแรก (รับ email/password ทาง env หรือ argument) และรันซ้ำได้โดยไม่สร้างซ้ำ
- [ ] Dashboard นักศึกษา (รายการโครงงานตัวเอง — ว่างได้ในใบนี้) เข้าถึงได้เฉพาะ student ที่ login แล้ว
- [ ] เทสต์ที่ seam: สมัคร/login/logout, session คงอยู่, guards ทุกบทบาท, email ซ้ำ, seed admin