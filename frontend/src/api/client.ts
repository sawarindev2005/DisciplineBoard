// ตัวครอบ fetch: ใส่ Authorization header ให้อัตโนมัติ และแปลง error เป็นข้อความภาษาไทย
import type { AuthUser, Params } from '../types'

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')

// เก็บ token ใน sessionStorage (ปิดแท็บแล้วหาย) ไม่ใช้ localStorage
const STORAGE_KEY = 'discipline_auth'

export function loadAuth(): AuthUser | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null')
  } catch {
    return null
  }
}
export function saveAuth(auth: AuthUser) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(auth))
}
export function clearAuth() {
  sessionStorage.removeItem(STORAGE_KEY)
}

// AuthContext จะมาลงทะเบียนฟังก์ชันนี้ไว้ เพื่อให้ client บอกได้ว่า "token หมดอายุ (401)"
let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// ข้อความ error ภาษาไทยตาม HTTP status
function thaiMessage(status: number): string {
  switch (status) {
    case 0: return 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง'
    case 400: return 'ข้อมูลที่กรอกไม่ถูกต้อง'
    case 401: return 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'
    case 403: return 'คุณไม่มีสิทธิ์ทำรายการนี้'
    case 404: return 'ไม่พบข้อมูลที่ต้องการ'
    case 409: return 'ข้อมูลซ้ำกับที่มีอยู่แล้ว'
    default: return 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง'
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  params?: Params // กลายเป็น ?a=1&b=2 (ข้ามค่าว่าง)
  handle401?: boolean // false = ถ้าได้ 401 ไม่ต้องล้าง token (ใช้กับหน้า login / เปลี่ยนรหัสผ่าน)
}

/** เรียก API แล้วคืนข้อมูลตามชนิด T (ระบุเอง เช่น request<Employee>(...)) */
export async function request<T = unknown>(
  path: string,
  { method = 'GET', body, params, handle401 = true }: RequestOptions = {},
): Promise<T> {
  const query = new URLSearchParams()
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) query.append(k, String(v))
  })
  const url = BASE_URL + path + (query.toString() ? `?${query}` : '')

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = loadAuth()?.token
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError(0, thaiMessage(0)) // เน็ตหลุด / backend ปิดอยู่ / CORS
  }

  if (res.status === 401 && handle401) {
    clearAuth()
    if (onUnauthorized) onUnauthorized()
  }
  if (!res.ok) throw new ApiError(res.status, thaiMessage(res.status))

  const text = await res.text() // 204 หรือ body ว่าง → คืน null
  return (text ? JSON.parse(text) : null) as T
}

// catch (err) ได้ค่า unknown → ใช้ฟังก์ชันนี้แปลงเป็น ApiError เพื่ออ่าน .status / .message ได้อย่างปลอดภัย
export function asApiError(err: unknown): ApiError {
  return err instanceof ApiError ? err : new ApiError(0, thaiMessage(0))
}
