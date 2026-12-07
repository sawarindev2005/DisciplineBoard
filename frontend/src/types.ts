// ชนิดข้อมูล (type) ที่ใช้ร่วมกันทั้งแอป — ตรงกับสัญญา API ใน backend/README.md
// ถ้า backend เปลี่ยนชื่อฟิลด์ ให้แก้ที่นี่ แล้ว TypeScript จะชี้ให้เห็นทุกที่ที่ต้องแก้ตามไป

export type Role = 'ADMIN' | 'EMPLOYEE'
export type EventType = 'ABSENT' | 'LEAVE' | 'LATE'
export type Mode = 'month' | 'year'

// ผลตอบจาก POST /api/auth/login และ /api/auth/admin/login
export interface LoginResponse {
  token: string
  role?: string // อาจเป็น 'ADMIN' หรือ 'ROLE_ADMIN'
  fullName?: string
  name?: string
  username?: string
  employeeCode?: string
  mustChangePassword?: boolean
}

// ผู้ใช้ที่ login อยู่ (เก็บใน sessionStorage)
export interface AuthUser {
  token: string
  role: Role
  name: string
  code: string
  mustChangePassword: boolean
}

// ช่วงเวลาที่เลือกดู (year เป็น ค.ศ.)
export interface Period {
  mode: Mode
  year: number
  month: number
}

export interface MyScore {
  score: number
  rank: number
  absentCount: number
  leaveCount: number
  lateCount: number
}

export interface TopEntry {
  rank: number
  fullName: string
  score: number
  me: boolean
}

export interface RankingEntry {
  rank: number
  employeeCode: string
  fullName: string
  department: string
  score: number
  absentCount: number
  leaveCount: number
  lateCount: number
}

export interface Employee {
  id: number
  employeeCode: string
  fullName: string
  department: string
  active: boolean
}

// รูปแบบแบ่งหน้าของ Spring (page เริ่มที่ 0)
export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
}

export interface AttendanceEvent {
  id: number
  employeeId: number
  employeeCode: string
  employeeName: string
  eventDate: string // 'yyyy-MM-dd' (ค.ศ.)
  type: EventType
  note: string | null
}

export interface EventBody {
  employeeId: number
  eventDate: string
  type: EventType
  note: string
}

export interface ScoreRules {
  absentDeduction: number
  leaveDeduction: number
  lateDeduction: number
}

// พารามิเตอร์ query (ค่าว่าง/undefined จะถูกข้าม)
export type Params = Record<string, string | number | boolean | undefined | null>
