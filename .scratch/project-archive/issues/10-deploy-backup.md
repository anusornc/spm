# 10: Deploy + backup — Docker Compose + cron รายคืน + runbook

**What to build:** ผู้ดูแลระบบ deploy app ด้วย Docker Compose โดยข้อมูล (SQLite + ไฟล์อัปโหลด) คงอยู่บน volume, รัน backup รายคืนของ DB และไฟล์ได้, และมี runbook ครอบคลุม dev/test/deploy/backup

**Blocked by:** 01 — Walking skeleton (ขนานกับใบฟีเจอร์อื่นได้)

**Status:** ready-for-agent

- [ ] Dockerfile + Docker Compose: container เดียว + volume สำหรับ SQLite และ uploads; production build รันได้
- [ ] ข้อมูลคงอยู่ข้ามการ restart container (ทั้ง DB และไฟล์อัปโหลด)
- [ ] Backup script copy DB + uploads ไปตำแหน่งสำรอง รันได้จริงและตั้ง cron รายคืนได้ (มีคำสั่งตัวอย่าง)
- [ ] README runbook: คำสั่ง dev/test/build/deploy/backup + ทางเลือก Node + PM2 กรณีใช้ Docker ไม่ได้
- [ ] ตรวจจริง: compose up แล้ว app ใช้งานได้; รัน backup แล้วได้ไฟล์ครบทั้งสองส่วน