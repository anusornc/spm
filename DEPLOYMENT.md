# 🚀 SPM Deployment Guide

คู่มือการติดตั้งและ deploy ระบบ SPM (คลังโครงงาน CS/IT) สำหรับ IT คณะ

## 📋 สิ่งที่จำเป็น

### Server Requirements
- **OS**: Ubuntu 22.04+ หรือ Linux distribution อื่นๆ
- **CPU**: 2 vCPU (ขั้นต่ำ)
- **RAM**: 2 GB (ขั้นต่ำ)
- **Disk**: 20 GB (ขั้นต่ำ)
- **Network**: Port 80, 443 (HTTP/HTTPS)

### Software
- Docker 24.0+
- Docker Compose 2.20+
- Git

## 🔧 ขั้นตอนการติดตั้ง

### 1. เตรียม Server

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker (ถ้ายังไม่มี)
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Git
sudo apt install git -y

# Logout และ login ใหม่เพื่อให้ docker group มีผล
```

### 2. Clone Repository

```bash
cd /opt
sudo git clone https://github.com/anusornc/spm.git
cd spm
```

### 3. ตั้งค่า Environment

```bash
# สร้าง .env file
sudo cp .env.example .env

# แก้ไข SESSION_SECRET (สำคัญมาก!)
# Generate random secret
openssl rand -hex 32
```

คัดลอกผลลัพธ์ที่ได้ ไปใส่ใน `.env`:
```bash
sudo nano .env
```

```env
SESSION_SECRET=<ค่าที่ได้จาก openssl>
COOKIE_SECURE=true
```

### 4. Build และ Run

```bash
# Build Docker image
sudo docker compose up -d --build

# ตรวจสอบสถานะ
sudo docker compose ps

# ดู logs
sudo docker compose logs -f
```

App จะรันที่ `http://localhost:3000`

### 5. สร้าง Admin Account แรก

```bash
# สร้าง admin (เปลี่ยน email และ password)
sudo docker compose exec app npm run seed:admin
```

หรือรันจาก host:
```bash
sudo SEED_ADMIN_EMAIL=admin@crru.ac.th SEED_ADMIN_PASSWORD='YourStrongPassword123!' docker compose exec -T app npm run seed:admin
```

### 6. ตั้งค่า Nginx Proxy Manager (HTTPS)

1. เข้า Nginx Proxy Manager admin panel
2. สร้าง Proxy Host ใหม่:
   - **Domain**: `projects.crru.ac.th` (หรือ domain ที่ต้องการ)
   - **Scheme**: `http`
   - **Forward Hostname/IP**: `<server-ip>`
   - **Forward Port**: `3000`
3. ในแท็บ **SSL**:
   - เลือก "Request a new SSL Certificate"
   - ติ๊ก "Force SSL"
   - ติ๊ก "HTTP/2 Support"
4. ในแท็บ **Advanced** เพิ่ม:
   ```nginx
   client_max_body_size 250m;
   proxy_read_timeout 300s;
   proxy_send_timeout 300s;
   ```
5. Save และรอให้ Let's Encrypt ออก certificate

### 7. ตั้งค่า Backup อัตโนมัติ

```bash
# สร้าง backup script
sudo nano /opt/spm/backup.sh
```

```bash
#!/bin/bash
cd /opt/spm
sudo docker compose exec -T app npm run backup
```

```bash
# ทำให้ execute ได้
sudo chmod +x /opt/spm/backup.sh

# เพิ่ม crontab (backup ทุกวันตี 2)
sudo crontab -e
```

เพิ่มบรรทัดนี้:
```cron
0 2 * * * /opt/spm/backup.sh >> /var/log/spm-backup.log 2>&1
```

## 🧪 การทดสอบ

### 1. ทดสอบระบบ
```bash
# เข้าไปที่ https://projects.crru.ac.th
# ลองสมัครสมาชิก
# ลองอัปโหลดโครงงาน (ไฟล์ใหญ่สุด 200MB)
# ลองค้นหา
# ลองดาวน์โหลด
```

### 2. ทดสอบ Backup
```bash
# รัน backup ด้วยมือ
sudo /opt/spm/backup.sh

# ตรวจสอบ backup
ls -lh /opt/spm/backups/
```

### 3. ทดสอบ Restore
```bash
# หยุด app
sudo docker compose down

# Restore จาก backup (เปลี่ยน <timestamp>)
sudo rm -rf data/spm.db data/spm.db-wal data/spm.db-shm
sudo cp backups/<timestamp>/spm.db data/spm.db
sudo rm -rf uploads
sudo cp -a backups/<timestamp>/uploads uploads

# เริ่ม app ใหม่
sudo docker compose up -d
```

## 🔧 การบำรุงรักษา

### Update ระบบ
```bash
cd /opt/spm
sudo git pull
sudo docker compose up -d --build
```

### ดู Logs
```bash
# App logs
sudo docker compose logs -f app

# Backup logs
tail -f /var/log/spm-backup.log
```

### ตรวจสอบ Disk Space
```bash
df -h
du -sh /opt/spm/data /opt/spm/uploads /opt/spm/backups
```

### Cleanup Old Backups (เก็บไว้ 30 วัน)
```bash
# เพิ่มใน crontab
0 3 * * * find /opt/spm/backups -type d -mtime +30 -exec rm -rf {} + 2>/dev/null
```

## 🆘 Troubleshooting

### App ไม่เริ่มทำงาน
```bash
# ตรวจสอบ logs
sudo docker compose logs app

# Restart
sudo docker compose restart app
```

### Upload ไม่ผ่าน (413 Error)
- ตรวจสอบ Nginx Proxy Manager Advanced config ว่ามี `client_max_body_size 250m;`

### Database Lock
```bash
# หยุด app
sudo docker compose down

# Remove WAL files
sudo rm -f data/spm.db-wal data/spm.db-shm

# เริ่มใหม่
sudo docker compose up -d
```

### ลืม Admin Password
```bash
# สร้าง admin ใหม่ (email เดิมจะ error, ใช้ email ใหม่)
sudo SEED_ADMIN_EMAIL=newadmin@crru.ac.th SEED_ADMIN_PASSWORD='NewPassword123!' docker compose exec -T app npm run seed:admin
```

## 📞 ติดต่อ

หากมีปัญหาในการติดตั้ง ติดต่อ:
- Developer: นายอนุสรณ์ ใจแก้ว
- Email: anusorn.c@crru.ac.th
- GitHub: https://github.com/anusornc/spm

## 🔒 Security Checklist

- [ ] ตั้งค่า SESSION_SECRET ที่แข็งแรง (32 bytes hex)
- [ ] ตั้งค่า COOKIE_SECURE=true (เมื่อใช้ HTTPS)
- [ ] เปลี่ยนรหัสผ่าน admin แรกหลังติดตั้ง
- [ ] จำกัด access ไปที่ port 3000 (ให้เฉพาะ Nginx Proxy Manager)
- [ ] ตั้งค่า firewall ให้เปิดเฉพาะ port 80, 443
- [ ] ตรวจสอบ backup ทำงานปกติ
- [ ] ทดสอบ restore จาก backup
