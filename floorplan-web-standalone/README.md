# 🏭 IMS Floorplan-Web Standalone (Digital Twin SCADA Dashboard)

[![React 18](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![Node.js 20](https://img.shields.io/badge/Node.js-20_LTS-green.svg)](https://nodejs.org/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-blue.svg)](https://www.typescriptlang.org/)
[![Docker Ready](https://img.shields.io/badge/Docker-Compose-2496ED.svg)](https://www.docker.com/)
[![ISA-101 Compliant](https://img.shields.io/badge/SCADA-ISA--101-purple.svg)](https://www.isa.org/)

ระบบผังโรงงานดิจิทัล 2 มิติเสมือนจริง (2D Factory Floorplan Digital Twin) สำหรับติดตามสถานะเครื่องจักรในกระบวนการผลิต (Drilling, Routing, X-Ray ฯลฯ) แบบ Real-time ความละเอียดสูง รองรับการสลับชั้น (1F–4F), การจัดผังด้วย Drag-and-Drop, และการเชื่อมต่อหลายฐานข้อมูลพร้อมกัน

> 📘 **เอกสารคู่มือส่งมอบงาน (Handover Guides):**  
> 1. [DOCKER_HANDOVER_GUIDE.md](./DOCKER_HANDOVER_GUIDE.md) — **(แนะนำสำหรับ Production)** คู่มือติดตั้งและเปิดใช้งานระบบด้วย Docker Desktop และ Docker Compose แบบจับมือทำทีละคลิก  
> 2. [(No Docker)_HANDOVER_GUIDE.md](./(No Docker)_HANDOVER_GUIDE.md) — คู่มืออธิบายทุกไฟล์อย่างละเอียด และขั้นตอนติดตั้งแบบไม่ใช้ Docker (Bare-Metal 100%)  

---

## 🌟 ฟีเจอร์หลัก (Key Features)

- **⚡ Real-time Telemetry Push (WebSocket):** สตรีมข้อมูลสถานะเครื่องจักรและสัญญาณเตือน (Alarms) ทุกๆ 5 วินาที ผ่าน `/ws/ldi`
- **🏢 Multi-Floor Switching (1F, 2F, 3F, 4F):** สลับดูผังแบบแปลนแม่บท CAD ของแต่ละชั้นได้อย่างรวดเร็ว
- **🎨 มาตรฐานสี SCADA / ISA-101 & Grafana Alignment:**
  - 🟢 **RUN** (เขียว): กำลังผลิตงาน
  - 🟠 **IDLE / STANDBY / STOP** (ส้ม/เหลือง): เครื่องเปิดอยู่แต่รอชิ้นงานหรือหยุดชั่วคราว
  - 🔴 **ALARM** (แดงทึบ): แจ้งเตือนวิกฤต / สัญญาณ Error (สีแดงนิ่ง ไม่กระพริบ)
  - 🔵 **TOOL CHANGE / LOTO** (ฟ้า): กำลังเปลี่ยนดอกสว่านหรือซ่อมบำรุง
  - ⚫ **OFF** (เทา): ขาดการติดต่อเกินเกณฑ์ที่กำหนด (Stale)
  - ⚪ **UNDEFINE** (ขอบประ): เครื่องที่ยังไม่ได้ผูกข้อมูล
- **🔍 Smart Pan & Zoom Camera Navigation:** ซูมเข้า-ออก ลากเลื่อนมุมมองอย่างนุ่มนวล พร้อมปุ่มพุ่งเป้าตามแผนกการผลิต (Process Filter Presets)
- **🛠️ WYSIWYG Layout & Drag-and-Drop Editor:** มีปุ่มสวิตช์ `DEV EDIT: ON/OFF` ที่มุมขวาล่าง สามารถคลิกลากย้ายตำแหน่งเครื่องจักรบนผัง และกด Save ลง Server ได้ทันที
- **🔌 Multi-Database Dynamic Ingestion:** เชื่อมต่อหลาย Database (TimescaleDB, PostgreSQL ฯลฯ) พร้อมกันผ่านไฟล์ `databases.json` โดยไม่ต้องแก้ไขโค้ด

---

## 🏛️ สถาปัตยกรรมระบบ (System Architecture)

```
┌─────────────────────────────────────────────────────────────┐
│                 Client Browser (PC / iPad / SCADA)          │
│                      http://<SERVER_IP>:8085                │
└──────────────────────────────▲──────────────────────────────┘
                               │ HTTP / WebSocket
┌──────────────────────────────┴──────────────────────────────┐
│                  Nginx Reverse Proxy (Port 80)              │
│       ├── /        -> React 18 SPA (Static Web Assets)      │
│       ├── /api/    -> Node.js Express REST API              │
│       └── /ws/ldi  -> WebSocket Telemetry Stream            │
└──────────────────────────────▲──────────────────────────────┘
                               │
┌──────────────────────────────┴──────────────────────────────┐
│           Node.js 20 Backend Engine (Port 8000)             │
│      ├── broadcaster.ts  : Dynamic Polling Loop             │
│      ├── multiDb.ts      : Connection Pool Manager          │
│      └── custom_fleet.json : Layout Persistence             │
└──────────────────────────────▲──────────────────────────────┘
                               │
                       [ multiDb Pool ]
                               │
                    PostgreSQL (Drilling DB)
                       view_only_db:5432
```

---

## ⚡ วิธีเริ่มใช้งานอย่างรวดเร็ว (Quick Start)

### วิธีที่ 1: รันด้วย Docker (แนะนำสำหรับ Production)

> 💡 **คู่มือติดตั้ง Docker ฉบับละเอียดจับมือทำ:** อ่านฉบับเต็มได้ที่ [DOCKER_HANDOVER_GUIDE.md](./DOCKER_HANDOVER_GUIDE.md)

1. **สร้าง Network & ไฟล์ `.env`:** 
   ```bash
   docker network create dg_ims-internal
   ```
   คัดลอก `.env.example` มาเป็น `.env` แล้วระบุ IP / Password ของ Database  
   *(หาก Database อยู่ในเครื่องคอมพิวเตอร์ตัวเอง ให้ตั้ง `PGHOST=host.docker.internal`)*
2. **สั่งรันระบบ:**
   ```bash
   docker compose up -d --build
   ```
3. **เข้าใช้งาน:** เปิดเบราว์เซอร์ไปที่ **`http://localhost:8085`**
4. **การจัดการอื่นๆ:**
   - ดู Log สด: `docker compose logs -f floorplan-web`
   - ปิดระบบ: `docker compose down`

---

### วิธีที่ 2: รันแบบไม่ใช้ Docker (Native Node.js / Windows)

> 💡 **คู่มือติดตั้งฉบับละเอียดจับมือทำ:** อ่านฉบับเต็มได้ที่ [ZERO_DOCKER_HANDOVER_GUIDE.md](./ZERO_DOCKER_HANDOVER_GUIDE.md)

1. ติดตั้ง Node.js v20+ และ PostgreSQL ในเครื่อง
2. ติดตั้งโมดูลทั้ง Backend และ Frontend:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
3. สั่งรัน Backend (Terminal ที่ 1):
   ```bash
   cd backend && npm run dev
   ```
4. สั่งรัน Frontend (Terminal ที่ 2):
   ```bash
   cd frontend && npm run dev
   ```
5. เปิดเบราว์เซอร์เข้าที่: `http://localhost:5173`

---

### วิธีที่ 3: เข้าใช้งานจากเครื่องอื่นในวงแลน (Client Browser)

1. บนเครื่องเซิร์ฟเวอร์ เปิดพอร์ต 8085 บน Firewall:
   - **Windows:** `New-NetFirewallRule -DisplayName "IMS Floorplan" -Direction Inbound -Protocol TCP -LocalPort 8085 -Action Allow`
   - **Linux:** `sudo ufw allow 8085/tcp`
2. บนเครื่องลูกข่าย (มือถือ / แท็บเล็ต / จอ SCADA) เปิด URL:
   ```
   http://<SERVER_IP>:8085
   ```

---

## ⚙️ การกำหนดค่าระบบ (Configuration Reference)

### พอร์ตในระบบ (Network Ports)

| พอร์ต | โปรโตคอล | หน้าที่ | การเข้าถึง |
| :---: | :---: | :--- | :--- |
| **8085** | TCP | Nginx Web Proxy (หน้าเว็บหลัก + API + WS) | เปิดให้ทุกเครื่องในวง LAN เข้าถึง |
| **8000** | TCP | Node.js Backend Direct API & WebSocket | ภายใน Container / Host เท่านั้น |
| **5433 / 5432** | TCP | TimescaleDB / PostgreSQL Telemetry DB | เชื่อมต่อไปยัง Database Server |

### ตัวแปรสภาพแวดล้อม (Environment Variables ใน `.env`)

| ตัวแปร | ค่าเริ่มต้น | ความหมาย |
| :--- | :---: | :--- |
| `PORT` | `8085` | พอร์ตสำหรับเข้าใช้งานหน้าเว็บ |
| `PGHOST` | `host.docker.internal` | IP หรือ Hostname ของฐานข้อมูลหลัก |
| `PGPORT` | `5433` | พอร์ตของฐานข้อมูลหลัก |
| `PGDATABASE` | `view_only_db` | ชื่อฐานข้อมูล Telemetry |
| `PGUSER` | `postgres` | ผู้ใช้งานฐานข้อมูล |
| `PGPASSWORD` | `admin1234` | รหัสผ่านฐานข้อมูล |
| `DRILL_DB_HOST` | `${PGHOST}` | IP ของฐานข้อมูลเครื่องเจาะ (Drilling) |
| `DRILL_DB_PORT` | `${PGPORT}` | พอร์ตของฐานข้อมูลเครื่องเจาะ |
| `DRILL_DB_PASSWORD` | `admin1234` | รหัสผ่านฐานข้อมูลเครื่องเจาะ |
| `BROADCAST_INTERVAL_MS` | `2000` | ความถี่การส่งข้อมูลสด (2 วินาที) |
| `STALENESS_THRESHOLD_MINUTES`| `15` | หากไม่ส่งข้อมูลเกินเวลานี้จะขึ้นสีเทา (OFF) |

---

## 📚 ดัชนีเอกสารประกอบ (Documentation Index)

- **[DOCKER_HANDOVER_GUIDE.md](DOCKER_HANDOVER_GUIDE.md)**: คู่มือการติดตั้งและเปิดใช้งานระบบด้วย Docker Desktop และ Docker Compose แบบจับมือทำทีละคลิก (แนะนำสำหรับ Production)
- **[ZERO_DOCKER_HANDOVER_GUIDE.md](ZERO_DOCKER_HANDOVER_GUIDE.md)**: คู่มืออธิบายโค้ดทุกไฟล์อย่างละเอียด และขั้นตอนติดตั้งแบบไม่ใช้ Docker (Bare-Metal 100%) สำหรับผู้เริ่มต้น

---
*IMS Factory Automation & Digital Twin Team*
