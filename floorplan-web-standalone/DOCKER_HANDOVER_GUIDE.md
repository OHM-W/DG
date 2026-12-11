# คู่มือการส่งมอบงานและติดตั้งระบบด้วย Docker (IMS Floorplan-Web Standalone)

> **สำหรับ:** ผู้ดูแลระบบและนักพัฒนาที่รับช่วงต่อโครงการ  
> **รูปแบบการทำงาน:** ใช้งานผ่าน **Docker Desktop & Docker Compose** (Containerized 100%)  
> **เนื้อหาครอบคลุม:**  
> 1. สถาปัตยกรรมคอนเทนเนอร์และการไหลของข้อมูล (Docker Container Architecture)  
> 2. หน้าที่ของไฟล์คอนฟิก Docker ทุกไฟล์ในโปรเจกต์ (`Dockerfile`, `docker-compose.yaml`, `nginx.conf`, `supervisord.conf`)  
> 3. ขั้นตอนติดตั้งโปรแกรมและเปิดใช้งานระบบแบบจับมือทำทีละคลิก (Step-by-Step สำหรับผู้เริ่มต้นที่ไม่มีพื้นฐาน)  
> 4. คำสั่งจัดการ Docker ที่จำเป็นในชีวิตประจำวัน (Daily Operations)  
> 5. การแก้ปัญหาที่พบบ่อยของ Docker (Troubleshooting)  
> 6. การเปิดให้เครื่องอื่นในวง LAN / Wi-Fi เข้าใช้งานผ่านพอร์ต 8085  

---

