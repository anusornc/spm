# 🎬 SPM Deployment Video Tutorial - Script & Storyboard

เอกสารสำหรับผลิต video tutorial การติดตั้งระบบ SPM สำหรับ IT คณะ

## 📋 ข้อมูลทั่วไป

- **กลุ่มเป้าหมาย**: IT คณะ, System Admin
- **ความยาวที่แนะนำ**: 15-20 นาที
- **ภาษา**: ไทย (พากย์เสียง) + English (subtitle optional)
- **ความละเอียด**: 1080p minimum
- **Format**: MP4 (H.264)

---

## 🎬 โครงสร้าง Video

### Part 1: Introduction (1-2 นาที)
### Part 2: Server Preparation (2-3 นาที)
### Part 3: Installation (5-7 นาที)
### Part 4: Configuration (3-4 นาที)
### Part 5: Testing & Verification (2-3 นาที)
### Part 6: Maintenance & Troubleshooting (2-3 นาที)

---

## 📝 Script รายละเอียด

### Part 1: Introduction (1-2 นาที)

#### Scene 1.1: Title Screen (10 วินาที)
**Visual**: 
- Logo SPM + ชื่อ "SPM Deployment Tutorial"
- ชื่อผู้ผลิต "คณะวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ"

**Narration**:
"ยินดีต้อนรับสู่คู่มือการติดตั้งระบบคลังโครงงาน SPM สำหรับ IT คณะ"

---

#### Scene 1.2: Overview (30 วินาที)
**Visual**: 
- Slide แสดง architecture diagram
- User → HTTPS → Nginx Proxy Manager → HTTP → SPM Container :3000

**Narration**:
"ระบบ SPM เป็น web application สำหรับเก็บและค้นหาโครงงานของนักศึกษา\nติดตั้งด้วย Docker container และใช้ Nginx Proxy Manager ของคณะสำหรับ HTTPS\nในวิดีโอนี้ เราจะแสดงขั้นตอนการติดตั้งตั้งแต่เริ่มต้นจนพร้อมใช้งาน"

**Screenshot/Animation**:
- แสดง diagram แบบ animated (user request → proxy → app)

---

#### Scene 1.3: Requirements (30 วินาที)
**Visual**: 
- Text overlay แสดง requirements
- Server: Ubuntu 22.04+, 2 vCPU, 2GB RAM, 20GB disk
- Software: Docker 24+, Docker Compose 2.20+, Git

**Narration**:
"ก่อนเริ่มติดตั้ง ตรวจสอบว่า server มีสเปคดังนี้\nUbuntu 22.04 หรือใหม่กว่า, CPU 2 core, RAM 2 GB, และ disk 20 GB\nพร้อมทั้งติดตั้ง Docker, Docker Compose, และ Git เรียบร้อยแล้ว"

**Screen Action**:
- แสดง terminal command: `lsb_release -a`, `docker --version`, `git --version`

---

### Part 2: Server Preparation (2-3 นาที)

#### Scene 2.1: Update System (20 วินาที)
**Visual**: Terminal screen

**Narration**:
"เริ่มจากการ update system ก่อน"

**Screen Action**:
```bash
sudo apt update && sudo apt upgrade -y
```

**Note**: แสดง progress bar ของ apt

---

#### Scene 2.2: Install Docker (40 วินาที)
**Visual**: Terminal screen

**Narration**:
"ติดตั้ง Docker ด้วย script อย่างเป็นทางการ"

**Screen Action**:
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

**Note**: Zoom in ที่ output ของ script

---

#### Scene 2.3: Configure Docker User (20 วินาที)
**Visual**: Terminal screen

**Narration**:
"เพิ่ม user ปัจจุบันเข้า docker group เพื่อไม่ต้องใช้ sudo ทุกครั้ง"

**Screen Action**:
```bash
sudo usermod -aG docker $USER
```

**Note**: แสดงข้อความ "You need to logout and login again for this to take effect"

---

#### Scene 2.4: Install Git (15 วินาที)
**Visual**: Terminal screen

**Narration**:
"ติดตั้ง Git สำหรับ clone repository"

