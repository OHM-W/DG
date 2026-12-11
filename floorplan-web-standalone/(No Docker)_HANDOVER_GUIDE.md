# คู่มือการส่งมอบงานและติดตั้งระบบ (IMS Floorplan-Web Standalone)

> **สำหรับ:** ผู้ดูแลระบบและนักพัฒนาที่รับช่วงต่อโครงการ  
> **เนื้อหาครอบคลุม:**  
> 1. หน้าที่ของทุกไฟล์ในโปรเจกต์ (Backend และ Frontend)  
> 2. ขั้นตอนติดตั้งและเชื่อมต่อ Database แบบไม่ใช้ Docker (Bare-Metal Setup)  
> 3. วิธีการเพิ่มเครื่องจักร แก้ไขตำแหน่งบนผัง ปรับจูนระบบ และการแก้ปัญหาที่พบบ่อย  

---

## สารบัญ
1. [ภาพรวมระบบและการไหลของข้อมูล (System Architecture)](#1-ภาพรวมระบบและการไหลของข้อมูล-system-architecture)
2. [หน้าที่ของแต่ละไฟล์ในโปรเจกต์ (File-by-File Breakdown)](#2-หน้าที่ของแต่ละไฟล์ในโปรเจกต์-file-by-file-breakdown)
   - [2.1 ไฟล์หลักที่ Root Directory](#21-ไฟล์หลักที่-root-directory)
   - [2.2 ฝั่ง Backend (Node.js + Express + WebSocket)](#22-ฝั่ง-backend-nodejs--express--websocket)
   - [2.3 ฝั่ง Frontend (React 18 + Vite + TailwindCSS)](#23-ฝั่ง-frontend-react-18--vite--tailwindcss)
3. [ขั้นตอนการติดตั้งและเชื่อมต่อ Database แบบไม่ใช้ Docker (อย่างละเอียด)](#3-ขั้นตอนการติดตั้งและเชื่อมต่อ-database-แบบไม่ใช้-docker-อย่างละเอียด)
   - [3.0 การเตรียมความพร้อมของเครื่องก่อนเริ่มติดตั้ง](#30-การเตรียมความพร้อมของเครื่องก่อนเริ่มติดตั้ง)
   - [3.1 ติดตั้ง Node.js v20 หรือ v22 LTS (แบบทีละคลิก)](#31-ติดตั้ง-nodejs-v20-หรือ-v22-lts-แบบทีละคลิก)
   - [3.2 ติดตั้ง PostgreSQL และ pgAdmin 4 (แบบทีละคลิก)](#32-ติดตั้ง-postgresql-และ-pgadmin-4-แบบทีละคลิก)
   - [3.3 สร้าง Database และรัน SQL สร้างตารางข้อมูลจำลองผ่าน pgAdmin 4](#33-สร้าง-database-และรัน-sql-สร้างตารางข้อมูลจำลองผ่าน-pgadmin-4)
   - [3.4 ตั้งค่าการเชื่อมต่อ (.env และ databases.json)](#34-ตั้งค่าการเชื่อมต่อ-env-และ-databasesjson)
     - [3.4.1 วิธีตั้งค่าในไฟล์ .env (แนะนำ)](#341-วิธีตั้งค่าในไฟล์-env-แนะนำ)
     - [3.4.2 การตั้งค่าผ่านไฟล์ databases.json โดยตรง](#342-การตั้งค่าผ่านไฟล์-databasesjson-โดยตรง)
     - [3.4.3 สิ่งที่ต้องตรวจเช็คเมื่อต่อกับ Server โรงงานจริง (Firewall & Config)](#343-สิ่งที่ต้องตรวจเช็คเมื่อต่อกับ-server-โรงงานจริง-firewall--config)
   - [3.5 ติดตั้งไลบรารีของโปรเจกต์ (Install Dependencies)](#35-ติดตั้งไลบรารีของโปรเจกต์-install-dependencies)
   - [3.6 เปิดรันระบบ (Starting Backend & Frontend)](#36-เปิดรันระบบ-starting-backend--frontend)
   - [3.7 ตรวจสอบการทำงานผ่านเบราว์เซอร์ และทดสอบความ Real-time](#37-ตรวจสอบการทำงานผ่านเบราว์เซอร์-และทดสอบความ-real-time)
   - [3.8 วิธีปิดระบบและการเปิดใช้งานในวันถัดไป](#38-วิธีปิดระบบและการเปิดใช้งานในวันถัดไป)
4. [การบำรุงรักษาและปรับแต่งระบบ (Operation & Maintenance)](#4-การบำรุงรักษาและปรับแต่งระบบ-operation--maintenance)
   - [4.1 วิธีเพิ่มหรือย้ายตำแหน่งเครื่องจักรบนผัง](#41-วิธีเพิ่มหรือย้ายตำแหน่งเครื่องจักรบนผัง)
   - [4.2 การสลับชั้น (1F–4F) และการเพิ่มเครื่องในชั้นใหม่](#42-การสลับชั้น-1f4f-และการเพิ่มเครื่องในชั้นใหม่)
   - [4.3 การปรับรอบเวลาดึงข้อมูล (Polling Interval)](#43-การปรับรอบเวลาดึงข้อมูล-polling-interval)
5. [การแก้ปัญหาที่พบบ่อย (Troubleshooting)](#5-การแก้ปัญหาที่พบบ่อย-troubleshooting)

---

## 1. ภาพรวมระบบและการไหลของข้อมูล (System Architecture)

ระบบนี้เป็นเว็บแสดงผลผังโรงงานแบบ 2D Vector SCADA Digital Twin ใช้ติดตามสถานะเครื่องจักรในไลน์ผลิต (เครื่องเจาะ Drilling CNC, Routing ฯลฯ) แบบ Real-time ตามมาตรฐานสี ISA-101

### การไหลของข้อมูล (Data Flow):
```
[ ฐานข้อมูล PostgreSQL / TimescaleDB ]
   │
   │ (Backend ยิง SQL Query ดึง Telemetry ล่าสุดทุก 5 วินาที)
   ▼
[ Node.js Backend Server (Port 8000) ]
   ├── REST API: /api/health, /api/layout, /api/snapshot
   └── WebSocket Broadcaster: ws://localhost:8000/ws/ldi
         │
         │ (Push ข้อมูล JSON ผ่าน WebSocket ทันทีที่ดึงข้อมูลรอบใหม่เสร็จ)
         ▼
[ React Frontend Browser (Port 5173 หรือ 8085) ]
   ├── แสดงผังโรงงาน SVG รองรับ Pan / Zoom
   ├── กล่องเครื่องจักร (MachineNode) เปลี่ยนสีตามสถานะ:
   │   • RUN   (เขียว #10B981) - เครื่องกำลังทำงาน
   │   • IDLE  (เหลืองส้ม #F59E0B) - เครื่องเปิดสแตนด์บายรอชิ้นงาน
   │   • ALARM (แดงทึบ #EF4444) - เครื่องติด Alarm มีข้อผิดพลาด (สีแดงนิ่ง ไม่กะพริบ)
   │   • STOP  (ฟ้า #06B6D4) - หยุดทำงาน / กำลังเปลี่ยนทูล (Tool Change)
   │   • OFF   (เทา #64748B) - ปิดเครื่อง / ไม่มีสัญญาณเกินเกณฑ์
   └── แถบสรุปสถานะด้านบน (TopBar) และแผงแจ้งเตือนด่วน (AlarmPanel)
```

---

## 2. หน้าที่ของแต่ละไฟล์ในโปรเจกต์ (File-by-File Breakdown)

สรุปหน้าที่ของแต่ละไฟล์ในโฟลเดอร์โปรเจกต์ เพื่อให้ผู้รับช่วงต่อแก้ไขหรือเพิ่มฟังก์ชันได้ถูกจุด:

### 2.1 ไฟล์หลักที่ Root Directory (`floorplan-web-standalone/`)

| ชื่อไฟล์ | หน้าที่และการทำงาน |
| :--- | :--- |
| **`.env`** | เก็บค่า Environment Variables ของระบบ เช่น Port, IP Database, User, Password และรอบเวลา Broadcast (`BROADCAST_INTERVAL_MS=5000`) |
| **`.env.example`** | ไฟล์ตัวอย่างการตั้งค่า `.env` สำหรับคัดลอกไปสร้างไฟล์ `.env` จริง |
| **`.dockerignore`** | รายการไฟล์และโฟลเดอร์ที่ไม่ต้องการให้คัดลอกเข้าไปใน Docker Image |
| **`Dockerfile`** | สคริปต์ Dockerfile สำหรับ build แบบ Multi-stage (Build React + Node.js แล้วรันผ่าน Nginx และ Supervisord) |
| **`docker-compose.yaml`** | ไฟล์คอนฟิกรันระบบด้วย Docker Compose คำสั่งเดียว |
| **`nginx.conf`** | คอนฟิก Reverse Proxy สำหรับ Nginx (แจกไฟล์เว็บหน้าบ้าน และส่งต่อ `/api/` กับ `/ws/` ไปยัง Node.js) |
| **`supervisord.conf`** | คอนฟิก Supervisord สำหรับจัดการ process ให้ Nginx และ Node.js ทำงานร่วมกันใน container |
| **`README.md`** | เอกสารสรุปโครงการและวิธีเริ่มใช้งานฉบับย่อ |
| **`DOCKER_HANDOVER_GUIDE.md`** | คู่มือส่งมอบงานและขั้นตอนติดตั้งระบบด้วย Docker Desktop แบบจับมือทำทีละคลิก |
| **`ZERO_DOCKER_HANDOVER_GUIDE.md`** | **(ไฟล์นี้)** คู่มืออธิบายโค้ดและขั้นตอนการติดตั้งแบบไม่ใช้ Docker |

---

### 2.2 ฝั่ง Backend (`backend/`)

#### โฟลเดอร์และไฟล์คอนฟิก (`backend/`)
* **`backend/package.json`**: ระบุ Dependencies ของฝั่ง Backend เช่น `express` (Web API), `ws` (WebSocket), `pg` (PostgreSQL Client), `dotenv`, `tsx`
* **`backend/tsconfig.json`**: คอนฟิก TypeScript สำหรับ Node.js ให้รันแบบ ES Modules (ESM)

#### ซอร์สโค้ดหลัก (`backend/src/`)
* **`backend/src/server.ts`**:
  * ไฟล์หลัก (Entrypoint) สำหรับเริ่มการทำงานของเซิร์ฟเวอร์ Backend
  * สร้าง Express App, ตั้งค่า CORS, กำหนด Route สำหรับ `/api/health`, `/api/layout`, `/api/telemetry`
  * สร้าง WebSocket Server ที่ Path `/ws/ldi`
  * สั่งเชื่อมต่อ Database และเริ่ม background polling loop (Broadcaster)
* **`backend/src/config.ts`**: อ่านค่าจาก `.env` แล้วส่งออกเป็น Object `config` ไปใช้งานในไฟล์อื่น
* **`backend/src/db.ts`**: จัดการ Connection Pool สำหรับฐานข้อมูลหลัก พร้อมระบบ retry อัตโนมัติหากฐานข้อมูลยังไม่พร้อม
* **`backend/src/multiDb.ts`**: จัดการ Connection Pool เชื่อมต่อหลายฐานข้อมูลพร้อมกัน โดยอ่านคอนฟิกจาก `data/databases.json`
* **`backend/src/broadcaster.ts`**:
  * Background Polling Loop ที่คอย Query ดึงข้อมูลจากทุกฐานข้อมูลตามรอบเวลา (เช่น ทุก 5 วินาที)
  * รวบรวมสถานะเครื่องจักร แปลงเป็น JSON แล้ว broadcast ส่งให้เบราว์เซอร์ทุกเครื่องที่ต่อ WebSocket อยู่
* **`backend/src/types.ts`**: ประกาศ Interface และ Data Types (เช่น `LdiMachine`, `MachineCustomDef`, `DbConfig`)

#### API Routes (`backend/src/routes/`)
* **`backend/src/routes/health.ts`**: Endpoint `GET /api/health` สำหรับตรวจเช็คสถานะเซิร์ฟเวอร์, การใช้ Memory, Uptime และสถานะการเชื่อมต่อ Database
* **`backend/src/routes/layout.ts`**:
  * `GET /api/layout`: โหลดพิกัดตำแหน่งเครื่องจักรที่ผู้ใช้จัดวางไว้
  * `POST /api/layout`: บันทึกพิกัดเครื่องจักรลงไฟล์ `custom_fleet.json` เมื่อกดปุ่ม SAVE LAYOUT จากหน้าเว็บ
  * `DELETE /api/layout`: รีเซ็ตพิกัดเครื่องจักรกลับไปใช้ค่าเริ่มต้นจากโค้ด (Default Fleet)
* **`backend/src/routes/telemetry.ts`**: Endpoint `GET /api/snapshot` สำหรับดึงข้อมูล snapshot สถานะล่าสุดของเครื่องจักรแบบครั้งเดียว

#### ข้อมูลและคำสั่ง SQL (`backend/data/`)
* **`backend/data/databases.json`**: รายการฐานข้อมูลภายนอกที่ต้องการเชื่อมต่อ (เช่น เครื่องเจาะ `drill_db`)
* **`backend/data/custom_fleet.json`**: ไฟล์เก็บตำแหน่งพิกัดเครื่องจักรที่ผู้ใช้แก้ไขและกดบันทึกผ่านหน้าเว็บ (สร้างขึ้นอัตโนมัติเมื่อมีการกด Save)
* **`backend/data/queries/machine_event.sql`**: คำสั่ง SQL สำหรับดึงสถานะเครื่องเจาะ CNC Drilling จากตาราง `machine_event` พร้อมถอดรหัส Event Code และสกัดข้อมูล Spindle, Tool, RPM, Feed

---

### 2.3 ฝั่ง Frontend (`frontend/`)

#### โฟลเดอร์และไฟล์คอนฟิก (`frontend/`)
* **`frontend/package.json`**: ระบุ Dependencies ของหน้าเว็บ เช่น `react`, `@panzoom/panzoom` (ระบบเลื่อนและซูมผัง), `lucide-react` (ไอคอน), `tailwindcss`, `vite`
* **`frontend/vite.config.ts`**: ตั้งค่า Vite Dev Server และกำหนด Proxy ส่งต่อคำขอ `/api` และ `/ws` ไปยัง Backend ที่พอร์ต 8000
* **`frontend/tailwind.config.js`**: กำหนดชุดสี SCADA ISA-101 และฟอนต์ JetBrains Mono
* **`frontend/index.html`**: ไฟล์ HTML เริ่มต้น มีการใส่ `<link rel="icon" href="data:,">` เพื่อปิดการแสดงผล Favicon บนแท็บเบราว์เซอร์

#### ผังโรงงานเวกเตอร์ (`frontend/public/`)
* **`frontend/public/floorplan.svg`**: แผนผังชั้น 1F
* **`frontend/public/floorplan_2F.svg`**: แผนผังชั้น 2F
* **`frontend/public/floorplan_3F.svg`**: แผนผังชั้น 3F
* **`frontend/public/floorplan_4F.svg`**: แผนผังชั้น 4F

#### โค้ดหน้าเว็บ (`frontend/src/`)
* **`frontend/src/main.tsx`**: จุด mount แอป React เข้ากับ DOM (`index.html`)
* **`frontend/src/App.tsx`**: Component หลัก ควบคุม State ทั้งหมด (การเลือกชั้น, การคลิกดูเครื่องจักร, และการเปิด/ปิดโหมด Dev Edit)
* **`frontend/src/constants/colors.ts`**:
  * รวมค่ารหัสสีมาตรฐาน SCADA ทั้งหมด:
    * RUN = เขียว (`#10B981`)
    * IDLE = ส้ม (`#F59E0B`)
    * ALARM = **แดงทึบ (`#EF4444`) ไม่กะพริบ**
    * STOP / LOTO = ฟ้า (`#06B6D4`)
    * OFF = เทา (`#64748B`)
* **`frontend/src/constants/fleet_1F.ts` ถึง `fleet_4F.ts`**: รายการเครื่องจักรเริ่มต้น พิกัด x, y ขนาด และมุมกล้องเริ่มต้นของแต่ละชั้น
* **`frontend/src/hooks/useFleetLayout.ts`**: Custom Hook จัดการตำแหน่งเครื่องจักร (โหลดค่าเริ่มต้นจากโค้ด และซิงก์ทับด้วย Layout ที่ผู้ใช้บันทึกไว้)
* **`frontend/src/hooks/useLdiWebSocket.ts`**: Custom Hook จัดการเชื่อมต่อ WebSocket `/ws/ldi` รับข้อมูล telemetry แบบสด พร้อมระบบ Reconnect อัตโนมัติเมื่อหลุด
* **`frontend/src/components/FloorplanSVG.tsx`**: พื้นที่แสดงผังโรงงาน SVG รองรับการ Pan / Zoom และจัดวางการ์ดเครื่องจักรตามพิกัด
* **`frontend/src/components/MachineNode.tsx`**:
  * Component แสดงการ์ดเครื่องจักรแต่ละตัวบนผัง
  * **โหมด Compact:** กล่องสีทึบแสดงรหัสเครื่อง (สำหรับเครื่องเจาะ CNC)
  * **โหมด Standard:** การ์ดพร้อมข้อมูลอุณหภูมิ ความชื้น และ Lot Board
* **`frontend/src/components/TopBar.tsx`**: แถบด้านบน แสดงจำนวนสรุปสถานะเครื่องจักร (Total Fleet, Run, Idle, Alarm, LOTO, Off) และไฟแสดงสถานะการเชื่อมต่อ
* **`frontend/src/components/StatusBar.tsx`**: แถบสถานะด้านล่าง แสดงชื่อ Database, รอบเวลาสตรีม (`Stream: 5.0s`), จำนวนเครื่อง และเวลาอัปเดตล่าสุด
* **`frontend/src/components/FloorSwitcher.tsx`**: ปุ่มสำหรับกดสลับชั้น (1F–4F) ที่มุมขวาล่าง
* **`frontend/src/components/AlarmPanel.tsx`**: แผงแจ้งเตือนรายการเครื่องที่ติด Alarm ที่มุมซ้ายล่าง พร้อมปุ่มคลิกเพื่อเลื่อนและซูมผังไปยังตำแหน่งเครื่องนั้นทันที
* **`frontend/src/components/MachineDetailPopup.tsx`**: หน้าต่าง Modal แสดงรายละเอียดเชิงลึกเมื่อคลิกเลือกเครื่องจักร

---

## 3. ขั้นตอนการติดตั้งและเชื่อมต่อ Database แบบไม่ใช้ Docker (อย่างละเอียด)

ส่วนนี้เขียนขึ้นสำหรับผู้ดูแลระบบหรือโปรแกรมเมอร์ที่เพิ่งรับช่วงต่อ และยังไม่เคยติดตั้งระบบประเภทนี้มาก่อน โดยคุณสามารถทำตามขั้นตอนตั้งแต่ข้อ 3.0 ถึง 3.8 ตามลำดับได้ทันที

### แผนภาพสรุปลำดับขั้นตอน (Installation Roadmap)
```
[ 3.0 เตรียมเครื่อง ] ➔ วางโฟลเดอร์โปรเจกต์ที่ c:\DG\floorplan-web-standalone
       │
       ▼
[ 3.1 ติดตั้ง Node.js ] ➔ โหลดเวอร์ชัน LTS (v20 หรือ v22) กด Next จนเสร็จ เช็คด้วย node -v
       │
       ▼
[ 3.2 ติดตั้ง PostgreSQL ] ➔ โหลด EDB v16 ติ๊ก pgAdmin 4 ตั้งรหัสผ่าน 'admin1234' พอร์ต 5432
       │
       ▼
[ 3.3 สร้าง Database & Mock Data ] ➔ เปิด pgAdmin 4 สร้าง db 'view_only_db' รันคำสั่ง SQL สร้างตาราง
       │
       ▼
[ 3.4 ตั้งค่า .env ] ➔ คัดลอก .env.example มาเป็น .env แล้วตรวจเช็ค IP, User, Password
       │
       ▼
[ 3.5 ติดตั้ง Dependencies ] ➔ สั่ง npm install ทั้งในโฟลเดอร์ backend และ frontend
       │
       ▼
[ 3.6 เปิดรันระบบ ] ➔ เปิด PowerShell 2 หน้าต่าง สั่ง npm run dev (Backend + Frontend)
       │
       ▼
[ 3.7 ตรวจสอบผ่านเบราว์เซอร์ ] ➔ เปิด http://localhost:5173 เช็คสีสถานะ และทดสอบความ Real-time
       │
       ▼
[ 3.8 การปิดและเปิดใช้งานวันถัดไป ] ➔ วิธียกเลิกการทำงาน และคำสั่งเปิดใช้งานในครั้งต่อไป
```

---

### 3.0 การเตรียมความพร้อมของเครื่องก่อนเริ่มติดตั้ง

1. **ตำแหน่งโฟลเดอร์โปรเจกต์:**  
   แนะนำให้วางโฟลเดอร์โปรเจกต์ไว้ที่ไดรฟ์ `C:\` ดังนี้:  
   `C:\DG\floorplan-web-standalone`  
   *(เพื่อป้องกันปัญหา Path ภาษาไทย หรือสเปซบาร์ในชื่อโฟลเดอร์ที่อาจทำให้สคริปต์คอมไพเลอร์มีปัญหา)*

2. **โปรแกรมแก้ไขโค้ด (Code Editor) ที่แนะนำ:**  
   - แนะนำให้ติดตั้ง **VS Code (Visual Studio Code)**: [https://code.visualstudio.com/](https://code.visualstudio.com/) (ฟรี สะดวก มี Terminal ในตัว)
   - หากไม่มี สามารถใช้ **Notepad** ที่ติดมากับ Windows เพื่อเปิดแก้ไฟล์ `.env` ได้เช่นกัน

3. **วิธีเปิดหน้าต่าง Terminal (PowerShell) บน Windows แบบง่ายที่สุด (3 วิธี):**
   - **วิธีที่ 1 (แนะนำที่สุด):** เปิดโฟลเดอร์งานใน File Explorer ➔ คลิกที่ช่องพิมพ์ Path ด้านบน (Address Bar) ➔ พิมพ์ `powershell` แล้วกด `Enter` หน้าต่าง PowerShell จะเปิดขึ้นมาที่โฟลเดอร์นั้นทันที
   - **วิธีที่ 2:** กดปุ่ม `Windows + S` ➔ พิมพ์ค้นหา `PowerShell` ➔ คลิกเปิด Windows PowerShell
   - **วิธีที่ 3 ใน VS Code:** กดปุ่ม `Ctrl + ~` (ปุ่มตัวหนอน) หรือไปที่เมนูบนสุดเลือก `Terminal` ➔ `New Terminal`

> [!TIP]
> **กรณีเจอ Error เรื่องสิทธิ์การรันสคริปต์บน Windows:**  
> หากเปิด PowerShell แล้วรันคำสั่งมีข้อความสีแดงขึ้นว่า `...cannot be loaded because running scripts is disabled on this system`  
> ให้พิมพ์คำสั่งนี้ใน PowerShell แล้วกด Enter:
> ```powershell
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
> ```

---

### 3.1 ติดตั้ง Node.js v20 หรือ v22 LTS (แบบทีละคลิก)

Node.js คือตัวรันเอนจินของ JavaScript/TypeScript ที่ใช้รันเซิร์ฟเวอร์ Backend และใช้คอมไพล์โค้ดหน้าเว็บ Frontend

1. **ดาวน์โหลดโปรแกรม:**
   - เข้าเว็บ: [https://nodejs.org/](https://nodejs.org/)
   - **จุดสังเกต:** บนหน้าเว็บจะมีปุ่มใหญ่ 2 ปุ่ม ให้คลิกปุ่มฝั่งซ้ายที่เขียนว่า **"LTS (Recommended For Most Users)"** (เช่น เวอร์ชัน `20.x.x` หรือ `22.x.x`)
   - เบราว์เซอร์จะดาวน์โหลดไฟล์ติดตั้งนามสกุล `.msi` (เช่น `node-v20.18.0-x64.msi`)

2. **ขั้นตอนการติดตั้งทีละหน้าต่าง:**
   - ดับเบิลคลิกไฟล์ `.msi` ที่ดาวน์โหลดมา
   - หน้าต่างที่ 1 (Welcome): คลิกปุ่ม **Next**
   - หน้าต่างที่ 2 (End-User License Agreement): ติ๊กเครื่องหมายถูกที่ช่อง `[x] I accept the terms in the License Agreement` แล้วกด **Next**
   - หน้าต่างที่ 3 (Destination Folder): ปล่อยเป็นค่าเริ่มต้น (`C:\Program Files\nodejs\`) แล้วกด **Next**
   - หน้าต่างที่ 4 (Custom Setup): ปล่อยตามค่าเริ่มต้น ไม่ต้องปรับเปลี่ยนอะไร แล้วกด **Next**
   - หน้าต่างที่ 5 (Tools for Native Modules): **ไม่ต้องติ๊กถูก** (เว้นว่างไว้ เพื่อไม่ให้เสียเวลาติดตั้งเครื่องมือเสริม) แล้วกด **Next**
   - หน้าต่างที่ 6 (Ready to install): กดปุ่ม **Install**
   - หากมีหน้าต่างแจ้งเตือนของ Windows (User Account Control) ถามว่า *"Do you want to allow this app..."* ให้กด **Yes**
   - รอหลอดสีเขียววิ่งจนเต็ม จากนั้นกดปุ่ม **Finish**

3. **ตรวจสอบความถูกต้อง:**
   - เปิดหน้าต่าง PowerShell ขึ้นมาใหม่ (หากเปิดค้างไว้ก่อนลงโปรแกรม ให้ปิดแล้วเปิดใหม่)
   - พิมพ์คำสั่งตรวจสอบ Node.js:
     ```powershell
     node -v
     ```
     *ผลลัพธ์ที่ถูกต้อง:* ต้องแสดงเลขเวอร์ชัน เช่น `v20.18.0` หรือสูงกว่า
   - พิมพ์คำสั่งตรวจสอบ Node Package Manager (npm):
     ```powershell
     npm -v
     ```
     *ผลลัพธ์ที่ถูกต้อง:* ต้องแสดงเลขเวอร์ชัน เช่น `10.8.2`

---

### 3.2 ติดตั้ง PostgreSQL และ pgAdmin 4 (แบบทีละคลิก)

PostgreSQL เป็นระบบจัดการฐานข้อมูลหลัก และโปรแกรม pgAdmin 4 คือเครื่องมือหน้าต่างกราฟิกสำหรับจัดการตารางและดูข้อมูล

1. **ดาวน์โหลดโปรแกรม:**
   - เข้าเว็บ: [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/)
   - คลิกที่ลิงก์ข้อความ **"Download the installer"** (ของ EDB)
   - ในตาราง ให้ดูแถวระบบปฏิบัติการ **Windows x86-64** แล้วกดปุ่ม Download ที่เวอร์ชัน **16** (หรือ 15)
   - จะได้ไฟล์ติดตั้งชื่อทำนองว่า `postgresql-16.x-windows-x64.exe`

2. **ขั้นตอนการติดตั้งทีละหน้าต่าง:**
   - คลิกขวาที่ไฟล์ `.exe` แล้วเลือก **Run as administrator** (หรือดับเบิลคลิก)
   - หน้าต่าง Welcome: คลิก **Next**
   - หน้าต่าง Installation Directory: ปล่อยไว้ที่ `C:\Program Files\PostgreSQL\16` แล้วคลิก **Next**
   - หน้าต่าง **Select Components (สำคัญมาก):** ตรวจสอบว่ามีเครื่องหมายถูก 3 รายการนี้:
     - `[x] PostgreSQL Server`
     - `[x] pgAdmin 4` *(สำคัญมาก ต้องมีเครื่องหมายถูกเพื่อใช้เปิดจัดการตาราง)*
     - `[x] Command Line Tools`
     - *(ช่อง Stack Builder จะติ๊กหรือไม่ติ๊กก็ได้)* ➔ กด **Next**
   - หน้าต่าง Data Directory: ปล่อยไว้ตามเดิม ➔ กด **Next**
   - หน้าต่าง **Password (สำคัญที่สุด):**
     - ช่อง `Password`: พิมพ์รหัสผ่าน แนะนำให้ตั้งเป็น `admin1234`
     - ช่อง `Retype password`: พิมพ์ยืนยันรหัสผ่านเดิมอีกครั้ง `admin1234`
     - **คำเตือน:** ให้จดรหัสผ่านนี้ไว้ ห้ามลืมเด็ดขาด เพราะต้องนำไปใช้ในไฟล์ `.env`
     - กด **Next**
   - หน้าต่าง **Port:** ระบบจะขึ้นเลข `5432` ➔ ปล่อยเป็นเลข `5432` ห้ามแก้ไข ➔ กด **Next**
   - หน้าต่าง Advanced Options: ช่อง Locale ปล่อยเป็น `[Default locale]` ➔ กด **Next**
   - หน้าต่าง Ready to Install: กด **Next** เพื่อเริ่มการติดตั้ง (ใช้เวลาประมาณ 3–5 นาที)
   - หน้าต่าง **Completing the Setup Wizard:**
     - จะมีช่องข้อความถามว่า `[ ] Launch Stack Builder at exit?`
     - **ให้คลิกเอาเครื่องหมายถูกออก (Uncheck)** ➔ แล้วคลิก **Finish** (ไม่ต้องรัน Stack Builder)

---

### 3.3 สร้าง Database และรัน SQL สร้างตารางข้อมูลจำลองผ่าน pgAdmin 4

ขั้นตอนนี้จะใช้ pgAdmin 4 ในการสร้างฐานข้อมูลชื่อ `view_only_db` และสร้างตาราง `machine_event` พร้อมข้อมูลทดสอบ

1. **เปิดโปรแกรม pgAdmin 4:**
   - กดปุ่ม `Start` บน Windows ➔ พิมพ์ค้นหาคำว่า `pgAdmin 4` ➔ คลิกเปิดโปรแกรม
   - *(หมายเหตุ: การเปิดโปรแกรมครั้งแรกอาจใช้เวลาโหลดประมาณ 15–30 วินาที)*

2. **ปลดล็อกโปรแกรม:**
   - หากโปรแกรมขึ้นหน้าต่างป๊อปอัปถาม **"Set Master Password"** (กรณีเปิดครั้งแรกสุด): ให้ตั้งรหัสผ่านสำหรับเข้าโปรแกรม เช่น `admin1234` แล้วกด **OK**

3. **เชื่อมต่อเข้าสู่ Database Server:**
   - ที่แถบเมนูด้านซ้ายสุด (หน้าต่าง Browser Tree):
   - ดับเบิลคลิกที่หัวข้อ **Servers**
   - ดับเบิลคลิกที่ชื่อ **PostgreSQL 16** (จะมีไอคอนรูปแม่กุญแจสีแดง)
   - จะมีหน้าต่างถามรหัสผ่าน ให้กรอกรหัสผ่านที่เราตั้งไว้ตอนติดตั้ง (คือ `admin1234`)
   - ติ๊กถูกที่ช่อง `[x] Save Password` เพื่อไม่ต้องกรอกซ้ำในครั้งต่อไป
   - กดปุ่ม **OK** ➔ ไอคอนแม่กุญแจจะหายไป แปลว่าเชื่อมต่อสำเร็จ

4. **สร้าง Database ใหม่ชื่อ `view_only_db`:**
   - คลิกขวาที่หัวข้อ **Databases** ➔ เลือก **Create** ➔ คลิก **Database...**
   - ในหน้าต่างที่เด้งขึ้นมา ที่แท็บ General:
     - ช่อง **Database**: ให้พิมพ์ `view_only_db` *(ต้องพิมพ์ตัวพิมพ์เล็กทั้งหมด ห้ามมีเว้นวรรค)*
   - คลิกปุ่ม **Save** ที่มุมขวาล่าง
   - คุณจะเห็นชื่อ `view_only_db` ปรากฏขึ้นในรายการฐานข้อมูลทางซ้ายมือ

5. **เปิดหน้าต่าง Query Tool สำหรับรันคำสั่ง SQL:**
   - คลิกเมาส์ซ้ายที่ชื่อฐานข้อมูล `view_only_db` 1 ครั้งให้ขึ้นแถบไฮไลต์
   - ไปที่แถบเมนูด้านบนสุดของโปรแกรม คลิกเมนู **Tools** ➔ เลือก **Query Tool**  
     *(หรือคลิกขวาที่ชื่อ `view_only_db` ➔ เลือก Query Tool)*
   - จะมีหน้าต่างพื้นที่ว่างสำหรับเขียนคำสั่ง SQL ปรากฏขึ้นทางขวามือ

6. **คัดลอกคำสั่ง SQL และสั่ง Execute:**
   - คัดลอกโค้ด SQL ด้านล่างนี้ทั้งหมด:

```sql
-- 1. สร้างตารางเก็บ Event ของเครื่องเจาะ CNC Drilling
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

-- 2. ใส่ข้อมูลจำลองสถานะเครื่องจักรทดสอบ
-- DRL001 - DRL003 สถานะ RUN (สีเขียว)
INSERT INTO public.machine_event (equipment_id, event_type, event_code, event_message, spindle, event_time)
VALUES 
('DRL001-M', 'RUN', '0101', '[START]: Program TEST_01.tlp running', 'SPINDLE_MAIN_1', NOW()),
('DRL002-M', 'RUN', '0109', 'Running at [Rpm]: 180.0k [Feed]: 4.5', 'SPINDLE_MAIN_1', NOW()),
('DRL003-M', 'RUN', '0112', 'Cycle Start at hole: 12500', 'SPINDLE_MAIN_1', NOW());

-- DRL004 - DRL005 สถานะ ALARM ดอกหัก (สีแดงทึบ ไม่กะพริบ)
INSERT INTO public.machine_event (equipment_id, event_type, event_code, event_message, spindle, event_time)
VALUES 
('DRL004-M', 'ALARM', '0408', 'BIT BROKEN on Spindle 1', 'SPINDLE_MAIN_1', NOW()),
('DRL005-M', 'ALARM', '0417', 'Tool Broken at hole: 4500', 'SPINDLE_MAIN_1', NOW());

-- DRL006 สถานะ STOP / กำลังเปลี่ยนทูล (สีฟ้า)
INSERT INTO public.machine_event (equipment_id, event_type, event_code, event_message, spindle, event_time)
VALUES 
('DRL006-M', 'TOOL_CHANGE', '0110', 'ATC T01M01 Tool Change', 'SPINDLE_MAIN_1', NOW());

-- DRL007 สถานะ IDLE สแตนด์บายรอชิ้นงาน (สีส้ม)
INSERT INTO public.machine_event (equipment_id, event_type, event_code, event_message, spindle, event_time)
VALUES 
('DRL007-M', 'STOP', '0108', 'Machine Standby waiting for next lot', 'SPINDLE_MAIN_1', NOW());
```

   - นำไปวางในหน้าต่าง Query Tool ของ pgAdmin 4
   - กดปุ่ม **Execute** (ไอคอนรูปปุ่ม Play สีเทา/ชมพูที่แถบเครื่องมือด้านบน หรือกดปุ่ม **F5** บนคีย์บอร์ด)
   - **ตรวจสอบความสำเร็จ:** ดูที่แท็บ **Messages** ด้านล่าง จะต้องขึ้นข้อความว่า:
     ```text
     CREATE TABLE
     CREATE INDEX
     INSERT 0 3
     INSERT 0 2
     INSERT 0 1
     INSERT 0 1
     Query returned successfully in ... msec.
     ```
     หากขึ้นตามนี้ แสดงว่าฐานข้อมูลและตารางข้อมูลพร้อมทำงาน 100%

---

### 3.4 ตั้งค่าการเชื่อมต่อ (.env และ databases.json)

> [!TIP]
> **หลักการตั้งค่า Database สำหรับผู้รับช่วงต่อ:**  
> หากยังไม่ทราบ IP หรือรหัสผ่านของเครื่อง Server จริงในโรงงาน **ไม่ต้องแก้ไขไฟล์ `backend/data/databases.json` ล่วงหน้า** เพราะระบบถูกเขียนให้ค่าจากไฟล์ `.env` วิ่งมาทับค่าใน JSON โดยอัตโนมัติ ให้แก้ไขข้อมูลผ่านไฟล์ `.env` เพียงที่เดียวเมื่อได้ข้อมูลจาก IT

#### วิธีสร้างไฟล์ `.env`:
1. เปิดโฟลเดอร์โปรเจกต์ `C:\DG\floorplan-web-standalone`
2. จะเห็นไฟล์ชื่อ `.env.example`
3. คัดลอกและสร้างเป็นไฟล์ `.env`:
   - **แบบใช้คำสั่ง PowerShell:** เปิด PowerShell ในโฟลเดอร์แล้วพิมพ์:
     ```powershell
     Copy-Item .env.example .env
     ```
   - **แบบใช้เมาส์คลิก:** คลิกขวาที่ไฟล์ `.env.example` ➔ Copy ➔ คลิกขวาที่ว่างแล้ว Paste ➔ เปลี่ยนชื่อไฟล์เป็น `.env` *(จุด env ตัวเดียว ไม่มีนามสกุล .txt ต่อท้าย)*
4. คลิกขวาที่ไฟล์ `.env` ➔ Open with ➔ เลือก **Notepad** หรือเปิดใน **VS Code**

---

#### 3.4.1 วิธีตั้งค่าในไฟล์ `.env` (แนะนำ)
เปิดไฟล์ `.env` แล้วเลือกระหว่าง 2 กรณี:

##### กรณีที่ 1: รันและทดสอบในเครื่องตัวเอง (Localhost)
ให้ตั้งค่าดังนี้ (ตรงกับที่เราติดตั้ง PostgreSQL ไว้ในข้อ 3.2):
```env
PORT=8000

# เชื่อมต่อ Database ในเครื่องตัวเอง
PGHOST=localhost
PGPORT=5432
PGDATABASE=view_only_db
PGUSER=postgres
PGPASSWORD=admin1234

# ฐานข้อมูลเครื่องเจาะ CNC Drilling
DRILL_DB_HOST=localhost
DRILL_DB_PORT=5432
DRILL_DB_PASSWORD=admin1234

BROADCAST_INTERVAL_MS=5000
STALENESS_THRESHOLD_MINUTES=15
```

##### กรณีที่ 2: เชื่อมต่อ Server จริงของโรงงาน (Production Server)
เมื่อต้องนำระบบไปต่อกับฐานข้อมูลของโรงงาน ให้สอบถามข้อมูล 4 อย่างนี้จากทีม IT หรือผู้ดูแลระบบเครือข่าย:
1. **IP หรือ Hostname ของ Server:** เช่น `192.168.1.150`
2. **Port ของ Database:** ปกติคือ `5432` หรือ `5433`
3. **Database Name:** เช่น `view_only_db`
4. **User & Password:** เช่น `postgres` และรหัสผ่านจริง

แล้วนำมากรอกในไฟล์ `.env` แทนที่ค่าเดิม:
```env
PORT=8000

# เชื่อมต่อไปยัง Server จริงของโรงงาน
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

#### 3.4.2 การตั้งค่าผ่านไฟล์ `databases.json` โดยตรง
หากต้องการกำหนดค่าแบบตายตัวลงในไฟล์ JSON โดยตรง (ไม่ผ่าน `.env`) สามารถเปิดไฟล์ `backend/data/databases.json` แล้วกรอกค่าได้ดังนี้:

```json
{
  "drill_db": {
    "type": "postgres",
    "host": "192.168.1.150",
    "port": 5432,
    "database": "view_only_db",
    "user": "postgres",
    "password": "ใส่รหัสผ่านจริงตรงนี้",
    "process_type": "DRILLING",
    "query_file": "queries/machine_event.sql",
    "enabled": true
  }
}
```

| ฟิลด์ใน JSON | คำอธิบาย | ตัวอย่างค่า |
| :--- | :--- | :--- |
| **`"host"`** | IP Address หรือ Hostname ของเครื่องฐานข้อมูล | `"192.168.1.150"` |
| **`"port"`** | พอร์ตของ PostgreSQL (ใส่เป็นตัวเลข ไม่ต้องมีเครื่องหมายคำพูด) | `5432` |
| **`"database"`** | ชื่อฐานข้อมูลที่ต้องการเชื่อมต่อ | `"view_only_db"` |
| **`"user"`** | บัญชีผู้ใช้ฐานข้อมูล | `"postgres"` |
| **`"password"`** | รหัสผ่านฐานข้อมูล (ใส่ข้อความในเครื่องหมายคำพูด) | `"admin1234"` |
| **`"process_type"`** | รหัสกลุ่มกระบวนการผลิต สำหรับจับคู่กับการแสดงผลบนผัง | `"DRILLING"` |
| **`"query_file"`** | Path ไฟล์คำสั่ง SQL ที่ใช้ดึง telemetry (เทียบจากโฟลเดอร์ `backend/data/`) | `"queries/machine_event.sql"` |
| **`"enabled"`** | เปิดใช้งาน (`true`) หรือปิดใช้งาน (`false`) การเชื่อมต่อฐานข้อมูลนี้ | `true` |

> [!IMPORTANT]
> **ลำดับการทำงาน (Precedence Rule):**  
> หากใน `.env` มีการประกาศตัวแปร `DRILL_DB_HOST`, `DRILL_DB_PORT` หรือ `DRILL_DB_PASSWORD` เอาไว้ ระบบจะดึงค่าจาก `.env` มาทับค่าใน `databases.json` เสมอ หากต้องการใช้ค่าใน JSON เพียวๆ ให้ลบหรือ Comment บรรทัด `DRILL_DB_*` ในไฟล์ `.env` ออก

---

#### 3.4.3 สิ่งที่ต้องตรวจเช็คเมื่อต่อกับ Server โรงงานจริง (Firewall & Config)

หากระบบแจ้งว่าเชื่อมต่อ Database Server จริงไม่สำเร็จ (Connection Refused หรือ Connection Timeout) ให้ตรวจสอบ 3 จุดนี้:

1. **ตรวจสอบว่าพอร์ตเปิดและเข้าถึงได้ (Firewall Test):**  
   เปิด PowerShell บนเครื่องที่รัน Web App แล้วทดสอบ ping ไปยังพอร์ตของ Server:
   ```powershell
   Test-NetConnection -ComputerName 192.168.1.150 -Port 5432
   ```
   - ถ้าขึ้น `TcpTestSucceeded : True` แสดงว่าเครือข่ายเชื่อมต่อถึงฐานข้อมูลได้ปกติ
   - ถ้าขึ้น `TcpTestSucceeded : False` แสดงว่าเครือข่ายยังเข้าไม่ถึง (อาจติด Firewall ของ Server, อยู่คนละ Subnet หรือกรอก IP/Port ผิด) ต้องให้ทีม IT ช่วยเปิด Inbound Rule สำหรับพอร์ต 5432

2. **ตรวจสอบการตั้งค่า `listen_addresses` ในไฟล์ `postgresql.conf`:**  
   ฝั่ง Server Database ต้องเปิดรับการเชื่อมต่อจาก IP ภายนอก:
   ```text
   listen_addresses = '*'
   ```

3. **ตรวจสอบสิทธิ์การเชื่อมต่อในไฟล์ `pg_hba.conf`:**  
   ฝั่ง Server Database ต้องอนุญาตให้เครื่องในวง LAN เข้าใช้งานได้ โดยมีบรรทัดเปิดรับสิทธิ์ เช่น:
   ```text
   host    all    all    0.0.0.0/0    scram-sha-256
   ```

---

### 3.5 ติดตั้งไลบรารีของโปรเจกต์ (Install Dependencies)

โปรเจกต์นี้เขียนด้วย Node.js และ React จึงต้องดาวน์โหลดไลบรารีที่จำเป็น (Dependencies) มาเก็บไว้ในโฟลเดอร์ `node_modules` เสียก่อน (ทำเพียงครั้งแรกที่เริ่มติดตั้งระบบ):

1. **ติดตั้งฝั่ง Backend:**
   เปิด PowerShell แล้วสั่ง:
   ```powershell
   cd c:\DG\floorplan-web-standalone\backend
   npm install
   ```
   รอจนขึ้น `added XXX packages in Xs`

2. **ติดตั้งฝั่ง Frontend:**
   ```powershell
   cd c:\DG\floorplan-web-standalone\frontend
   npm install
   ```
   รอจนขึ้น `added XXX packages in Xs`

*(หมายเหตุ: หากมีข้อความแจ้งเตือนสีเหลืองเกี่ยวกับ `npm audit` หรือ warnings เล็กน้อย สามารถมองข้ามได้ตามปกติ)*

---

### 3.6 เปิดรันระบบ (Starting Backend & Frontend)

เมื่อติดตั้งเสร็จแล้ว การรันระบบจะต้องเปิด 2 หน้าต่าง PowerShell เพื่อรันทั้งเซิร์ฟเวอร์ Backend (พอร์ต 8000) และเว็บหน้าบ้าน Frontend (พอร์ต 5173):

#### ขั้นที่ 1: รัน Backend Server
1. เปิดหน้าต่าง PowerShell บานที่ 1
2. เข้าสู่โฟลเดอร์ `backend`:
   ```powershell
   cd c:\DG\floorplan-web-standalone\backend
   ```
3. สั่งรัน Backend:
   ```powershell
   npm run dev
   ```
4. **สังเกตข้อความบนหน้าจอ ถ้าแสดงตามนี้ถือว่าปกติ 100%:**
   ```text
   [floorplan.db] Database connection pool established successfully.
   [floorplan.broadcaster] Telemetry broadcasting started. Interval: 5000ms
   [floorplan.main] Server running on http://0.0.0.0:8000
   [floorplan.main] WebSocket active on ws://0.0.0.0:8000/ws/ldi
   ```
5. **ทดสอบ:** เปิดเบราว์เซอร์แล้วพิมพ์ `http://localhost:8000/api/health` ต้องเห็นสถานะ `{"status":"ok"}`
6. **คำเตือน:** ให้เปิดหน้าต่าง PowerShell นี้ค้างไว้ ห้ามกดปิด

#### ขั้นที่ 2: รัน Frontend Web
1. เปิดหน้าต่าง PowerShell บานที่ 2 (แยกต่างหากจากบานแรก)
2. เข้าสู่โฟลเดอร์ `frontend`:
   ```powershell
   cd c:\DG\floorplan-web-standalone\frontend
   ```
3. สั่งรัน Frontend:
   ```powershell
   npm run dev
   ```
4. **สังเกตข้อความบนหน้าจอ:**
   ```text
     VITE v5.4.14  ready in 450 ms

     ➜  Local:   http://localhost:5173/
     ➜  Network: use --host to expose
     ➜  press h + enter to show help
   ```
5. **คำเตือน:** ให้เปิดหน้าต่าง PowerShell นี้ค้างไว้เช่นกัน ห้ามกดปิด

---

### 3.7 ตรวจสอบการทำงานผ่านเบราว์เซอร์ และทดสอบความ Real-time

1. **เปิดหน้าเว็บ:**  
   เปิดเบราว์เซอร์ Google Chrome หรือ Microsoft Edge ไปที่:  
   `http://localhost:5173`

2. **เช็กลิสต์ความสมบูรณ์ 5 จุดบนหน้าจอ:**
   - [x] **ผังโรงงาน:** เห็นแปลนผังโรงงาน 2D Vector พร้อมการ์ดเครื่องจักรจัดวางอยู่ตามตำแหน่ง
   - [x] **ไฟสถานะเชื่อมต่อ:** ที่มุมขวาบนของแถบ TopBar ขึ้นข้อความสีเขียว `CONNECTED` (ถ้าขึ้นสีแดง DISCONNECTED ให้ตรวจเช็คว่า Backend รันอยู่หรือไม่)
   - [x] **แถบสถานะด้านล่าง:** แถบสีดำด้านล่างสุดขึ้นว่า `TimescaleDB  ⚡ Stream: 5.0s` และมีเวลา Timestamp กำลังเดินอัปเดต
   - [x] **สีของเครื่องจักร:**
     - เครื่อง `DRL001-M`, `DRL002-M`, `DRL003-M` แสดงเป็นการ์ด **สีเขียว (RUN)**
     - เครื่อง `DRL004-M`, `DRL005-M` แสดงเป็นการ์ด **สีแดงทึบ ไม่กะพริบ (ALARM)**
     - เครื่อง `DRL006-M` แสดงเป็นการ์ด **สีฟ้า (TOOL CHANGE)**
     - เครื่อง `DRL007-M` แสดงเป็นการ์ด **สีส้ม (IDLE)**
   - [x] **แผงแจ้งเตือน:** มุมซ้ายล่างมีแผงแจ้งเตือนขึ้นรายการเครื่องที่ติด ALARM

3. **ทดสอบการรับส่งข้อมูลแบบ Real-time (Hands-on Live Test):**  
   ให้เปิด pgAdmin 4 ควบคู่ไปกับหน้าเว็บ จากนั้นเปิด Query Tool แล้วลองรันคำสั่ง SQL นี้เพื่อเปลี่ยนสถานะเครื่อง `DRL001-M` เป็น ALARM:
   ```sql
   INSERT INTO public.machine_event (equipment_id, event_type, event_code, event_message, spindle, event_time)
   VALUES ('DRL001-M', 'ALARM', '0408', 'Emergency Drill Fault', 'SPINDLE_MAIN_1', NOW());
   ```
   **ผลลัพธ์ที่ต้องเห็น:** ภายในเวลาไม่เกิน 5 วินาที การ์ดเครื่อง `DRL001-M` บนหน้าเว็บจะเปลี่ยนจากสีเขียวเป็น **สีแดง (ALARM)** ทันทีโดยที่คุณไม่ต้องกดรีเฟรชหน้าจอ (F5) เลยแม้แต่น้อย!

---

### 3.8 วิธีปิดระบบและการเปิดใช้งานในวันถัดไป

#### วิธีปิดระบบเมื่อเลิกใช้งาน:
คลิกที่หน้าต่าง PowerShell แต่ละบาน แล้วกดปุ่ม `Ctrl + C` บนคีย์บอร์ด ระบบจะถามว่า `Terminate batch job (Y/N)?` ให้พิมพ์ `Y` แล้วกด Enter จากนั้นปิดหน้าต่างได้เลย

#### การเปิดใช้งานในวันถัดไป (เปิดงานประจำวัน):
เมื่อคุณติดตั้งระบบผ่านขั้นตอน 3.1 ถึง 3.5 เรียบร้อยแล้ว ในการเปิดใช้งานครั้งต่อๆ ไป **ไม่ต้องติดตั้งโปรแกรมหรือรัน `npm install` อีกแล้ว** ให้ทำเพียง:
1. เปิด PowerShell บานที่ 1: `cd c:\DG\floorplan-web-standalone\backend` แล้วสั่ง `npm run dev`
2. เปิด PowerShell บานที่ 2: `cd c:\DG\floorplan-web-standalone\frontend` แล้วสั่ง `npm run dev`
3. เปิดเว็บเบราว์เซอร์ไปที่ `http://localhost:5173`

---

## 4. การบำรุงรักษาและปรับแต่งระบบ (Operation & Maintenance)

### 4.1 วิธีเพิ่มหรือย้ายตำแหน่งเครื่องจักรบนผัง

#### แบบที่ 1: ลากย้ายและปรับแต่งผ่านหน้าเว็บ (สะดวกที่สุด)
1. เปิดหน้าเว็บ `http://localhost:5173`
2. คลิกปุ่ม `DEV EDIT: OFF` ที่มุมซ้ายบนของแถบ TopBar ให้เปลี่ยนเป็นสีเขียว `DEV EDIT: ON`
3. คลิกเมาส์ค้างที่การ์ดเครื่องจักรแล้วลากย้ายตำแหน่งตามต้องการ
4. ดับเบิลคลิกที่ตัวเครื่องเพื่อแก้ไขชื่อเครื่อง หรือรหัสเชื่อมโยง Database (`telemetryId`)
5. กดปุ่มสีเขียว `SAVE LAYOUT` ที่แถบด้านบน ข้อมูลพิกัดใหม่จะถูกบันทึกลงไฟล์ `backend/data/custom_fleet.json` ทันที

#### แบบที่ 2: เพิ่มหรือแก้ไขใน Source Code ถาวร (Default Layout)
1. เปิดไฟล์ `frontend/src/constants/fleet_1F.ts` (สำหรับชั้น 1) หรือ `fleet_2F.ts` (สำหรับชั้น 2)
2. เพิ่ม Object เครื่องจักรลงใน Array `FLEET_MACHINES`:
   ```typescript
   {
     id: 'DRL-NEW-01',          // รหัสประจำเครื่อง (ห้ามซ้ำ)
     name: 'NEW-01',            // ชื่อเครื่องที่แสดงบนการ์ด
     process: 'DRILLING_MAIN',
     processGroup: 'DRILLING',
     floor: '1F',
     telemetryId: 'DRL001-M',   // ค่า equipment_id ใน Database สำหรับดึงสถานะ
     svgX: 1200,                // พิกัดแกน X
     svgY: 850,                 // พิกัดแกน Y
     cardWidth: 38,
     cardHeight: 22,
     isCompact: true,
     hasLiveFeed: true,
   },
   ```

---

### 4.2 การสลับชั้น (1F–4F) และการเพิ่มเครื่องในชั้นใหม่
- สลับดูแต่ละชั้นได้จากปุ่มเลือกชั้นที่มุมขวาล่าง
- หากต้องการเพิ่มเครื่องในชั้น 3F หรือ 4F ให้ใส่ข้อมูลในไฟล์ `frontend/src/constants/fleet_3F.ts` และ `fleet_4F.ts` โดยใช้โครงสร้างเดียวกับ `fleet_1F.ts`

---

### 4.3 การปรับรอบเวลาดึงข้อมูล (Polling Interval)
หากต้องการเปลี่ยนรอบความถี่ในการดึงข้อมูลจาก Database ให้เปิดไฟล์ `.env` แล้วแก้ไข:
```env
BROADCAST_INTERVAL_MS=5000   # 5000 = ทุก 5 วินาที
```
จากนั้นรีสตาร์ท Backend (กด `Ctrl + C` เพื่อหยุด แล้วสั่ง `npm run dev` ใหม่)

---

## 5. การแก้ปัญหาที่พบบ่อย (Troubleshooting)

### 5.1 Error: Connection attempt failed (ECONNREFUSED 127.0.0.1:5432)
* **สาเหตุ:** เซอร์วิส PostgreSQL ในเครื่องยังไม่ได้เปิดทำงาน หรือระบุพอร์ตไม่ถูกต้อง
* **วิธีแก้:**
  1. กด `Windows + R` พิมพ์ `services.msc` แล้วกด Enter
  2. หาชื่อ `postgresql-x64-XX` คลิกขวาแล้วกด Start
  3. ตรวจสอบพอร์ตใน `.env` ให้ตรงกับพอร์ตของ PostgreSQL ที่ติดตั้งไว้

### 5.2 Error: password authentication failed for user "postgres"
* **สาเหตุ:** รหัสผ่านที่ระบุใน `.env` ไม่ตรงกับรหัสผ่านจริงของ PostgreSQL
* **วิธีแก้:** แก้ไขค่า `PGPASSWORD` และ `DRILL_DB_PASSWORD` ใน `.env` ให้ตรงกับรหัสผ่านจริง

### 5.3 ไฟสถานะมุมขวาบนขึ้นสีแดง DISCONNECTED
* **สาเหตุ:** Frontend ไม่สามารถเชื่อมต่อกับ WebSocket ของเซิร์ฟเวอร์ Backend ได้
* **วิธีแก้:**
  1. ตรวจสอบว่าหน้าต่าง Terminal ที่รัน Backend ยังทำงานอยู่และไม่มี Error
  2. เปิดเบราว์เซอร์ไปที่ `http://localhost:8000/api/health` ถ้าเข้าไม่ได้แสดงว่า Backend หยุดทำงาน ให้รัน `npm run dev` ใหม่อีกครั้ง

### 5.4 Error: listen EADDRINUSE: address already in use :::8000
* **สาเหตุ:** พอร์ต 8000 กำลังถูกโปรแกรมอื่น หรือ Backend process เดิมค้างอยู่
* **วิธีแก้ (Windows):**
  1. เปิด PowerShell พิมพ์:
     ```powershell
     netstat -ano | findstr :8000
     ```
  2. ดูเลข PID (ตัวเลขช่องขวาสุด) แล้วสั่งหยุดการทำงาน:
     ```powershell
     taskkill /PID <เลข PID> /F
     ```
  3. สั่งรัน `npm run dev` ใหม่อีกครั้ง

### 5.5 การ Build สำหรับเปิดใช้งานจริงแบบ Production (ไม่ใช้ Dev Server)
หากต้องการคอมไพล์โค้ดเป็นไฟล์ Production เพื่อเปิดใช้งานแบบ Standalone และกินทรัพยากรน้อยลง:
```powershell
cd c:\DG\floorplan-web-standalone\frontend
npm run build
npx serve -s dist -l 8085
```
จากนั้นเข้าใช้งานผ่านเบราว์เซอร์ที่ `http://localhost:8085` ได้ทันที
