# 🚀 Production Deployment Checklist

## Pre-Deployment

### Server Setup
- [ ] Server พร้อมใช้งาน (Ubuntu 22.04+, 2 vCPU, 2GB RAM, 20GB disk)
- [ ] Docker และ Docker Compose ติดตั้งแล้ว
- [ ] Git ติดตั้งแล้ว
- [ ] Firewall ตั้งค่าแล้ว (เปิด port 80, 443)

### Domain & SSL
- [ ] Domain จดทะเบียนแล้ว (เช่น projects.crru.ac.th)
- [ ] DNS A record ชี้ไปที่ server IP
- [ ] Nginx Proxy Manager พร้อมใช้งาน
- [ ] Let's Encrypt certificate ออกได้สำเร็จ

### Configuration
- [ ] Clone repository จาก GitHub
- [ ] สร้าง .env file จาก .env.example
- [ ] Generate SESSION_SECRET (openssl rand -hex 32)
- [ ] ตั้งค่า COOKIE_SECURE=true
- [ ] ตั้งค่า Nginx Proxy Manager:
  - [ ] Proxy host ชี้ไปที่ port 3000
  - [ ] SSL enabled
  - [ ] Force SSL enabled
  - [ ] client_max_body_size 250m
  - [ ] proxy_read_timeout 300s
  - [ ] proxy_send_timeout 300s

## Deployment

### Initial Setup
- [ ] Build Docker image: `docker compose up -d --build`
- [ ] ตรวจสอบ container ทำงานปกติ: `docker compose ps`
- [ ] ตรวจสอบ logs: `docker compose logs -f`
- [ ] สร้าง admin account แรก
- [ ] เปลี่ยนรหัสผ่าน admin ทันที

### Testing
- [ ] ทดสอบเข้าใช้งานผ่าน domain
- [ ] ทดสอบสมัครสมาชิก
- [ ] ทดสอบอัปโหลดไฟล์ (เล็ก + ใหญ่)
- [ ] ทดสอบค้นหา
- [ ] ทดสอบดาวน์โหลด
- [ ] ทดสอบ admin functions (approve, reject, delete)

### Backup Setup
- [ ] สร้าง backup script
- [ ] ทดสอบ backup ด้วยมือ
- [ ] ตั้งค่า crontab (backup ทุกวันตี 2)
- [ ] ทดสอบ restore จาก backup
- [ ] ตั้งค่า cleanup old backups (30 วัน)

## Post-Deployment

### Monitoring
- [ ] ตั้งค่า log rotation
- [ ] ตั้งค่า monitoring (disk space, memory, CPU)
- [ ] ตั้งค่า alert เมื่อ backup ล้มเหลว

### Documentation
- [ ] บันทึก server credentials (ปลอดภัย)
- [ ] บันทึก admin credentials (ปลอดภัย)
- [ ] สร้างเอกสารสำหรับ user
- [ ] สร้างเอกสารสำหรับ IT support

### Security Review
- [ ] ตรวจสอบว่า SESSION_SECRET ถูกตั้งแล้ว
- [ ] ตรวจสอบว่า COOKIE_SECURE=true
- [ ] ตรวจสอบว่า port 3000 ไม่ expose สู่ internet
- [ ] ตรวจสอบว่า admin password แข็งแรง
- [ ] ทดสอบ security headers (https://securityheaders.com)

## Maintenance Schedule

### Daily
- [ ] ตรวจสอบ backup logs
- [ ] ตรวจสอบ disk space

### Weekly
- [ ] ตรวจสอบ app logs
- [ ] ตรวจสอบ error rates
- [ ] ตรวจสอบ performance

### Monthly
- [ ] Update system packages
- [ ] Review and cleanup old backups
- [ ] Check for SPM updates: `git pull && docker compose up -d --build`

### Quarterly
- [ ] Security audit
- [ ] Performance review
- [ ] Backup restore test
- [ ] Review user feedback

## Emergency Contacts

- **Developer**: นายอนุสรณ์ ใจแก้ว
- **Email**: anusorn.c@crru.ac.th
- **GitHub**: https://github.com/anusornc/spm
- **IT Support**: [เพิ่มข้อมูล IT คณะ]

## Quick Commands

```bash
# Start app
docker compose up -d

# Stop app
docker compose down

# Restart app
docker compose restart

# View logs
docker compose logs -f

# Build new image
docker compose up -d --build

# Run backup
docker compose exec -T app npm run backup

# Create admin
docker compose exec -T app npm run seed:admin

# Check disk space
df -h /opt/spm

# List backups
ls -lh /opt/spm/backups/
```
