# 09: Admin จัดการผู้ใช้ + สถิติ

**What to build:** Admin ระงับ/ปลดระงับบัญชีผู้ใช้ได้ (ผู้ใช้ถูกระงับ login และอัปโหลดไม่ได้) และดูสถิติการใช้งานคลัง: จำนวนโครงงานตามสถานะ ยอดอัปโหลด และยอดดาวน์โหลด

**Blocked by:** 02 — Auth, 05 — Public browse

**Status:** ready-for-agent

- [x] Admin ระงับและปลดระงับบัญชีผู้ใช้ได้
- [x] ผู้ใช้ suspended login ไม่ได้; session ที่ค้างอยู่ถูกกันจากการอัปโหลด
- [x] หน้าสถิติแสดงจำนวนโครงงานแยกตามสถานะ, จำนวนการอัปโหลด, ยอดดาวน์โหลดรวม — ตัวเลขตรงกับ DB
- [x] เฉพาะ admin เข้าถึงหน้าจัดการผู้ใช้และสถิติได้
- [x] เทสต์ที่ seam: ผลของ suspension ต่อ login/อัปโหลด, ความถูกต้องของสถิติ, guard

## Comments

- 2026-11-19: เสร็จสมบูรณ์ — commit `4d67af9` (feat) + docs commit นี้; เทสต์ 57/57 ผ่าน (admin-users ใหม่ 11, ของเดิม 46 ไม่แตก), typecheck/build/lint เขียวทั้งสี่
- ของใหม่: `src/lib/actions/admin-users.ts` (listUsers พร้อม projectCount ต่อคน เรียงใหม่สุดก่อน, suspendUser/unsuspendUser, getStats), หน้า `/admin/users` (ตาราง client + badge บทบาท/สถานะ + ปุ่มระงับ/ปลดระงับ + error ไทย), หน้า `/admin/stats` (การ์ด: โครงงานทั้งหมด/รออนุมัติ/อนุมัติแล้ว/ถูกปฏิเสธ, ยอดดาวน์โหลดรวม, ผู้ใช้ทั้งหมดแยกบทบาท), ลิงก์ไปสองหน้าใหม่บน `/admin`
- Enforcement ใช้ของเดิมจาก ticket 02 ไม่แก้ guards: login() เช็ก status และ getCurrentUser() อ่าน users.status ทุกครั้ง — เทสต์ seam พิสูจน์ว่า session ที่ค้างอยู่ตายทันที: จับ token นักศึกษาก่อน suspend แล้ว writeSessionToken คืน (จำลอง browser ที่เปิดค้าง) → me() = null, requireUser/listMyProjects โยน AuthError, createProject คืน {ok:false, errors:["กรุณาเข้าสู่ระบบ"]} และไม่มีโครงงานเกิดใน DB; login ใหม่ได้ "บัญชีนี้ถูกระงับการใช้งาน"; unsuspend แล้ว login+อัปโหลดได้ปกติ
- สถิติใช้ SQL aggregate (count + conditional sum + coalesce) — เทสต์ seed จริง 3 โครงงาน (approve 1, reject 1, pending 1) + set downloadCount 7/2 ตรง ๆ ใน DB แล้ว assert ตัวเลขเป๊ะ: total 3, pending/approved/rejected 1/1/1, downloads 9, users 3 (student 2, admin 1); เคสคลังว่างได้ 0 ทุกช่อง (coalesce กัน NULL จาก sum)
- กัน admin ระงับตัวเอง: suspendUser(adminId) → "ไม่สามารถระงับบัญชีของตัวเองได้" (session ยังใช้ได้); ปุ่มฝั่ง UI ซ่อนสำหรับบัญชีตัวเองด้วย; suspend/unsuspend ซ้ำได้ (idempotent); user ไม่มีจริง → "ไม่พบผู้ใช้"; guest/student ถูกกันทุก action ("กรุณาเข้าสู่ระบบ"/"เฉพาะผู้ดูแลระบบเท่านั้น") และทุก query (โยน AuthError)
- ตรวจจริงบน production server (port 3111, DB temp): guest → 307 ไป /login ทั้งสองหน้า; admin (cookie ที่ sign ด้วย secret เดียวกับ app) → 200 เห็น UI ไทยครบ (รายชื่อ+ปุ่มระงับ, การ์ดสถิติ); student → PPR shell ว่างเปล่าไม่มีเนื้อหา admin รั่ว + flight มี `NEXT_REDIRECT;replace;/;307` (เด้งกลับ / ฝั่ง client) — พฤติกรรมเดียวกับหน้า /admin เดิมทุกประการ; ลิงก์ /admin/users และ /admin/stats โผล่บน /admin; proxy matcher "/admin/:path*" ครอบคลุมหน้าใหม่อยู่แล้วไม่ต้องแก้
- บทเรียน: (1) worktree ใหม่ไม่มี `.next/types` → typecheck ฟ้อง error LayoutProps/PageProps จนกว่าจะ build ครั้งแรก (build สร้าง route types ให้); (2) symlink node_modules จาก checkout หลักใช้ไม่ได้กับ Turbopack build (hermetic root resolution) — ต้อง npm ci จริงใน worktree; (3) เทสต์ session ค้างใช้ readSessionToken/writeSessionToken ที่ export อยู่แล้วจับ-คืน token จริง ไม่ต้อง mock; (4) register() auto-login เสมอ — ต้อง logout() ก่อน assert ฝั่ง guest และลำดับ seed มีผลต่อ order newest-first
- หมายเหตุ: ไม่มี dependency ใหม่, ไม่แก้ schema/drizzle, ไม่แตะไฟล์ของ ticket 06/07; server ที่เปิดตรวจถูก kill และลบ temp dir แล้ว