**Screen Action**:
```bash
sudo apt install git -y
git --version
```

---

### Part 3: Installation (5-7 นาที)

#### Scene 3.1: Clone Repository (30 วินาที)
**Visual**: Terminal screen

**Narration**:
"Clone repository จาก GitHub ไปที่ /opt/spm"

**Screen Action**:
```bash
cd /opt
sudo git clone https://github.com/anusornc/spm.git
cd spm
ls -la
```

**Note**: Zoom in ที่ git clone output

---

#### Scene 3.2: Create Environment File (45 วินาที)
**Visual**: Terminal screen + text editor

**Narration**:
"สร้างไฟล์ .env จาก template\nจากนั้น generate SESSION_SECRET ด้วยคำสั่ง openssl"

**Screen Action**:
```bash
# Copy template
sudo cp .env.example .env

# Generate secret
openssl rand -hex 32
```

**Note**: Copy ค่า secret ที่ได้

---

#### Scene 3.3: Edit .env File (45 วินาที)
**Visual**: Text editor (nano/vim)

**Narration**:
"เปิดไฟล์ .env แล้วใส่ SESSION_SECRET ที่ generate ได้\nและตั้ง COOKIE_SECURE เป็น true เพราะเราใช้ HTTPS"

**Screen Action**:
```bash
sudo nano .env
```

**Editor Content**:
```env
SESSION_SECRET=a1b2c3d4e5f6... (ค่าที่ได้จาก openssl)
COOKIE_SECURE=true
```

**Note**: แสดงการ save และ exit จาก nano (Ctrl+O, Enter, Ctrl+X)

---

#### Scene 3.4: Build and Start (60 วินาที)
**Visual**: Terminal screen

**Narration**:
"เริ่ม build Docker image และ start container\nขั้นตอนนี้จะดาวน์โหลด dependencies และ build app อาจใช้เวลา 2-3 นาที"

**Screen Action**:
```bash
sudo docker compose up -d --build
```

**Note**: 
- แสดง progress bar ของ Docker build
- Zoom in ที่ข้อความ "Container spm-app-1 Started"

---

#### Scene 3.5: Verify Container (30 วินาที)
**Visual**: Terminal screen

**Narration**:
"ตรวจสอบว่า container ทำงานปกติ"

**Screen Action**:
```bash
sudo docker compose ps
sudo docker compose logs --tail=20
```

**Note**: 
- แสดงสถานะ "Up" ของ container
- แสดง log "Ready in XXXms"

---

#### Scene 3.6: Create Admin Account (45 วินาที)
**Visual**: Terminal screen

**Narration**:
"สร้าง admin account แรกสำหรับระบบ\nเปลี่ยน email และ password ตามที่ต้องการ"

**Screen Action**:
```bash
sudo SEED_ADMIN_EMAIL=admin@crru.ac.th \
     SEED_ADMIN_PASSWORD='YourStrongPassword123!' \
     docker compose exec -T app npm run seed:admin
```

**Note**: แสดงข้อความ "สร้างบัญชี admin admin@crru.ac.th แล้ว"

---

### Part 4: Configuration (3-4 นาที)

#### Scene 4.1: Nginx Proxy Manager Setup (60 วินาที)
**Visual**: NPM web interface

**Narration**:
"เข้าสู่ระบบ Nginx Proxy Manager\nสร้าง Proxy Host ใหม่สำหรับ SPM"

