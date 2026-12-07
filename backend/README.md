# Backend: สัญญา API (API Contract)

เอกสารนี้คือ **สัญญา API ระหว่าง frontend กับ backend (Spring Boot)** ของระบบจัดอันดับวินัยพนักงาน
เขียนขึ้นให้ตรงกับที่ `frontend/src/api/endpoints.ts` และ `frontend/src/types.ts` เรียกใช้อยู่
ถ้า backend ที่มีอยู่แล้วต่างจากเอกสารนี้ ให้แก้สองไฟล์นั้นให้ตรงกับของจริง (TypeScript จะชี้ทุกจุดที่ต้องแก้ตาม)

> โค้ด backend (Spring Boot) ในโฟลเดอร์นี้เขียนตามสัญญานี้ และมี integration test ครอบคลุม flow หลักทั้งหมด

## ข้อกำหนดทั่วไป
- Base URL: `http://localhost:8080` (frontend อ่านจาก `VITE_API_URL`)
- ทุก request/response เป็น JSON (`Content-Type: application/json`)
- **วันที่เป็น ค.ศ. เสมอ** (`yyyy-MM-dd`) และ `year` ใน query เป็น ค.ศ. — frontend แปลงเป็น พ.ศ. เองตอนแสดงผล
- ทุก endpoint ยกเว้น 2 login ต้องส่ง `Authorization: Bearer <token>` (JWT)
- **CORS**: อนุญาต origin `http://localhost:5173` และ `http://localhost:3000`, header `Authorization`/`Content-Type`, method `GET POST PUT DELETE OPTIONS`
- ถ้า token ผิด/หมดอายุ ตอบ `401` (frontend จะล้าง token แล้วพาไปหน้า login)
- ถ้า role ไม่มีสิทธิ์ ตอบ `403`
- รหัสผ่านต้องเก็บแบบ hash (BCrypt) เท่านั้น

### รหัส HTTP ที่ frontend รู้จัก
| รหัส | ความหมาย | ข้อความที่ผู้ใช้เห็น |
|---|---|---|
| 400 | ข้อมูลไม่ถูกต้อง (validation / รหัสผ่านเดิมผิด) | ข้อมูลที่กรอกไม่ถูกต้อง |
| 401 | ไม่ได้ login / token หมดอายุ / login ผิด | เซสชันหมดอายุ |
| 403 | role ไม่มีสิทธิ์ | คุณไม่มีสิทธิ์ทำรายการนี้ |
| 404 | ไม่พบข้อมูล | ไม่พบข้อมูลที่ต้องการ |
| 409 | ข้อมูลซ้ำ (รหัสพนักงานซ้ำ / บันทึกซ้ำวัน) | แสดงข้อความเฉพาะหน้า |

## 1. Auth

### `POST /api/auth/login` (public) — พนักงาน
```json
// request
{ "employeeCode": "EMP003", "password": "..." }
// response 200
{ "token": "eyJ...", "role": "EMPLOYEE", "fullName": "ธนากร บุญมา",
  "employeeCode": "EMP003", "mustChangePassword": false }
```
ผิด → `401` (พนักงานที่ปิดใช้งานแล้วต้อง login ไม่ได้)

### `POST /api/auth/admin/login` (public) — ผู้ดูแล
```json
{ "username": "admin", "password": "..." }
// response 200
{ "token": "eyJ...", "role": "ADMIN", "username": "admin", "fullName": "ผู้ดูแลระบบ", "mustChangePassword": false }
```

### `POST /api/auth/change-password` (EMPLOYEE, ADMIN)
```json
{ "oldPassword": "...", "newPassword": "..." }   // newPassword อย่างน้อย 8 ตัวอักษร
```
สำเร็จ → `204` ; รหัสผ่านเดิมผิดหรือรหัสใหม่ไม่ผ่านเงื่อนไข → `400` ; สำเร็จแล้วตั้ง `mustChangePassword = false`

## 2. อันดับ

พารามิเตอร์ช่วงเวลา (ทุก endpoint ในหมวดนี้):
| query | ค่า | หมายเหตุ |
|---|---|---|
| `period` | `MONTH` หรือ `YEAR` | |
| `year` | เช่น `2026` | ค.ศ. |
| `month` | `1`–`12` | ใช้เมื่อ `period=MONTH` เท่านั้น |

