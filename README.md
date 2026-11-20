# SPM — คลังโครงงาน CS/IT

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org)
[![SQLite](https://img.shields.io/badge/SQLite-FTS5_trigram-003B57?logo=sqlite&logoColor=fff)](https://www.sqlite.org/fts5.html)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/tests-96_passing-22c55e?logo=vitest&logoColor=fff)](#พัฒนา-development)
[![Last commit](https://img.shields.io/github/last-commit/anusornc/spm)](https://github.com/anusornc/spm/commits/main)
[![Stars](https://img.shields.io/github/stars/anusornc/spm)](https://github.com/anusornc/spm/stargazers)

> คลังโครงงานที่เสร็จแล้วของนักศึกษา CS/IT — ค้นหาภาษาไทยได้จริง ดาวน์โหลดฟรี ไม่ต้อง login

เว็บแอปสาธารณะสำหรับเก็บและค้นหาโครงงานที่นักศึกษา CS/IT ทำเสร็จแล้ว (เล่ม Thesis, คู่มือ, source code) — อัปโหลดได้หลังสมัครสมาชิก เผยแพร่ได้เมื่อ admin อนุมัติ และทุกคนค้นหา/ดาวน์โหลดได้โดยไม่ต้อง login

## ✨ Highlights

- 🔍 **ค้นหาไทยแบบ substring** — SQLite FTS5 trigram ("ระบบจัด" เจอ "ระบบจัดการคลังสินค้า") ไม่ต้องมีพจนานุกรมตัดคำ + filter ปี/สาขา/ที่ปรึกษา
- 📥 **ดาวน์โหลดสาธารณะ** — PDF เปิดใน browser ได้, นับยอดดาวน์โหลดรายโครงงาน, หน้าแรกแสดงล่าสุด + ยอดนิยม
- 🛡️ **Flow อนุมัติ** — นักศึกษาอัปโหลด → admin ตรวจ → เผยแพร่; แก้ไขหลังอนุมัติกลับสถานะรออนุมัติอัตโนมัติ
- 🌗 **UI ทันสมัย** — Anuphan font, aurora hero, glassmorphism, oklch tokens + `light-dark()` dark mode อัตโนมัติ, native `<dialog>`, ฟอร์ม `:user-invalid`
- 🧪 **96 integration tests** — SQLite จริง + FTS5 จริง ไม่ mock; pre-commit hook รัน typecheck/test/lint/text-check ทุก commit
- 🐳 **Deploy คำสั่งเดียว** — Docker Compose + volume, backup รายคืนด้วย online backup API + integrity check

## 🚀 Quickstart

```bash
npm ci && npm run dev        # เปิด http://localhost:3000
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='รหัสผ่านยาวๆ' npm run seed:admin
```

Stack: Next.js 16 (App Router, TypeScript) + Tailwind CSS 4, SQLite ผ่าน better-sqlite3 + Drizzle ORM, ไฟล์อัปโหลดเก็บบน local disk

## สิ่งที่ต้องมีก่อน (Prerequisites)

- **Node.js 26+** และ npm (ใช้พัฒนาและรันแบบไม่ใช้ Docker)
- **Docker + Docker Compose** (วิธี deploy ที่แนะนำ — ใช้ container เดียว + volume; ต้องเปิด Docker Desktop ให้ daemon รันก่อน `compose up`)
- native module `better-sqlite3` ถูก build อัตโนมัติตอน `npm ci` (อนุญาต install scripts ไว้ใน `package.json` หัวข้อ `allowScripts` แล้ว ถ้า build ไม่ผ่านต้องติดตั้ง python3/make/g++ เพิ่ม)

## พัฒนา (Development)

```bash
npm ci          # ติดตั้ง dependencies
npm run dev     # dev server ที่ http://localhost:3000
```

- ฐานข้อมูล SQLite สร้างอัตโนมัติที่ `data/spm.db` (หรือ path ใน env `DATABASE_PATH`) และรัน Drizzle migrations ใน `drizzle/` ให้อัตโนมัติเมื่อเปิด connection ครั้งแรก
- ไฟล์อัปโหลดเก็บที่ `uploads/` (หรือ env `UPLOADS_DIR`)
- ทั้ง `data/` และ `uploads/` ถูก ignore ใน git

คำสั่งตรวจคุณภาพโค้ด:

```bash
npm test          # Vitest integration tests (SQLite จริง + uploads temp)
npm run typecheck # tsc --noEmit
npm run lint      # eslint
npm run build     # production build
npm run check:text # สแกนอักษรภาษาอื่น (CJK/เวียดนาม) ปนในข้อความไทย/อังกฤษ
npm run hooks:install # เปิด pre-commit hook: typecheck+test+lint+check:text รันอัตโนมัติทุก commit (~10s)
```

แก้ schema ที่ `src/lib/db/schema.ts` แล้วสร้าง migration ใหม่:

```bash
npm run db:generate   # drizzle-kit generate → ไฟล์ SQL ใหม่ใน drizzle/
```

สร้างบัญชี admin แรก (idempotent — รันซ้ำไม่สร้างซ้ำ):

```bash
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='รหัสผ่านยาวๆ' npm run seed:admin
```

## Deploy ด้วย Docker Compose (แนะนำ)

```bash
docker compose up -d --build    # build image + รันที่ port 3000
docker compose logs -f app      # ดู log
docker compose restart          # restart (ข้อมูลไม่หาย)
docker compose down             # หยุดและลบ container (volume ยังอยู่)
docker compose down -v          # หยุดและลบ volume ด้วย — ข้อมูลหายทั้งหมด!
```

- เปิดใช้งานที่ `http://localhost:3000`
- **ข้อมูลอยู่บน named volumes** ไม่หายเมื่อ container ถูกลบ/restart:
  - `spm-data` → `/app/data` (SQLite: `/app/data/spm.db`)
  - `spm-uploads` → `/app/uploads` (ไฟล์อัปโหลดทั้งหมด)
  - ดู path จริงบน host ได้ด้วย `docker volume inspect <ชื่อ project>_spm-data`
- `SESSION_SECRET` ใช้เซ็น session cookie (ticket 02) — ค่า default ใน `compose.yaml` เป็นค่าสำหรับ dev เท่านั้น **production ต้องตั้ง secret จริง**:

```bash
SESSION_SECRET=$(openssl rand -hex 32) docker compose up -d
```

- `DATABASE_PATH` / `UPLOADS_DIR` ไม่ต้องตั้ง — app ใช้ค่า default ซึ่งตรงกับ volume mounts พอดี
- image เป็น multi-stage build (node:26-bookworm-slim) มี production node_modules พร้อม native binding ของ better-sqlite3, `.next`, `drizzle/`, `public/` และ `scripts/backup.mjs` — รัน `next start` เป็น user `node` (ไม่ใช่ root)

## Backup รายคืน

script `scripts/backup.mjs` สำรองข้อมูลสองส่วนไปยังโฟลเดอร์ timestamp ใต้ `BACKUP_DIR` (default `./backups`):

1. **SQLite** — ใช้ online backup API ของ better-sqlite3 ซึ่งปลอดภัยแม้ app กำลังรันและเขียนข้อมูลอยู่ (WAL) — *ห้าม copy ไฟล์ DB ตรง ๆ ขณะ app รัน* เพราะอาจได้ snapshot ไม่ครบถ้วน พร้อมตรวจ `integrity_check` ของไฟล์สำรองทุกครั้ง
2. **uploads** — copy ทั้งโฟลเดอร์แบบ recursive

```bash
npm run backup
# หรือระบุตำแหน่งสำรอง:
BACKUP_DIR=/mnt/backup/spm npm run backup
```

ผลลัพธ์เช่น:

```text
backups/2026-11-19T02-00-00-000Z/
├── spm.db      # snapshot ที่อ่านได้และผ่าน integrity_check
└── uploads/    # สำเนาไฟล์อัปโหลดทั้งหมด
```

ตั้ง cron รันรายคืน (ตี 2) ด้วย `crontab -e`:

```cron
0 2 * * * cd /opt/spm && /usr/bin/node scripts/backup.mjs >> /var/log/spm-backup.log 2>&1
```

กรณี deploy ด้วย Docker ให้รัน backup จาก host ผ่าน container (ข้อมูลอยู่ใน volume):

```cron
0 2 * * * cd /opt/spm && /usr/bin/docker compose exec -T -e BACKUP_DIR=/app/data/backups app node scripts/backup.mjs >> /var/log/spm-backup.log 2>&1
```

(สำรองไว้ใต้ volume `spm-data` เพื่อให้อยู่รอดตาม volume; จะ mount volume เพิ่มสำหรับ backups โดยเฉพาะก็ได้)

## Restore (กู้คืนจาก backup)

**แบบ Node/PM2 หรือรันตรง:**

```bash
# 1. หยุด app ก่อน (pm2 stop spm หรือ Ctrl+C)
# 2. แทนที่ DB — ลบไฟล์ WAL/SHM เก่าทิ้งด้วยเพื่อให้ใช้ snapshot ใหม่
rm -f data/spm.db data/spm.db-wal data/spm.db-shm
cp backups/<timestamp>/spm.db data/spm.db
# 3. แทนที่ไฟล์อัปโหลด
rm -rf uploads
cp -a backups/<timestamp>/uploads uploads
# 4. เปิด app อีกครั้ง
```

**แบบ Docker Compose** (volume ชื่อ `<project>_spm-data` / `<project>_spm-uploads` — ตรวจชื่อจริงด้วย `docker volume ls`):

```bash
docker compose down
docker run --rm \
  -v spm_spm-data:/data \
  -v spm_spm-uploads:/uploads \
  -v "$PWD/backups/<timestamp>:/backup:ro" \
  alpine sh -c 'rm -f /data/spm.db /data/spm.db-wal /data/spm.db-shm && cp /backup/spm.db /data/spm.db && rm -rf /uploads/* && cp -a /backup/uploads/. /uploads/'
docker compose up -d
```

หลัง restore ให้เปิดหน้าแรกและตรวจว่าโครงงาน/ไฟล์ยังอยู่ครบ

## ทางเลือก: Node + PM2 (กรณีใช้ Docker ไม่ได้)

บนเซิร์ฟเวอร์ที่ติดตั้ง Node 26+ แล้ว:

```bash
npm ci
npm run build
npm install -g pm2

# รัน production server (ค่า default: data/spm.db + uploads/ ใน cwd)
SESSION_SECRET=$(openssl rand -hex 32) pm2 start npm --name spm -- start
pm2 save          # จำ process list ไว้ข้าม reboot
pm2 startup       # ทำตามคำสั่งที่พิมพ์ออกมาเพื่อตั้งให้เริ่มตอน boot
```

- ตั้ง `DATABASE_PATH` / `UPLOADS_DIR` ได้ถ้าต้องการเก็บข้อมูลนอกโฟลเดอร์ app (เช่น `/var/lib/spm/`)
- backup รายคืนใช้ cron เดียวกับหัวข้อด้านบน (`cd /opt/spm && /usr/bin/node scripts/backup.mjs ...`)
- อัปเดตเวอร์ชัน: `git pull && npm ci && npm run build && pm2 restart spm`
