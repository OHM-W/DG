# TimescaleDB & pgAdmin 4 Docker Setup

ชุดคอนฟิก Docker Compose สำหรับรัน **TimescaleDB (PostgreSQL 16)** ร่วมกับ **pgAdmin 4** โดยจำกัดการเข้าถึงจากเครื่องโฮสต์ผ่าน `127.0.0.1`

---

## 📁 โครงสร้างโปรเจกต์

- [`docker-compose.yml`](file:///c:/DG/docker-compose.yml) — กำหนด Services (`timescaledb`, `pgadmin`), Volumes, Networks, Resource Limits และ Healthcheck
- [`.env`](file:///c:/DG/.env) — ตัวแปรคอนฟิกหลักสำหรับรหัสผ่าน, Database, Timezone, Ports
- [`.env.example`](file:///c:/DG/.env.example) — ไฟล์ตัวอย่างสำหรับการตั้งค่า
- [`postgres/init/01-init.sql`](file:///c:/DG/postgres/init/01-init.sql) — สคริปต์ SQL เริ่มต้นที่จะรันอัตโนมัติตอนสร้าง Database

---

## 🔌 การเปิดพอร์ต (Port Forwarding)

- **TimescaleDB (PostgreSQL):** `127.0.0.1:5433` -> `5432` *(เข้าถึงได้เฉพาะจากเครื่อง localhost)*
- **pgAdmin 4 Web UI:** `127.0.0.1:8080` -> `80` *(เข้าถึงได้เฉพาะจากเครื่อง localhost)*

---

## 🚀 วิธีการใช้งาน

### 1. เริ่มต้นรัน Containers

```bash
docker compose up -d
```

### 2. เข้าใช้งาน pgAdmin 4

- เปิดเบราว์เซอร์ไปที่: **[http://localhost:8080](http://localhost:8080)** หรือ **[http://127.0.0.1:8080](http://127.0.0.1:8080)**
- **Email:** `admin@admin.com` *(ตามค่าใน .env)*
- **Password:** `admin` *(ตามค่าใน .env)*

---

## 🔗 วิธีเชื่อมต่อ TimescaleDB

### A. เชื่อมต่อจากภายใน pgAdmin 4 (ผ่าน Docker Network `ims-internal`)
1. ในหน้า pgAdmin คลิกขวาที่ **Servers** > **Register** > **Server...**
2. แท็บ **General**:
   - **Name:** `TimescaleDB 555`
3. แท็บ **Connection**:
   - **Host name/address:** `timescaledb555`
   - **Port:** `5432`
   - **Maintenance database:** `mydb` *(ตาม `POSTGRES_DB` ใน .env)*
   - **Username:** `postgres` *(ตาม `POSTGRES_USER` ใน .env)*
   - **Password:** `postgres_password` *(ตาม `POSTGRES_PASSWORD` ใน .env)*
4. กด **Save**

### B. เชื่อมต่อจากเครื่อง Host / DBeaver / Application ทั่วไป
- **Host:** `127.0.0.1` หรือ `localhost`
- **Port:** `5433`
- **Database:** `mydb`
- **Username:** `postgres`
- **Password:** `postgres_password`
