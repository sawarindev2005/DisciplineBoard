import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, loadAuth, request, saveAuth, setUnauthorizedHandler } from './client'

// fetch จริงจะยิงเน็ต → เปลี่ยนเป็น "ของปลอม" ที่เราสั่งได้ว่าให้ตอบอะไร
const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

// ช่วยสร้าง Response ปลอม
const reply = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status })

const user = { token: 'abc123', role: 'ADMIN' as const, name: 'x', code: 'x', mustChangePassword: false }

beforeEach(() => {
  fetchMock.mockReset()
  setUnauthorizedHandler(() => {})
})

describe('request: การสร้างคำขอ', () => {
  it('ใส่ Authorization: Bearer เมื่อมี token', async () => {
    saveAuth(user)
    fetchMock.mockResolvedValue(reply(200, { ok: true }))
    await request('/api/x')
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers.Authorization).toBe('Bearer abc123')
  })

  it('ไม่ใส่ Authorization เมื่อยังไม่ login', async () => {
    fetchMock.mockResolvedValue(reply(200, {}))
    await request('/api/x')
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('สร้าง query string และข้ามค่าว่าง/undefined/null', async () => {
    fetchMock.mockResolvedValue(reply(200, []))
    await request('/api/employees', { params: { search: 'ส', department: '', page: 0, a: undefined, b: null, active: true } })
    const url: string = fetchMock.mock.calls[0][0]
    const qs = new URL(url).searchParams
    expect(qs.get('search')).toBe('ส')
    expect(qs.get('page')).toBe('0') // 0 ต้องไม่ถูกข้าม
    expect(qs.get('active')).toBe('true')
    expect(qs.has('department')).toBe(false)
    expect(qs.has('a')).toBe(false)
    expect(qs.has('b')).toBe(false)
  })

  it('ส่ง body เป็น JSON ตามวิธีที่กำหนด', async () => {
    fetchMock.mockResolvedValue(reply(200, {}))
    await request('/api/x', { method: 'POST', body: { a: 1 } })
    const [, init] = fetchMock.mock.calls[0]
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"a":1}')
  })
})

describe('request: การอ่านผลตอบ', () => {
  it('แปลง JSON ให้', async () => {
    fetchMock.mockResolvedValue(reply(200, { name: 'สมชาย' }))
    await expect(request('/api/x')).resolves.toEqual({ name: 'สมชาย' })
  })
  it('204 / body ว่าง คืน null', async () => {
    fetchMock.mockResolvedValue(reply(204))
    await expect(request('/api/x')).resolves.toBeNull()
  })
})

describe('request: error เป็นภาษาไทยตาม status', () => {
  it.each([
    [400, 'ข้อมูลที่กรอกไม่ถูกต้อง'],
    [403, 'คุณไม่มีสิทธิ์ทำรายการนี้'],
    [404, 'ไม่พบข้อมูลที่ต้องการ'],
    [409, 'ข้อมูลซ้ำกับที่มีอยู่แล้ว'],
    [500, 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง'],
  ])('status %i', async (status, message) => {
    fetchMock.mockResolvedValue(reply(status, {}))
    const err = (await request('/api/x').catch((e) => e)) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(status)
    expect(err.message).toBe(message)
  })

  it('เครือข่ายล้ม/เซิร์ฟเวอร์ปิด → status 0', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    const err = (await request('/api/x').catch((e) => e)) as ApiError
    expect(err.status).toBe(0)
    expect(err.message).toContain('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้')
  })
})

describe('request: 401 (token หมดอายุ)', () => {
  it('ล้าง token และเรียก handler เพื่อให้ไปหน้า login', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    saveAuth(user)
    fetchMock.mockResolvedValue(reply(401, {}))
    await expect(request('/api/x')).rejects.toMatchObject({ status: 401 })
    expect(loadAuth()).toBeNull()
    expect(handler).toHaveBeenCalledOnce()
  })

  it('handle401:false (หน้า login/เปลี่ยนรหัส) ไม่ล้าง token ของเดิม', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    saveAuth(user)
    fetchMock.mockResolvedValue(reply(401, {}))
    await expect(request('/api/x', { handle401: false })).rejects.toMatchObject({ status: 401 })
    expect(loadAuth()?.token).toBe('abc123')
    expect(handler).not.toHaveBeenCalled()
  })
})

describe('เก็บ token', () => {
  it('ใช้ sessionStorage ไม่ใช้ localStorage', () => {
    saveAuth(user)
    expect(sessionStorage.getItem('discipline_auth')).toContain('abc123')
    expect(localStorage.length).toBe(0)
  })
  it('ข้อมูลเสียไม่ทำให้พัง', () => {
    sessionStorage.setItem('discipline_auth', '{not json')
    expect(loadAuth()).toBeNull()
  })
})
