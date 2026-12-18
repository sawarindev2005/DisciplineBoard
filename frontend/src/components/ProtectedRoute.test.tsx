import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { loginAs, renderApp } from '../test/utils'
import ProtectedRoute from './ProtectedRoute'
import { Route, Routes } from 'react-router-dom'

// หน้าที่ถูกป้องกัน: ถ้าเห็นข้อความนี้ = เข้าได้
const Secret = () => <div>หน้าลับ</div>

// ProtectedRoute ใช้เป็น layout route (มี <Outlet />) จึงต้องห่อด้วย <Routes> เหมือน App.tsx
function Guarded({ role }: { role: 'ADMIN' | 'EMPLOYEE' }) {
  return (
    <Routes>
      <Route element={<ProtectedRoute role={role} />}>
        <Route path="*" element={<Secret />} />
      </Route>
    </Routes>
  )
}
const login = <div>หน้า login พนักงาน</div>
const adminLogin = <div>หน้า login ผู้ดูแล</div>
const routes = { '/login': login, '/admin/login': adminLogin, '/me': <div>หน้าพนักงาน</div>, '/admin': <div>หน้าผู้ดูแล</div> }

describe('ProtectedRoute', () => {
  it('ยังไม่ login + หน้าพนักงาน → ไป /login', () => {
    renderApp(<Guarded role="EMPLOYEE" />, { path: '/secret', routes })
    expect(screen.getByText('หน้า login พนักงาน')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('ยังไม่ login + หน้าผู้ดูแล → ไป /admin/login', () => {
    renderApp(<Guarded role="ADMIN" />, { path: '/secret', routes })
    expect(screen.getByText('หน้า login ผู้ดูแล')).toBeInTheDocument()
  })

  it('login ถูก role → เห็นหน้า', () => {
    loginAs({ role: 'EMPLOYEE' })
    renderApp(<Guarded role="EMPLOYEE" />, { path: '/secret', routes })
    expect(screen.getByText('หน้าลับ')).toBeInTheDocument()
  })

  it('พนักงานเข้าหน้าผู้ดูแล → ถูกเด้งไป /me', () => {
    loginAs({ role: 'EMPLOYEE' })
    renderApp(<Guarded role="ADMIN" />, { path: '/secret', routes })
    expect(screen.getByTestId('location')).toHaveTextContent('/me')
    expect(screen.queryByText('หน้าลับ')).not.toBeInTheDocument()
  })

  it('ผู้ดูแลเข้าหน้าพนักงาน → ถูกเด้งไป /admin', () => {
    loginAs({ role: 'ADMIN' })
    renderApp(<Guarded role="EMPLOYEE" />, { path: '/secret', routes })
    expect(screen.getByTestId('location')).toHaveTextContent('/admin')
  })

  it('mustChangePassword = true → เห็นแต่ dialog เปลี่ยนรหัสผ่าน ไม่เห็นหน้า', () => {
    loginAs({ role: 'EMPLOYEE', mustChangePassword: true })
    renderApp(<Guarded role="EMPLOYEE" />, { path: '/secret', routes })
    expect(screen.getByRole('dialog', { name: 'เปลี่ยนรหัสผ่าน' })).toBeInTheDocument()
    expect(screen.queryByText('หน้าลับ')).not.toBeInTheDocument()
    // บังคับ: ไม่มีปุ่ม "ยกเลิก" ให้ปิด มีแต่ออกจากระบบ
    expect(screen.queryByRole('button', { name: 'ยกเลิก' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ออกจากระบบ' })).toBeInTheDocument()
  })
})
