// ตัวช่วยสำหรับเทสหน้าเว็บ: วาดคอมโพเนนต์พร้อม Router + AuthProvider เหมือนตอนรันจริง
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { saveAuth } from '../api/client'
import { AuthProvider } from '../context/AuthContext'
import type { AuthUser } from '../types'

// แสดง path ปัจจุบันบนหน้าจอ เพื่อให้เทสตรวจได้ว่า "ถูกเด้งไปหน้าไหน"
function LocationDisplay() {
  return <div data-testid="location">{useLocation().pathname}</div>
}

/** วาด element ที่ path เริ่มต้น (initialPath) ; routes = หน้าอื่นๆ ที่ใช้ปลายทางของการเด้ง */
export function renderApp(ui: ReactElement, opts: { path?: string; routes?: Record<string, ReactElement> } = {}) {
  const { path = '/', routes = {} } = opts
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <LocationDisplay />
        <Routes>
          {Object.entries(routes).map(([p, el]) => <Route key={p} path={p} element={el} />)}
          <Route path="*" element={ui} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

/** จำลองว่า login แล้ว (ต้องเรียกก่อน renderApp เพราะ AuthProvider อ่านจาก sessionStorage ตอนเริ่ม) */
export function loginAs(user: Partial<AuthUser> = {}) {
  saveAuth({ token: 't', role: 'EMPLOYEE', name: 'ธนากร บุญมา', code: 'EMP003', mustChangePassword: false, ...user })
}