### `GET /api/me/score` (EMPLOYEE) — คะแนนและอันดับของตัวเอง
```json
{ "score": 95, "rank": 5, "absentCount": 1, "leaveCount": 0, "lateCount": 0 }
```
รายปี: `score` = ค่าเฉลี่ยคะแนนรายเดือน, `absentCount` ฯลฯ = ผลรวมทั้งปี

### `GET /api/rankings/top10` (EMPLOYEE) — 10 อันดับแรก
```json
[ { "rank": 1, "fullName": "วราภรณ์ ทองดี", "score": 100, "me": false }, ... ]
```
**ห้ามส่งรหัส/แผนก/จำนวนขาด ลา สาย ของคนอื่น** (`me` = true เฉพาะแถวของผู้เรียก)
คะแนนเท่ากันได้อันดับเท่ากัน (เช่น 1, 1, 3) — ถ้ามีคนอันดับ ≤ 10 มากกว่า 10 คนจากการเสมอกัน ให้ตัดที่ 10 แถวแรก

### `GET /api/rankings` (ADMIN) — อันดับเต็มของพนักงานที่ใช้งานอยู่ทุกคน
เรียงตามอันดับ
```json
[ { "rank": 1, "employeeCode": "EMP027", "fullName": "วราภรณ์ ทองดี", "department": "บัญชี",
    "score": 100, "absentCount": 0, "leaveCount": 0, "lateCount": 0 }, ... ]
```

### กติกาคำนวณ (สำคัญ)
- คะแนนเดือน = `100 − (ขาด × absentDeduction) − (ลา × leaveDeduction) − (สาย × lateDeduction)` โดยค่าหักอ่านจาก score-rules **ตอนคำนวณ** (ไม่เก็บคะแนนที่คำนวณแล้ว → แก้ค่าหักแล้วย้อนหลังเปลี่ยนตาม)
- คะแนนปี = ค่าเฉลี่ยคะแนนรายเดือนของเดือนที่นับ (ปัจจุบันถือ 12 เดือน)
- อันดับ: เรียงคะแนนมาก→น้อย, คะแนนเท่ากันได้อันดับเท่ากัน, คนถัดไปข้ามอันดับ (1, 1, 3)
- นับเฉพาะพนักงาน `active = true`
- กลุ่มหัวแถว/กลางแถว/ท้ายแถว (1–3 / 4–6 / 7–10) frontend คำนวณจากเลขอันดับเอง

## 3. พนักงาน (ADMIN)

ชนิดข้อมูล `Employee`:
```json
{ "id": 3, "employeeCode": "EMP003", "fullName": "ธนากร บุญมา", "department": "ฝ่ายขาย", "active": true }
```

### `GET /api/employees` — แบ่งหน้าแบบ Spring `Page`
query: `search` (ค้นชื่อหรือรหัส, ไม่สนตัวพิมพ์), `department`, `includeInactive` (`true`/`false`), `page` (เริ่ม 0), `size`
```json
{ "content": [ /* Employee */ ], "totalElements": 50, "totalPages": 5, "number": 0 }
```
ค่าเริ่มต้นของ `includeInactive` = `false`

### `POST /api/employees`
```json
{ "employeeCode": "EMP051", "fullName": "สมหญิง ใจงาม", "department": "บัญชี", "active": true }
```
สำเร็จ `201` + `Employee` ; รหัสซ้ำ `409`
พนักงานใหม่ให้มีรหัสผ่านเริ่มต้น (เช่น เท่ากับรหัสพนักงาน หรือสุ่ม) และ `mustChangePassword = true`

### `PUT /api/employees/{id}`
```json
{ "fullName": "...", "department": "...", "active": true }   // แก้รหัสพนักงานไม่ได้
```
ใช้เปิดใช้งานกลับ (`active: true`) ได้ด้วย

### `DELETE /api/employees/{id}` — "ปิดใช้งาน" (soft delete)
ตั้ง `active = false` เท่านั้น **ห้ามลบข้อมูลจริง** ประวัติขาด/ลา/สายต้องยังอยู่ → `204`

### `POST /api/employees/{id}/reset-password`
ตั้งรหัสผ่านใหม่ + `mustChangePassword = true`
ตอบ `200 { "temporaryPassword": "Ab12cd34" }` (หรือ `204` ถ้าไม่ต้องการแสดงรหัส)

### `GET /api/departments` → `["ฝ่ายขาย","บัญชี","ไอที","บุคคล","การตลาด"]`

## 4. เหตุการณ์ ขาด / ลา / สาย (ADMIN)

