# 10: Deploy + backup — Docker Compose + cron รายคืน + runbook

**What to build:** ผู้ดูแลระบบ deploy app ด้วย Docker Compose โดยข้อมูล (SQLite + ไฟล์อัปโหลด) คงอยู่บน volume, รัน backup รายคืนของ DB และไฟล์ได้, และมี runbook ครอบคลุม dev/test/deploy/backup

**Blocked by:** 01 — Walking skeleton (ขนานกับใบฟีเจอร์อื่นได้)

**Status:** ready-for-agent

- [x] Dockerfile + Docker Compose: container เดียว + volume สำหรับ SQLite และ uploads; production build รันได้
- [x] ข้อมูลคงอยู่ข้ามการ restart container (ทั้ง DB และไฟล์อัปโหลด)
- [x] Backup script copy DB + uploads ไปตำแหน่งสำรอง รันได้จริงและตั้ง cron รายคืนได้ (มีคำสั่งตัวอย่าง)
- [x] README runbook: คำสั่ง dev/test/build/deploy/backup + ทางเลือก Node + PM2 กรณีใช้ Docker ไม่ได้
- [x] ตรวจจริง: compose up แล้ว app ใช้งานได้; รัน backup แล้วได้ไฟล์ครบทั้งสองส่วน

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `2c48b23` (feat: Docker deploy + nightly backup + runbook) บน branch `worktree-agent-ccf85b0`
- สิ่งที่ส่งมอบ: `Dockerfile` (multi-stage node:26-bookworm-slim — deps/build/runner, production node_modules พร้อม better-sqlite3 native binding, รัน `next start` เป็น user `node`), `.dockerignore`, `compose.yaml` (service เดียว, ports 3000:3000, named volumes `spm-data`→/app/data และ `spm-uploads`→/app/uploads, SESSION_SECRET แบบ dev default), `scripts/backup.mjs` + script `npm run backup`, เทสต์ `src/test/backup.test.ts` (2 ตัว), README runbook ภาษาไทย, `/backups/` ใน .gitignore
- ตรวจใน worktree: `npm ci && npm run build && npm test` ผ่าน — เทสต์ 5 ตัวเขียว (ของเดิม 3 + backup ใหม่ 2), `npm run typecheck` และ `npm run lint` ผ่าน; build เป็น Partial Prerender ◐ ตาม pattern ของ ticket 01
- Docker daemon เดิมไม่รัน — `open -a Docker` แล้ว daemon พร้อมใน ~5 วินาที จึงตรวจ runtime ได้ครบ:
  - `docker compose config` valid; `docker compose up -d --build` build image สำเร็จ (better-sqlite3 build ใน image ผ่าน node-gyp/python3/make/g++)
  - `curl http://localhost:3000` → HTTP 200 และพบ "SPM — คลังโครงงาน CS/IT" ใน HTML; log แสดง `✓ Ready` ของ Next.js 16.4.6
  - ความคงทนข้าม restart: เขียน marker ลง DB (ตาราง `_persist_check`) และไฟล์ `uploads/persist-check.txt` ผ่าน `docker compose exec` → `docker compose restart` → ทั้ง row และไฟล์ยังอยู่ครบ และหน้าแรกยัง HTTP 200
  - Backup กับข้อมูล container จริงขณะ app รัน (WAL): `docker compose exec -T -e BACKUP_DIR=/app/data/backups app node scripts/backup.mjs` → ได้ `spm.db` (integrity_check: ok) + `uploads/` ครบ; `docker cp` ออกมาเปิดบน host พบตาราง app ครบ (users, projects, project_authors, files, __drizzle_migrations) + marker row และไฟล์ uploads ตรงต้นฉบับ
- การออกแบบ backup: ใช้ online backup API ของ better-sqlite3 (ปลอดภัยแม้ app กำลังเขียน WAL) แล้วแปลง snapshot เป็น `journal_mode = DELETE` เพื่อให้เป็นไฟล์เดียวไม่มี -wal/-shm ติดไป — เทสต์ครอบคลุมทั้งกรณี DB มีชีวิตและกรณี uploads หาย
- Cron: มีคำสั่งตัวอย่างรายคืน 02:00 ทั้งแบบ Node ตรงและแบบ Docker (`docker compose exec`) ใน README และหัว script — ยังไม่ได้ติดตั้ง cron จริงบนเครื่องนี้ (เป็นเพียงตัวอย่างตาม AC)
- SESSION_SECRET ใน compose เป็นค่า dev-only ตามที่ ticket 02 จะใช้เซ็น session cookie — production ต้องตั้ง secret จริง (คำสั่งอยู่ใน README)
- Cleanup แล้ว: `docker compose down -v` (ลบ container/volume/network ทดสอบ), `docker rmi` image, และ quit Docker Desktop กลับสู่สถานะก่อนเริ่ม; AGENTS.md ไม่ถูกแก้