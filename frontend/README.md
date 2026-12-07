# Frontend: ระบบจัดอันดับวินัยพนักงาน

React 18 + Vite + react-router-dom + TypeScript (CSS ธรรมดา) หน้าตาอ้างอิงจากโฟลเดอร์ `discipline-ui-design`

## ⚠ สิ่งที่ต้องรู้ก่อน
backend (Spring Boot) เขียนขึ้นภายหลังตามสัญญา API ใน `backend/README.md`
สัญญา API จึง **ออกแบบขึ้นเอง** และเขียนไว้ที่ `backend/README.md` (มีแค่ 2 login ที่มาจากโจทย์)
ทดสอบผ่าน docker compose กับ MySQL จริงแล้ว (ดูหัวข้อ "สถานะการทดสอบ" ท้ายไฟล์)
ถ้า backend จริงต่างจากสัญญา ให้แก้ `src/api/endpoints.ts` และ `src/types.ts` แล้วรัน `npm run typecheck` TypeScript จะชี้ทุกจุดที่ต้องแก้ตาม

## รันแบบพัฒนา
```powershell
cd frontend
npm install
npm run dev        # เปิด http://localhost:5173
npm run typecheck  # ตรวจชนิดข้อมูลด้วย tsc
```
ตั้งที่อยู่ backend ในไฟล์ `.env` (ค่าเริ่มต้น `VITE_API_URL=http://localhost:8080`) แล้วรัน dev server ใหม่
backend ต้องเปิด **CORS** ให้ origin ของหน้าเว็บ (`http://localhost:5173` และ `http://localhost:3000`)

## รันด้วย Docker
```powershell
docker compose up --build    # รันที่โฟลเดอร์ DisciplineBoard แล้วเปิด http://localhost:3000
```
`Dockerfile` build ด้วย Node แล้วเสิร์ฟด้วย nginx; `VITE_API_URL` ถูกฝังตอน build (เปลี่ยนค่าต้อง build ใหม่)
`docker-compose.yml` มี 3 service: `db` (MySQL), `backend`, `frontend` — บัญชีตัวอย่างดูที่ `backend/README.md`

## โครงสร้าง `src/`
| โฟลเดอร์ | หน้าที่ |
|---|---|
| `pages/` | หน้าทั้ง 7 (EmployeeLogin, AdminLogin, EmployeeHome, AdminRankings, AdminEmployees, AdminAttendance, AdminSettings) + `pages.css` |
| `components/` | ชิ้นส่วนใช้ซ้ำ: Table/Pagination, TierBadge, Dialog, ChangePasswordDialog, ProtectedRoute, AdminLayout, PeriodControls, State (loading/error/empty) |
| `api/` | `client.ts` ครอบ fetch ใส่ Bearer token และจัดการ 401 / `endpoints.ts` รวมทุก endpoint |
| `context/` | `AuthContext.tsx` เก็บผู้ใช้ที่ login (token อยู่ใน sessionStorage) |
| `hooks/` | `useFetch.ts` โหลดข้อมูลพร้อมสถานะ loading/error |
| `types.ts` | ชนิดข้อมูลทั้งหมด (Employee, RankingEntry, ...) |
| `utils/` | `date.ts` (ปี พ.ศ./ค.ศ., ชื่อเดือน), `score.ts` (จัดรูปคะแนน, กลุ่มหัว/กลาง/ท้ายแถว, ประเภทเหตุการณ์) |

## กติกาหลัก
- **ปี**: UI แสดง พ.ศ. แต่ `<option value>` และข้อมูลที่ส่ง API เป็น ค.ศ. เสมอ
- **สิทธิ์**: `ProtectedRoute` ตรวจ token + role; role ผิดเด้งไปหน้าของตัวเอง; ได้ 401 จะล้าง token แล้วไปหน้า login
- **mustChangePassword**: ถ้า login แล้วเป็น true จะเห็นแค่ dialog เปลี่ยนรหัสผ่านจนกว่าจะเปลี่ยนสำเร็จ
- ทุกหน้ามี loading / ข้อความ error ภาษาไทย / empty state

## สถานะการทดสอบ
ทดสอบกับ backend จริงบน MySQL ผ่าน `docker compose` แล้ว: login 2 แบบ, เด้งตาม role, 401 ล้าง token, บังคับเปลี่ยนรหัสผ่าน (เปลี่ยนสำเร็จ),
หน้าพนักงาน, หน้าอันดับ admin, ปิดใช้งาน/รีเซ็ตรหัสผ่าน, ลบเหตุการณ์, บันทึกตั้งค่าคะแนน, 409 รหัสซ้ำ/ซ้ำวัน (ทดสอบกับ mock ก่อนหน้า), หน้าจอมือถือ และ `npm run build` ผ่าน
**ยังไม่ได้ทดสอบผ่านหน้าเว็บ**: การกดบันทึกฟอร์มแก้ไขพนักงาน/แก้ไขเหตุการณ์ (ฝั่ง API ทดสอบด้วย `ApiFlowTest` แล้ว)