## สารบัญ
1. [ภาพรวมระบบและสถาปัตยกรรมคอนเทนเนอร์ (System Architecture on Docker)](#1-ภาพรวมระบบและสถาปัตยกรรมคอนเทนเนอร์-system-architecture-on-docker)
2. [หน้าที่ของแต่ละไฟล์ที่เกี่ยวข้องกับ Docker (Docker Components Breakdown)](#2-หน้าที่ของแต่ละไฟล์ที่เกี่ยวข้องกับ-docker-docker-components-breakdown)
3. [ขั้นตอนการติดตั้งและเปิดใช้งานระบบด้วย Docker (อย่างละเอียด)](#3-ขั้นตอนการติดตั้งและเปิดใช้งานระบบด้วย-docker-อย่างละเอียด)
   - [3.0 ตรวจสอบความพร้อมของเครื่องก่อนเริ่มติดตั้ง](#30-ตรวจสอบความพร้อมของเครื่องก่อนเริ่มติดตั้ง)
   - [3.1 ติดตั้ง Docker Desktop บน Windows (แบบทีละคลิก)](#31-ติดตั้ง-docker-desktop-บน-windows-แบบทีละคลิก)
   - [3.2 การสร้าง Docker Network สำหรับโปรเจกต์](#32-การสร้าง-docker-network-สำหรับโปรเจกต์)
   - [3.3 การตั้งค่าการเชื่อมต่อ Database ในไฟล์ .env (กฎสำคัญของ Docker)](#33-การตั้งค่าการเชื่อมต่อ-database-ในไฟล์-env-กฎสำคัญของ-docker)
   - [3.4 การสร้าง Database และตารางข้อมูลจำลองผ่าน pgAdmin 4](#34-การสร้าง-database-และตารางข้อมูลจำลองผ่าน-pgadmin-4)
   - [3.5 การสั่งบิลด์และเปิดรันระบบ (Build & Run)](#35-การสั่งบิลด์และเปิดรันระบบ-build--run)
   - [3.6 ตรวจสอบสถานะการทำงานผ่าน Docker Desktop และเบราว์เซอร์](#36-ตรวจสอบสถานะการทำงานผ่าน-docker-desktop-และเบราว์เซอร์)
   - [3.7 ทดสอบการรับส่งข้อมูลแบบ Real-time](#37-ทดสอบการรับส่งข้อมูลแบบ-real-time)
4. [คำสั่งจัดการ Docker ในชีวิตประจำวัน (Daily Operations)](#4-คำสั่งจัดการ-docker-ในชีวิตประจำวัน-daily-operations)
   - [4.1 สคริปต์ทางลัดคลิกเดียว (Batch Files)](#41-สคริปต์ทางลัดคลิกเดียว-batch-files)
   - [4.2 คำสั่งพื้นฐานผ่าน PowerShell / Terminal](#42-คำสั่งพื้นฐานผ่าน-powershell--terminal)
5. [การแก้ปัญหาที่พบบ่อยของ Docker (Troubleshooting)](#5-การแก้ปัญหาที่พบบ่อยของ-docker-troubleshooting)
6. [การเปิดให้เครื่องอื่นในวงแลนเข้าใช้งาน (LAN & SCADA Client Access)](#6-การเปิดให้เครื่องอื่นในวงแลนเข้าใช้งาน-lan--scada-client-access)

---

## 1. ภาพรวมระบบและสถาปัตยกรรมคอนเทนเนอร์ (System Architecture on Docker)

### ทำไมระบบนี้จึงนำ Docker มาใช้งาน?
Docker ทำหน้าที่เสมือน "กล่องสำเร็จรูป" (Container) ที่รวบรวมทุกอย่างที่ระบบต้องใช้ไว้ข้างใน ไม่ว่าจะเป็น **Node.js Runtime**, ซอร์สโค้ดของ **Backend**, ไฟล์เว็บที่คอมไพล์แล้วของ **React Frontend**, เว็บเซิร์ฟเวอร์ **Nginx**, และตัวควบคุมระบบ **Supervisord**  
**ข้อดีคือ:** ผู้ใช้งานหรือผู้รับช่วงต่อไม่จำเป็นต้องติดตั้ง Node.js, npm, หรือ Nginx ลงในคอมพิวเตอร์ของตัวเองเลย เพียงแค่มี Docker Desktop ตัวเดียวก็สั่งรันทั้งระบบขึ้นมาได้ทันที

### แผนภาพการทำงานภายใน Container (Single Container Architecture):
```
┌────────────────────────────────────────────────────────────────────────┐
│  เครื่องคอมพิวเตอร์ของคุณ (Host Windows Machine)                       │
│  เปิดเบราว์เซอร์เข้าใช้งานที่: http://localhost:8085                     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ ส่งคำขอเข้ามาที่พอร์ต 8085
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│  Docker Container: "dg-floorplan-web" (Mapping: Host 8085 -> Cont 80) │
│                                                                        │
│  [ Supervisord : ทำหน้าที่เป็น Process Manager คอยดูแล 2 บริการ ]       │
│         │                                                              │
│         ├─► [ Nginx Web Server (พอร์ต 80 ภายใน) ]                     │
│         │     ├─ ถ้าขอหน้าเว็บทั่วไป (/) ──► แจกไฟล์ React HTML/JS/CSS │
│         │     │                              จาก /var/www/html        │
│         │     ├─ ถ้าขอ REST API (/api/) ──► ส่งต่อเข้า Node.js (8000) │
│         │     └─ ถ้าขอ WebSocket (/ws/) ──► แปลงเป็น WS ส่งต่อ (8000) │
│         │                                                              │
│         └─► [ Node.js Express & WebSocket Engine (พอร์ต 8000 ภายใน) ]  │
│               ├─ ดึงข้อมูลเครื่องจักรจาก Database ทุกๆ 5 วินาที        │
│               ├─ ปล่อยสตรีม WebSocket Telemetry กลับไปที่ Nginx        │
│               └─ อ่าน/บันทึกไฟล์พิกัดผังที่โฟลเดอร์ /app/data          │
│                                       │                                │
└───────────────────────────────────────┼────────────────────────────────┘
                                        │
             ┌──────────────────────────┴──────────────────────────┐
             │ Volume Mount: ./backend/data (เครื่องจริง)          │
             │           <=> /app/data (ภายใน Container)            │
             │ (ทำให้ไฟล์ custom_fleet.json และ databases.json    │
             │  ถูกบันทึกไว้ในเครื่องจริง ไม่สูญหายเมื่อปิด Container) │
             └─────────────────────────────────────────────────────┘
                                        │
                                        ▼ เชื่อมต่อไปยัง Database
                     [ ฐานข้อมูล PostgreSQL / TimescaleDB ]
                     • กรณี Server โรงงานจริง: 192.168.1.xxx:5432
                     • กรณี Database ในเครื่องตัวเอง: host.docker.internal:5432
                     • กรณี Database บน Docker: timescaledb555:5432
```

---

## 2. หน้าที่ของแต่ละไฟล์ที่เกี่ยวข้องกับ Docker (Docker Components Breakdown)

สรุปไฟล์สำคัญที่ใช้ในการประกอบร่างและควบคุม Docker Container:

| ชื่อไฟล์ | หน้าที่และการทำงาน |
| :--- | :--- |
| **`Dockerfile`** | สูตรการสร้าง Docker Image แบบ 3 ขั้นตอน (Multi-Stage Build):<br>• **Stage 1 (Frontend Builder):** คอมไพล์ React + TailwindCSS ให้กลายเป็นไฟล์ HTML, JS, CSS ในโฟลเดอร์ `dist/`<br>• **Stage 2 (Backend Builder):** คอมไพล์ TypeScript ของ Node.js ให้เป็น JavaScript ในโฟลเดอร์ `dist/`<br>• **Stage 3 (Production Runtime):** นำ Alpine Linux มาติดตั้ง Nginx, Supervisord นำไฟล์ผลลัพธ์จาก Stage 1 และ 2 มารวมกัน แล้วเตรียมรัน |
| **`docker-compose.yaml`** | ไฟล์ควบคุมการเปิดใช้งาน Container กำหนดชื่อคอนเทนเนอร์ `dg-floorplan-web`, แมปพอร์ต `8085:80`, ส่งตัวแปร Environment Variables, ผูก Volume โฟลเดอร์ `data`, เชื่อมต่อ Network `dg_ims-internal` และตั้งระบบ Healthcheck ตรวจสอบความพร้อม |
| **`nginx.conf`** | คอนฟิกของเว็บเซิร์ฟเวอร์ Nginx ภายใน Container ทำหน้าที่เป็น Reverse Proxy แจกจ่ายไฟล์หน้าเว็บ และส่งต่อคำขอ `/api/` กับ `/ws/` ไปยัง Node.js พร้อมตั้งค่า `Upgrade $http_upgrade` เพื่อรองรับ WebSocket แบบ Real-time |
| **`supervisord.conf`** | ไฟล์คอนฟิกของ Supervisord มีหน้าที่สั่งเปิดและเฝ้าดู 2 โปรแกรมพร้อมกันในคอนเทนเนอร์ คือ Nginx และ Node.js หากโปรแกรมใดเกิดดับกะทันหัน Supervisord จะสั่งสตาร์ทใหม่ให้อัตโนมัติ |
| **`.dockerignore`** | รายชื่อไฟล์ที่ไม่ให้ Docker ดึงเข้าไปขณะบิลด์ เช่น `node_modules`, `.git`, `dist` เพื่อให้การสร้าง Image รวดเร็วและขนาดเล็กที่สุด |
| **`.env`** | ไฟล์เก็บค่าคอนฟิกหลัก เช่น IP ของฐานข้อมูล, รหัสผ่าน, พอร์ตใช้งาน (`PORT=8085`) |

---

## 3. ขั้นตอนการติดตั้งและเปิดใช้งานระบบด้วย Docker (อย่างละเอียด)

### แผนภาพสรุปลำดับขั้นตอน (Docker Setup Roadmap)
```
[ 3.0 ตรวจสอบเครื่อง ] ➔ เช็คว่าเปิด Virtualization ใน Task Manager แล้วหรือยัง
       │
       ▼
[ 3.1 ติดตั้ง Docker Desktop ] ➔ ดาวน์โหลดตัวติดตั้ง ติ๊กใช้ WSL 2 ติดตั้งแล้ว Restart เครื่อง
       │
       ▼
[ 3.2 สร้าง Network ] ➔ รันคำสั่ง docker network create dg_ims-internal
       │
       ▼
[ 3.3 ตั้งค่า .env ] ➔ กรอกค่าเชื่อมต่อ Database (ใส่ host.docker.internal หรือ IP โรงงาน)
       │
       ▼
[ 3.4 เตรียม Database ] ➔ สร้าง view_only_db และรัน SQL สร้างตาราง machine_event ใน pgAdmin 4
       │
       ▼
[ 3.5 สั่งรันระบบ ] ➔ รันคำสั่ง docker compose up -d --build
       │
       ▼
[ 3.6 ตรวจสอบผลลัพธ์ ] ➔ ดูสถานะใน Docker Desktop และเปิดเว็บ http://localhost:8085
       │
       ▼
[ 3.7 ทดสอบ Real-time ] ➔ ยิง SQL เปลี่ยนสถานะเครื่องจักรใน pgAdmin และดูการเปลี่ยนสีสดๆ
```

---

### 3.0 ตรวจสอบความพร้อมของเครื่องก่อนเริ่มติดตั้ง

Docker จำเป็นต้องใช้ความสามารถในการจำลองระบบเสมือน (Virtualization) ของซีพียู:

1. กดปุ่ม `Ctrl + Shift + Esc` เพื่อเปิดหน้าต่าง **Task Manager** บน Windows
2. คลิกที่แท็บ **Performance** ➔ เลือกหัวข้อ **CPU**
3. ดูที่มุมขวาล่าง จะต้องมีข้อความแสดงว่า:
   ```text
   Virtualization: Enabled
   ```
   *(หากขึ้นว่า Disabled ให้เข้าไปเปิดใช้งาน Intel Virtualization Technology (VT-x) หรือ AMD-V ในหน้า BIOS ของเมนบอร์ดก่อน)*

---

### 3.1 ติดตั้ง Docker Desktop บน Windows (แบบทีละคลิก)

1. **ดาวน์โหลดโปรแกรม:**
   - เข้าเว็บ: [https://www.docker.com/products/docker-desktop/](https://www.docker.com/products/docker-desktop/)
   - คลิกปุ่ม **"Download for Windows"** (ขนาดไฟล์ประมาณ 500–600 MB)
   - จะได้ไฟล์ติดตั้งชื่อ `Docker Desktop Installer.exe`

2. **ขั้นตอนการติดตั้งทีละหน้าต่าง:**
   - ดับเบิลคลิกไฟล์ `Docker Desktop Installer.exe`
   - ในหน้าต่าง Configuration:
     - ตรวจสอบให้แน่ใจว่าได้ติ๊กถูกที่ช่อง `[x] Use WSL 2 instead of Hyper-V (recommended)`
     - ติ๊กถูกที่ช่อง `[x] Add shortcut to desktop`
   - คลิกปุ่ม **OK** เพื่อเริ่มการติดตั้ง
   - รอระบบแตกไฟล์และติดตั้งประมาณ 3–5 นาที
   - เมื่อขึ้นหน้าต่าง **Installation succeeded** ให้คลิกปุ่ม **Close and restart** เพื่อรีสตาร์ทคอมพิวเตอร์ 1 ครั้ง

3. **เปิดใช้งาน Docker Desktop ครั้งแรก:**
   - หลังคอมพิวเตอร์เปิดขึ้นมา ดับเบิลคลิกที่ไอคอน **Docker Desktop** บนหน้าจอ Desktop
   - หน้าต่าง **Docker Subscription Service Agreement:** คลิกปุ่ม **Accept**
   - หน้าต่าง **Welcome / Sign in:** **ไม่ต้องล็อกอิน** ให้คลิกปุ่มด้านล่างสุดที่เขียนว่า **"Continue without signing in"**
   - หน้าต่าง Survey สั้นๆ ให้คลิกปุ่ม **Skip**
   - **จุดสังเกตสำคัญ:** มองที่มุมล่างซ้ายของหน้าต่าง Docker Desktop (หรือไอคอนปลาวาฬที่มุมขวาล่างของ Taskbar Windows) ต้องขึ้น **แถบสีเขียว** และมีข้อความว่า:
     ```text
     Engine running
     ```
     ถ้าขึ้นตามนี้ แสดงว่า Docker ในเครื่องพร้อมทำงาน 100% แล้ว

4. **ตรวจสอบความถูกต้องผ่าน PowerShell:**
   - เปิด PowerShell แล้วพิมพ์คำสั่ง:
     ```powershell
     docker --version
     docker compose version
     ```
     *ผลลัพธ์ที่ถูกต้อง:* ต้องแสดงเวอร์ชัน เช่น `Docker version 27.x.x` และ `Docker Compose version v2.x.x`

---

### 3.2 การสร้าง Docker Network สำหรับโปรเจกต์

ในไฟล์ `docker-compose.yaml` มีการกำหนดให้คอนเทนเนอร์เชื่อมต่อกับ Network ภายในชื่อ `dg_ims-internal` ซึ่งหากเป็นเครื่องใหม่ที่เพิ่งลง Docker ครั้งแรก จะต้องสร้าง Network นี้ขึ้นมาก่อน:

1. เปิดหน้าต่าง PowerShell
2. พิมพ์คำสั่งนี้แล้วกด Enter:
   ```powershell
   docker network create dg_ims-internal
   ```
3. ตรวจสอบว่า Network ถูกสร้างเรียบร้อยแล้ว:
   ```powershell
   docker network ls
   ```
   จะต้องมีชื่อ `dg_ims-internal` ปรากฏอยู่ในตาราง  

---

### 3.3 การตั้งค่าการเชื่อมต่อ Database ในไฟล์ `.env` (กฎสำคัญของ Docker)

> [!IMPORTANT]
> **กฎเหล็กของ Docker ที่ผู้รับช่วงต่อต้องจำให้ขึ้นใจ:**  
> เมื่อโปรแกรมทำงานอยู่ภายใน Docker Container คำว่า **`localhost` หรือ `127.0.0.1` จะหมายถึงตัวคอนเทนเนอร์เอง** ไม่ใช่เครื่อง Windows ของคุณ!  
> ดังนั้นหากฐานข้อมูล PostgreSQL ติดตั้งอยู่บนเครื่อง Windows ตัวเอง **ห้ามใส่ `PGHOST=localhost` เด็ดขาด** เพราะคอนเทนเนอร์จะมองไม่เห็น ให้ใส่เป็น **`PGHOST=host.docker.internal`** แทน

#### วิธีสร้างไฟล์ `.env`:
1. เข้าไปที่โฟลเดอร์โปรเจกต์ `C:\DG\floorplan-web-standalone`
2. คัดลอกไฟล์ `.env.example` มาสร้างเป็นไฟล์ชื่อ `.env`  
   *(สามารถใช้คำสั่ง PowerShell: `Copy-Item .env.example .env`)*
3. เปิดไฟล์ `.env` ด้วย **Notepad** หรือ **VS Code** แล้วเลือกตั้งค่าตามกรณีของคุณ:

---

#### กรณีที่ 1: Database ติดตั้งอยู่บนเครื่องตัวเอง (Local PostgreSQL บน Windows)
หากคุณติดตั้ง PostgreSQL ลงบนเครื่อง Windows โดยตรง (พอร์ตมาตรฐาน 5432):
```env
# พอร์ตหน้าเว็บสำหรับเปิดเข้าใช้งาน
PORT=8085

# เชื่อมต่อ Database บนเครื่องตัวเอง (ต้องใช้ host.docker.internal เท่านั้น)
PGHOST=host.docker.internal
PGPORT=5432
PGDATABASE=view_only_db
PGUSER=postgres
PGPASSWORD=admin1234

# ฐานข้อมูลเครื่องเจาะ CNC Drilling
DRILL_DB_HOST=host.docker.internal
DRILL_DB_PORT=5432
DRILL_DB_PASSWORD=admin1234

BROADCAST_INTERVAL_MS=5000
STALENESS_THRESHOLD_MINUTES=15
```

---

#### กรณีที่ 2: Database อยู่บน Server จริงของโรงงาน (Production Server)
หากระบบต้องชี้ไปยังเซิร์ฟเวอร์โรงงานจริง ให้ใส่ IP ของเครื่อง Server นั้นได้โดยตรง:
```env
PORT=8085

# ชี้ไปยัง IP จริงของ Server โรงงาน
PGHOST=192.168.1.150
PGPORT=5432
PGDATABASE=view_only_db
PGUSER=postgres
PGPASSWORD=ใส่รหัสผ่านจริงตรงนี้

DRILL_DB_HOST=192.168.1.150
DRILL_DB_PORT=5432
DRILL_DB_PASSWORD=ใส่รหัสผ่านจริงตรงนี้

BROADCAST_INTERVAL_MS=5000
STALENESS_THRESHOLD_MINUTES=15
```

---

#### กรณีที่ 3: Database รันเป็น Docker Container อีกตัวหนึ่งในเครื่อง (เช่น `timescaledb555`)
หากคุณมี Container ฐานข้อมูลรันอยู่บน Network `dg_ims-internal` เดียวกัน (เช่น ชื่อคอนเทนเนอร์ `timescaledb555`):
```env
PORT=8085

# ชี้ผ่านชื่อ Container บน Network วงเดียวกัน
PGHOST=timescaledb555
PGPORT=5432
PGDATABASE=view_only_db
PGUSER=postgres
PGPASSWORD=admin1234

DRILL_DB_HOST=timescaledb555
DRILL_DB_PORT=5432
DRILL_DB_PASSWORD=admin1234

BROADCAST_INTERVAL_MS=5000
STALENESS_THRESHOLD_MINUTES=15
```

---

### 3.4 การสร้าง Database และตารางข้อมูลจำลองผ่าน pgAdmin 4

ก่อนเปิดใช้งานระบบ ต้องตรวจสอบให้แน่ใจว่าในฐานข้อมูลมีตารางและข้อมูลสำหรับทดสอบเรียบร้อยแล้ว:

1. เปิดโปรแกรม **pgAdmin 4**
2. เชื่อมต่อเข้าไปที่ Server แล้วคลิกขวาที่ **Databases** ➔ **Create** ➔ **Database...**
   - ตั้งชื่อ: `view_only_db`
   - คลิก **Save**
3. คลิกที่ฐานข้อมูล `view_only_db` ➔ เปิดเมนู **Tools** ➔ **Query Tool**
4. คัดลอกคำสั่ง SQL ด้านล่างนี้ไปวาง แล้วกด Execute (ปุ่ม Play หรือกด **F5**):

```sql
-- สร้างตารางเก็บสถานะเครื่องจักร
CREATE TABLE IF NOT EXISTS public.machine_event (
    id BIGSERIAL PRIMARY KEY,
    message_id UUID DEFAULT gen_random_uuid(),
    equipment_id VARCHAR(100) NOT NULL,
    message_type VARCHAR(20) DEFAULT 'status',
    event_type VARCHAR(100),
    event_code VARCHAR(50),
    event_message TEXT,
    event_time TIMESTAMPTZ DEFAULT NOW(),
    sent_time TIMESTAMPTZ DEFAULT NOW(),
    received_at TIMESTAMPTZ DEFAULT NOW(),
    source VARCHAR(100),
    source_file VARCHAR(255),
    magazine_no VARCHAR(50),
    spindle VARCHAR(50),
    raw_item_code VARCHAR(20)
);

CREATE INDEX IF NOT EXISTS ix_machine_event_equipment_time ON public.machine_event (equipment_id, event_time DESC);

-- ใส่ข้อมูลจำลองสถานะเครื่องเจาะ DRL001 ถึง DRL007
INSERT INTO public.machine_event (equipment_id, event_type, event_code, event_message, spindle, event_time)
VALUES 
('DRL001-M', 'RUN', '0101', '[START]: Program TEST_01.tlp running', 'SPINDLE_MAIN_1', NOW()),
('DRL002-M', 'RUN', '0109', 'Running at [Rpm]: 180.0k [Feed]: 4.5', 'SPINDLE_MAIN_1', NOW()),
('DRL003-M', 'RUN', '0112', 'Cycle Start at hole: 12500', 'SPINDLE_MAIN_1', NOW()),
('DRL004-M', 'ALARM', '0408', 'BIT BROKEN on Spindle 1', 'SPINDLE_MAIN_1', NOW()),
('DRL005-M', 'ALARM', '0417', 'Tool Broken at hole: 4500', 'SPINDLE_MAIN_1', NOW()),
('DRL006-M', 'TOOL_CHANGE', '0110', 'ATC T01M01 Tool Change', 'SPINDLE_MAIN_1', NOW()),
('DRL007-M', 'STOP', '0108', 'Machine Standby waiting for next lot', 'SPINDLE_MAIN_1', NOW());
```
5. ตรวจสอบที่แท็บ Messages ด้านล่าง ต้องขึ้นข้อความว่า `Query returned successfully`.

---

### 3.5 การสั่งบิลด์และเปิดรันระบบ (Build & Run)

1. เปิด PowerShell แล้วเข้าไปที่โฟลเดอร์โปรเจกต์:
   ```powershell
   cd C:\DG\floorplan-web-standalone
   ```
2. สั่งบิลด์และเปิด Container ในโหมด Background:
   ```powershell
   docker compose up -d --build
   ```
3. สังเกตการทำงาน:
   - Docker จะเริ่มดาวน์โหลด Base image `node:20-alpine`
   - รัน npm build ให้ทั้ง Frontend และ Backend
   - รวบรวมไฟล์ใส่ Nginx และ Supervisord
   - บรรทัดสุดท้ายจะขึ้นว่า:
     ```text
     [+] Running 1/1
      ✔ Container dg-floorplan-web  Started
     ```

---

### 3.6 ตรวจสอบสถานะการทำงานผ่าน Docker Desktop และเบราว์เซอร์

1. **ตรวจสอบในโปรแกรม Docker Desktop:**
   - เปิดหน้าต่าง Docker Desktop ➔ ไปที่เมนู **Containers** ทางซ้าย
   - คุณจะเห็นแถวชื่อ `dg-floorplan-web`
   - สถานะต้องเป็น **ไอคอนจุดสีเขียว (Running)** และมีคำว่า **`(healthy)`** อยู่ข้างๆ
   - ที่คอลัมน์ Port จะขึ้น `0.0.0.0:8085->80/tcp`

2. **ตรวจสอบ REST API ผ่านเบราว์เซอร์:**
   - เปิดเบราว์เซอร์ไปที่: `http://localhost:8085/api/health`
   - ต้องได้ข้อความ JSON ตอบกลับมาว่า:
     ```json
     {"status":"ok","uptime":...,"database":"connected"}
     ```

3. **เข้าใช้งานหน้าเว็บผังโรงงาน:**
   - เปิดเบราว์เซอร์ไปที่: **`http://localhost:8085`**
   - **เช็กลิสต์ความสมบูรณ์ 5 จุด:**
     - [x] แปลนผังโรงงาน 2D Vector พร้อมการ์ดเครื่องจักรแสดงขึ้นมาครบถ้วน
     - [x] มุมขวาบนขึ้นไฟสีเขียว `CONNECTED`
     - [x] แถบสีดำด้านล่างสุดขึ้น `TimescaleDB  ⚡ Stream: 5.0s`
     - [x] เครื่องเจาะ `DRL001-M` แสดงเป็นการ์ด **สีเขียว (RUN)**
     - [x] เครื่องเจาะ `DRL004-M` และ `DRL005-M` แสดงเป็นการ์ด **สีแดงทึบ ไม่กะพริบ (ALARM)**

---

### 3.7 ทดสอบการรับส่งข้อมูลแบบ Real-time

1. เปิดหน้าเว็บ `http://localhost:8085` วางคู่กับหน้าต่าง pgAdmin 4
2. ใน pgAdmin ให้เปิด Query Tool แล้วรันคำสั่ง SQL นี้เพื่อสั่งให้เครื่อง `DRL001-M` ติดสถานะ ALARM:
   ```sql
   INSERT INTO public.machine_event (equipment_id, event_type, event_code, event_message, spindle, event_time)
   VALUES ('DRL001-M', 'ALARM', '0408', 'Emergency Drill Fault', 'SPINDLE_MAIN_1', NOW());
   ```
3. กดปุ่ม Execute (F5)
4. **สิ่งที่ต้องเห็นบนหน้าจอเว็บ:** ภายในเวลา 5 วินาที การ์ดเครื่อง `DRL001-M` บนหน้าเว็บจะเปลี่ยนเป็น **สีแดง (ALARM)** ทันทีโดยไม่ต้องกดรีเฟรชหน้าจอ (F5)

---

## 4. คำสั่งจัดการ Docker ในชีวิตประจำวัน (Daily Operations)

เปิด PowerShell ในโฟลเดอร์ `C:\DG\floorplan-web-standalone`:

* **ดูสถานะ Container ปัจจุบัน:**
  ```powershell
  docker compose ps
  ```
* **ดูข้อความ Log การทำงานแบบสดๆ:**
  ```powershell
  docker compose logs -f floorplan-web
  ```
* **หยุดการทำงานของ Container:**
  ```powershell
  docker compose down
  ```
* **สั่งรีสตาร์ท Container ใหม่:**
  ```powershell
  docker compose restart
  ```
* **บิลด์ Container ใหม่ (ทำเมื่อมีการแก้โค้ดหรือเปลี่ยนคอนฟิก):**
  ```powershell
  docker compose up -d --build
  ```
* **มุดเข้าไปพิมพ์คำสั่งภายใน Container (Shell Access):**
  ```powershell
  docker exec -it dg-floorplan-web sh
  ```

---

## 5. การแก้ปัญหาที่พบบ่อยของ Docker (Troubleshooting)

### 5.1 Error: `network dg_ims-internal declared as external, but could not be found`
* **สาเหตุ:** ยังไม่ได้สร้าง Network ของ Docker ชื่อ `dg_ims-internal`
* **วิธีแก้:** รันคำสั่งนี้ใน PowerShell 1 ครั้ง:
  ```powershell
  docker network create dg_ims-internal
  ```

---

### 5.2 Error: `Ports are not available: exposing port TCP 0.0.0.0:8085: bind: address already in use`
* **สาเหตุ:** พอร์ต 8085 ถูกโปรแกรมอื่นบน Windows ใช้งานอยู่ หรือมี Container เก่าค้างอยู่
* **วิธีแก้:**
  1. เปิดไฟล์ `.env` แล้วเปลี่ยนพอร์ตเป็นเลขอื่น เช่น:
     ```env
     PORT=8086
     ```
  2. สั่งรัน `docker compose up -d` ใหม่อีกครั้ง แล้วเข้าใช้งานผ่าน `http://localhost:8086`

---

### 5.3 หน้าเว็บขึ้นไฟสีแดง DISCONNECTED หรือ Backend ต่อ Database ไม่ติด (ECONNREFUSED)
* **สาเหตุ:** คอนเทนเนอร์มองไม่เห็น Database โดยสาเหตุ 90% เกิดจากการใส่ `PGHOST=localhost` ในไฟล์ `.env`
* **วิธีแก้:**
  1. ถ้า Database อยู่ในเครื่องตัวเอง (Windows) ให้แก้ในไฟล์ `.env` เป็น:
     ```env
     PGHOST=host.docker.internal
     DRILL_DB_HOST=host.docker.internal
     ```
  2. ตรวจสอบว่าโปรแกรม PostgreSQL ในเครื่อง Windows เปิดทำงานอยู่ (ใน `services.msc` ชื่อ `postgresql-x64-XX` ต้องขึ้น Running)
  3. สั่งรีสตาร์ทคอนเทนเนอร์:
     ```powershell
     docker compose restart
     ```

---

### 5.4 ข้อมูลตำแหน่งเครื่องจักรที่จัดวาง (Dev Edit) จะหายไหมเมื่อลบ Container?
* **คำตอบ:** **ไม่หายแน่นอน** เพราะใน `docker-compose.yaml` ได้ทำการเชื่อมต่อ Volume:
  ```yaml
  volumes:
    - ./backend/data:/app/data
  ```
  เมื่อคุณกดปุ่ม **SAVE LAYOUT** บนหน้าเว็บ ไฟล์ `custom_fleet.json` จะถูกเขียนลงในโฟลเดอร์ `backend/data/` บนเครื่องจริงของคุณทันที แม้จะลบคอนเทนเนอร์ทิ้ง หรือสั่ง `docker compose down` แล้วเปิดใหม่ ข้อมูลตำแหน่งเครื่องจักรทั้งหมดก็จะยังคงอยู่ครบถ้วน

---

## 6. การเปิดให้เครื่องอื่นในวงแลนเข้าใช้งาน (LAN & SCADA Client Access)

หากต้องการนำแท็บเล็ต, สมาร์ทโฟน หรือคอมพิวเตอร์เครื่องอื่นในวง Wi-Fi / LAN ของโรงงานมาเปิดดูผังโรงงาน:

1. **เปิดพอร์ต 8085 บน Windows Firewall ของเครื่องเซิร์ฟเวอร์:**  
   เปิด PowerShell ในโหมด Administrator แล้ววางคำสั่งนี้:
   ```powershell
   New-NetFirewallRule -DisplayName "IMS Floorplan Web Docker" -Direction Inbound -Protocol TCP -LocalPort 8085 -Action Allow
   ```

2. **ดูหมายเลข IP ของเครื่องเซิร์ฟเวอร์:**  
   ใน PowerShell พิมพ์:
   ```powershell
   ipconfig
   ```
   ดูที่หัวข้อ `IPv4 Address` เช่น `192.168.1.50`

3. **เข้าใช้งานจากเครื่องลูกข่าย:**  
   เปิดเบราว์เซอร์ (Chrome, Safari, Edge) บนแท็บเล็ตหรือคอมเครื่องอื่น แล้วพิมพ์ URL:
   ```text
   http://192.168.1.50:8085
   ```
   คุณจะสามารถดูผังโรงงานและสถานะเครื่องจักรแบบสดๆ ผ่านจอสัมผัสหรือคอมพิวเตอร์เครื่องอื่นได้ทันที!
