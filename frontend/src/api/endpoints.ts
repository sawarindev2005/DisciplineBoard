// รวม "ทุก endpoint" ไว้ที่ไฟล์เดียว  รายละเอียดสัญญา API ดูที่ backend/README.md
import type {
  AttendanceEvent, Employee, EventBody, LoginResponse, MyScore, Page, Params, Period,
  RankingEntry, ScoreRules, TopEntry,
} from '../types'
import { request } from './client'

// ---------- Auth ----------
export const loginEmployee = (employeeCode: string, password: string) =>
  request<LoginResponse>('/api/auth/login', { method: 'POST', body: { employeeCode, password }, handle401: false })

export const loginAdmin = (username: string, password: string) =>
  request<LoginResponse>('/api/auth/admin/login', { method: 'POST', body: { username, password }, handle401: false })

export const changePassword = (oldPassword: string, newPassword: string) =>
  request<null>('/api/auth/change-password', { method: 'POST', body: { oldPassword, newPassword }, handle401: false })

// ---------- อันดับ ----------
// period = 'MONTH' | 'YEAR'  (year เป็น ค.ศ.)
const periodParams = ({ mode, year, month }: Period): Params => ({
  period: mode === 'year' ? 'YEAR' : 'MONTH',
  year,
  month: mode === 'year' ? '' : month,
})

export const getMyScore = (p: Period) => request<MyScore>('/api/me/score', { params: periodParams(p) })
export const getTop10 = (p: Period) => request<TopEntry[]>('/api/rankings/top10', { params: periodParams(p) })
export const getRankings = (p: Period) => request<RankingEntry[]>('/api/rankings', { params: periodParams(p) })

// ---------- พนักงาน ----------
export const getEmployees = (params: Params) => request<Page<Employee>>('/api/employees', { params })
export const createEmployee = (body: { employeeCode: string; fullName: string; department: string; active: boolean }) =>
  request<Employee>('/api/employees', { method: 'POST', body })
export const updateEmployee = (id: number, body: { fullName: string; department: string; active: boolean }) =>
  request<Employee>(`/api/employees/${id}`, { method: 'PUT', body })
export const deactivateEmployee = (id: number) => request<null>(`/api/employees/${id}`, { method: 'DELETE' })
// อาจตอบ { temporaryPassword } หรือ 204
export const resetPassword = (id: number) =>
  request<{ temporaryPassword?: string } | null>(`/api/employees/${id}/reset-password`, { method: 'POST' })
export const getDepartments = () => request<string[]>('/api/departments')

// ---------- ขาด ลา สาย ----------
export const getEvents = (params: Params) => request<Page<AttendanceEvent>>('/api/attendance-events', { params })
export const createEvent = (body: EventBody) => request<AttendanceEvent>('/api/attendance-events', { method: 'POST', body })
export const updateEvent = (id: number, body: EventBody) =>
  request<AttendanceEvent>(`/api/attendance-events/${id}`, { method: 'PUT', body })
export const deleteEvent = (id: number) => request<null>(`/api/attendance-events/${id}`, { method: 'DELETE' })

// ---------- คะแนนที่หัก ----------
export const getScoreRules = () => request<ScoreRules>('/api/score-rules')
export const updateScoreRules = (body: ScoreRules) => request<ScoreRules>('/api/score-rules', { method: 'PUT', body })
