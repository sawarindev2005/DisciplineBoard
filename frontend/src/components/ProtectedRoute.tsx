import type { Role } from '../types'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import ChangePasswordDialog from './ChangePasswordDialog'

// หน้าแรกของแต่ละ role
export const homeOf = (role: string) => (role === 'ADMIN' ? '/admin' : '/me')

// ด่านตรวจสิทธิ์: ใช้ครอบ route ที่ต้อง login  <Route element={<ProtectedRoute role="ADMIN" />}>
export default function ProtectedRoute({ role }: { role: Role }) {
  const { user } = useAuth()
  const location = useLocation()

  // 1) ยังไม่ login (หรือ token ถูกล้างเพราะ 401) → ไปหน้า login ของ role นั้น
  if (!user?.token) {
    return <Navigate to={role === 'ADMIN' ? '/admin/login' : '/login'} replace state={{ from: location }} />
  }
  // 2) login แล้วแต่ role ไม่ตรง → ส่งไปหน้าของ role ตัวเอง
  if (user.role !== role) return <Navigate to={homeOf(user.role)} replace />

  // 3) ต้องเปลี่ยนรหัสผ่านก่อน → แสดงเฉพาะ dialog บังคับ ใช้หน้าอื่นไม่ได้
  if (user.mustChangePassword) {
    return <ChangePasswordDialog forced />
  }
  return <Outlet />
}