ชนิดข้อมูล `AttendanceEvent`:
```json
{ "id": 1, "employeeId": 3, "employeeCode": "EMP003", "employeeName": "ธนากร บุญมา",
  "eventDate": "2026-12-03", "type": "ABSENT", "note": null }
```
`type` ∈ `ABSENT` (ขาด) | `LEAVE` (ลา) | `LATE` (มาสาย)

### `GET /api/attendance-events` — แบ่งหน้า (รูปแบบเดียวกับพนักงาน)
query: `employeeId`, `year`, `month`, `type` (ทุกตัวเป็น optional), `page`, `size` — เรียงวันที่ใหม่→เก่า

### `POST /api/attendance-events`
```json
{ "employeeId": 3, "eventDate": "2026-12-03", "type": "ABSENT", "note": "" }
```
`201` ; **พนักงานคนเดียวกันมีได้ 1 รายการต่อวัน** ถ้าซ้ำ → `409`

### `PUT /api/attendance-events/{id}` (body เหมือน POST) ; ซ้ำวัน → `409`
### `DELETE /api/attendance-events/{id}` → `204`

## 5. คะแนนที่หัก (score-rules)

### `GET /api/score-rules` (ADMIN) → 
```json
{ "absentDeduction": 5, "leaveDeduction": 1, "lateDeduction": 10 }
```
### `PUT /api/score-rules` (ADMIN) — body รูปแบบเดียวกัน
ค่าต้องเป็นจำนวนเต็ม ≥ 0 ไม่เช่นนั้น `400` ; ค่าเริ่มต้น 5 / 1 / 10

## 6. ข้อมูลเริ่มต้น (seed) ที่ควรมี
- ผู้ดูแลอย่างน้อย 1 บัญชี (เช่น `admin`)
- พนักงานตัวอย่างหลายคนหลายแผนก เพื่อทดสอบอันดับ/คะแนนเท่ากัน
- score-rules = 5 / 1 / 10

---

## วิธีรัน backend

**Stack:** Spring Boot 3.5, Java 21, Maven, MySQL 8 (สร้างตารางด้วย Flyway ที่ `src/main/resources/db/migration`), JWT (jjwt) + BCrypt

### รันทั้งระบบด้วย Docker (แนะนำ)
```powershell
docker compose up --build    # รันที่โฟลเดอร์ DisciplineBoard → เปิด http://localhost:3000
```
ข้อมูลตัวอย่างตอนฐานข้อมูลว่าง (ปิดได้ด้วย `SEED_ENABLED=false`):
| บัญชี | ชื่อผู้ใช้/รหัส | รหัสผ่าน |
|---|---|---|
| ผู้ดูแล | `admin` | `admin1234` |
| พนักงาน 50 คน | `EMP001`–`EMP050` | `pass1234` (EMP050 ถูกบังคับเปลี่ยนรหัสผ่านตอน login แรก) |

พนักงานที่เพิ่มใหม่จากหน้าผู้ดูแล: รหัสผ่านเริ่มต้น = รหัสพนักงาน และต้องเปลี่ยนตอน login แรก

### ตั้งค่า (environment variable)
`DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (ยาว ≥ 32 ตัวอักษร **ต้องเปลี่ยนเมื่อใช้งานจริง**), `JWT_EXPIRE_HOURS` (ค่าเริ่มต้น 8), `CORS_ORIGINS`, `SEED_ENABLED`

### รันเทสต์ (ไม่ต้องมี Docker/MySQL)
```powershell
cd backend
./mvnw test
```
เทสต์ `ApiFlowTest` รันบน H2 โหมด MySQL ครอบคลุม login, สิทธิ์ (401/403), อันดับ, CRUD พนักงาน, 409 รหัสซ้ำ/ซ้ำวัน, แก้ score-rules แล้วคะแนนย้อนหลังเปลี่ยน, ปิดใช้งานแล้ว token เดิมใช้ไม่ได้, รีเซ็ตรหัสผ่าน

### ข้อจำกัดที่ทราบ
- backend ไม่ได้บังคับ `mustChangePassword` เอง (frontend เป็นผู้บังคับ) — ถ้าต้องการให้เข้มงวดขึ้นให้เพิ่มการตรวจใน `JwtAuthFilter`
- integration test รันบน H2 โหมด MySQL ส่วน MySQL 8.4 จริงทดสอบผ่าน docker compose แล้ว