**Screen Action**:
1. Login NPM (http://npm-server:81)
2. Click "Proxy Hosts" → "Add Proxy Host"
3. Fill form:
   - Domain Names: `projects.crru.ac.th`
   - Scheme: `http`
   - Forward Hostname/IP: `<server-ip>`
   - Forward Port: `3000`

**Note**: Zoom in ที่แต่ละ field

---

#### Scene 4.2: SSL Configuration (45 วินาที)
**Visual**: NPM SSL tab

**Narration**:
"ในแท็บ SSL เลือกขอ SSL certificate จาก Let's Encrypt\nและเปิด Force SSL"

**Screen Action**:
1. Click "SSL" tab
2. Select "Request a new SSL Certificate"
3. Check "Force SSL"
4. Check "HTTP/2 Support"
5. Click "Save"

**Note**: แสดง progress ของ Let's Encrypt verification

---

#### Scene 4.3: Advanced Configuration (45 วินาที)
**Visual**: NPM Advanced tab

**Narration**:
"สำคัญมาก! ในแท็บ Advanced เพิ่มการตั้งค่าสำหรับรองรับการอัปโหลดไฟล์ใหญ่"

**Screen Action**:
1. Click "Advanced" tab
2. Add custom nginx config:
```nginx
client_max_body_size 250m;
proxy_read_timeout 300s;
proxy_send_timeout 300s;
```
3. Click "Save"

**Note**: Zoom in ที่ custom config, แสดงข้อความ "ถ้าไม่ตั้งค่านี้ จะอัปโหลดไฟล์เกิน 1MB ไม่ได้"

---

#### Scene 4.4: Setup Backup Cron (45 วินาที)
**Visual**: Terminal screen

**Narration**:
"ตั้งค่า backup อัตโนมัติทุกวันตี 2"

**Screen Action**:
```bash
# Create backup script
sudo nano /opt/spm/backup.sh
```

**Editor Content**:
```bash
#!/bin/bash
cd /opt/spm
sudo docker compose exec -T app npm run backup
```

```bash
# Make executable
sudo chmod +x /opt/spm/backup.sh

# Add to crontab
sudo crontab -e
```

**Crontab Entry**:
```cron
0 2 * * * /opt/spm/backup.sh >> /var/log/spm-backup.log 2>&1
```

**Note**: แสดงการ save crontab

---

### Part 5: Testing & Verification (2-3 นาที)

#### Scene 5.1: Access via Domain (30 วินาที)
**Visual**: Web browser

**Narration**:
"ทดสอบเข้าใช้งานผ่าน domain ที่ตั้งค่าไว้"

**Screen Action**:
1. Open browser
2. Go to `https://projects.crru.ac.th`
3. Show homepage with aurora hero

**Note**: Zoom in ที่ UI สวยงาม

---

#### Scene 5.2: Test User Registration (30 วินาที)
**Visual**: Web browser

**Narration**:
"ทดสอบสมัครสมาชิกใหม่"

**Screen Action**:
1. Click "สมัครสมาชิก"
2. Fill form with test data
3. Submit
4. Show dashboard

---

#### Scene 5.3: Test File Upload (45 วินาที)
**Visual**: Web browser + file manager

**Narration**:
"ทดสอบอัปโหลดไฟล์ขนาดใหญ่\nระบบรองรับไฟล์สูงสุด 200 MB"

**Screen Action**:
1. Go to upload page
2. Fill metadata
3. Upload large PDF file (show progress)
4. Show success message

**Note**: แสดง upload progress bar

---

#### Scene 5.4: Test Search & Download (30 วินาที)
**Visual**: Web browser

**Narration**:
"ทดสอบค้นหาภาษาไทย และดาวน์โหลดไฟล์"

**Screen Action**:
1. Search with Thai keyword (e.g., "ระบบจัดการ")
2. Show search results
3. Click project detail
4. Download file

---

#### Scene 5.5: Test Admin Functions (30 วินาที)
**Visual**: Web browser

**Narration**:
"ทดสอบ admin functions: อนุมัติ, ปฏิเสธ, ลบ"

**Screen Action**:
1. Login as admin
2. Go to approval queue
3. Approve a project
4. Show project appears on homepage

---

#### Scene 5.6: Verify Backup (30 วินาที)
**Visual**: Terminal screen

**Narration**:
"ทดสอบ backup ด้วยมือ และตรวจสอบไฟล์ backup"

**Screen Action**:
```bash
# Run backup manually
sudo /opt/spm/backup.sh

# Check backup files
ls -lh /opt/spm/backups/
```

**Note**: แสดง backup folder with timestamp

---

### Part 6: Maintenance & Troubleshooting (2-3 นาที)

#### Scene 6.1: Update System (30 วินาที)
**Visual**: Terminal screen

**Narration**:
"เมื่อมี update ใหม่ ให้ pull code และ rebuild"

**Screen Action**:
```bash
cd /opt/spm
sudo git pull
sudo docker compose up -d --build
```

---

#### Scene 6.2: View Logs (20 วินาที)
**Visual**: Terminal screen

**Narration**:
"ดู logs ของ app เพื่อ troubleshooting"

**Screen Action**:
```bash
sudo docker compose logs -f app
```

**Note**: แสดง real-time logs

---

#### Scene 6.3: Common Issues (60 วินาที)
**Visual**: Slide with common issues

**Narration**:
"ปัญหาที่พบบ่อย และวิธีแก้"

**Slide Content**:
```
1. Upload ไม่ผ่าน (413 Error)
   → ตรวจสอบ Nginx config: client_max_body_size 250m

2. App ไม่เริ่มทำงาน
   → ตรวจสอบ logs: docker compose logs app
   → Restart: docker compose restart app

3. Database Lock
   → Stop app: docker compose down
   → Remove WAL: rm -f data/spm.db-wal data/spm.db-shm
   → Start: docker compose up -d

4. ลืม Admin Password
   → สร้าง admin ใหม่: docker compose exec -T app npm run seed:admin
```

---

#### Scene 6.4: Monitoring (30 วินาที)
**Visual**: Terminal screen

**Narration**:
"ตรวจสอบ disk space และ backup logs เป็นประจำ"

**Screen Action**:
```bash
# Check disk space
df -h

# Check backup logs
tail -f /var/log/spm-backup.log

# List backups
ls -lh /opt/spm/backups/
```

---

#### Scene 6.5: Cleanup Old Backups (20 วินาที)
**Visual**: Terminal screen

**Narration**:
"ตั้งค่าลบ backup เก่าอัตโนมัติ (เก็บไว้ 30 วัน)"

**Screen Action**:
```bash
# Add to crontab
sudo crontab -e
```

**Crontab Entry**:
```cron
0 3 * * * find /opt/spm/backups -type d -mtime +30 -exec rm -rf {} + 2>/dev/null
```

---

#### Scene 6.6: Closing (20 วินาที)
**Visual**: Title screen + contact info

**Narration**:
"จบการติดตั้งระบบ SPM\nหากมีปัญหา ติดต่อ developer ที่ anusorn.c@crru.ac.th\nหรือดูเอกสารเพิ่มเติมที่ GitHub: github.com/anusornc/spm"

**Screen Content**:
```
ขอบคุณครับ/ค่ะ

ติดต่อ:
- Email: anusorn.c@crru.ac.th
- GitHub: github.com/anusornc/spm
- เอกสาร: DEPLOYMENT.md
```

---

## 🎨 Production Notes

### Recording Setup
- **Screen Recording**: OBS Studio หรือ Camtasia
- **Resolution**: 1920x1080 (1080p)
- **Frame Rate**: 30 fps
- **Terminal**: ใช้ terminal ที่ font ชัดเจน (แนะนำ JetBrains Mono หรือ Fira Code, size 16+)
- **Browser**: Chrome/Firefox ที่ zoom 100%

### Editing Tips
- **Zoom in** ที่ important parts (commands, config, UI elements)
- **Add text overlays** สำหรับ key points
- **Use transitions** ระหว่าง scenes (fade 0.5s)
- **Add background music** (soft, non-distracting)
- **Speed up** long processes (docker build, apt install) เป็น 2-4x

### Voice Over
- **ภาษา**: ไทยที่เป็นทางการแต่เข้าใจง่าย
- **ความเร็ว**: ปานกลาง ไม่เร็วเกินไป
- **Pause**: หยุด 1-2 วินาทีหลัง important points
- **Pronunciation**: ออกเสียงคำภาษาอังกฤษให้ชัดเจน (Docker, Nginx, etc.)

### Subtitles (Optional)
- **ภาษาไทย**: สำหรับผู้ชมที่ต้องการอ่านตาม
- **English**: สำหรับ international audience

### Chapter Markers
เพิ่ม chapter markers สำหรับ YouTube:
```
00:00 - Introduction
01:30 - Server Preparation
04:00 - Installation
09:00 - Configuration
12:30 - Testing
15:00 - Maintenance
```

---

## 📸 Screenshot List

### Must Capture Screenshots
1. ✅ Terminal: `docker --version`, `git --version`
2. ✅ Terminal: `git clone` output
3. ✅ Terminal: `openssl rand -hex 32` output
4. ✅ Editor: `.env` file with SESSION_SECRET
5. ✅ Terminal: `docker compose up -d --build` progress
6. ✅ Terminal: `docker compose ps` showing "Up"
7. ✅ Terminal: Admin creation success message
8. ✅ NPM: Proxy Host creation form
9. ✅ NPM: SSL tab with Let's Encrypt
10. ✅ NPM: Advanced tab with custom config
11. ✅ Browser: Homepage with aurora hero
12. ✅ Browser: Registration form
13. ✅ Browser: Upload form with file progress
14. ✅ Browser: Search results (Thai keyword)
15. ✅ Browser: Admin approval queue
16. ✅ Terminal: Backup files list
17. ✅ Terminal: `df -h` disk space
18. ✅ Terminal: Backup log

### Optional Screenshots
- NPM login page
- Docker Hub image pull
- Crontab editor
- Error messages (for troubleshooting section)

---

## 🎯 Key Messages to Emphasize

1. **SESSION_SECRET ต้อง generate ใหม่** - ห้ามใช้ default
2. **client_max_body_size 250m สำคัญมาก** - ไม่งั้นอัปโหลดไฟล์ใหญ่ไม่ได้
3. **Backup ต้องทดสอบ restore** - backup ที่ไม่เคย restore = backup ที่ไว้ใจไม่ได้
4. **เปลี่ยน admin password ทันที** - หลังสร้าง account แรก
5. **ตรวจสอบ logs เป็นประจำ** - เพื่อหาปัญหาก่อนลุกลาม

---

## 📚 Additional Resources

- **DEPLOYMENT.md** - เอกสารการติดตั้งแบบละเอียด
- **DEPLOYMENT-CHECKLIST.md** - Checklist สำหรับตรวจสอบ
- **GitHub Repository** - https://github.com/anusornc/spm
- **Docker Documentation** - https://docs.docker.com
- **Nginx Proxy Manager** - https://nginxproxymanager.com

---

## 🎬 Video Distribution

### Platforms
- **YouTube** (public หรือ unlisted)
- **Google Drive** (share กับ IT คณะ)
- **Faculty website** (embed)

### Metadata
- **Title**: "คู่มือการติดตั้งระบบคลังโครงงาน SPM | IT Tutorial"
- **Description**: 
  ```
  วิดีโอสอนการติดตั้งระบบ SPM (Student Project Management) 
  สำหรับ IT คณะ
  
  Timestamps:
  00:00 - Introduction
  01:30 - Server Preparation
  04:00 - Installation
  09:00 - Configuration
  12:30 - Testing
  15:00 - Maintenance
  
  เอกสารเพิ่มเติม: https://github.com/anusornc/spm
  ```
- **Tags**: SPM, Docker, Deployment, Tutorial, Thai, Nginx Proxy Manager

---

## ✅ Pre-Production Checklist

- [ ] เตรียม server สำหรับ recording (หรือใช้ screen recording)
- [ ] ติดตั้ง OBS Studio หรือ Camtasia
- [ ] เตรียม script และ storyboard
- [ ] เตรียม demo data (admin account, sample projects)
- [ ] ทดสอบ recording setup (audio, video quality)
- [ ] เตรียม background music (royalty-free)
- [ ] จองเวลา recording (2-3 ชั่วโมง)

---

## 📞 Contact

หากมีคำถามเกี่ยวกับ video tutorial:
- **Developer**: นายอนุสรณ์ ใจแก้ว
- **Email**: anusorn.c@crru.ac.th
- **GitHub**: https://github.com/anusornc/spm
