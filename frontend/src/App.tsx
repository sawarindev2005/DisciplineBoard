import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from './components/AdminLayout'
import ProtectedRoute, { homeOf } from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import AdminAttendance from './pages/AdminAttendance'
import AdminEmployees from './pages/AdminEmployees'
import AdminLogin from './pages/AdminLogin'
import AdminRankings from './pages/AdminRankings'
import AdminSettings from './pages/AdminSettings'
import EmployeeHome from './pages/EmployeeHome'
import EmployeeLogin from './pages/EmployeeLogin'

export default function App() {
  const { user } = useAuth()
  return (
    <Routes>
      {/* หน้า login: ถ้า login อยู่แล้วให้เด้งไปหน้าของตัวเอง */}
      <Route path="/login" element={user?.token ? <Navigate to={homeOf(user.role)} replace /> : <EmployeeLogin />} />
      <Route path="/admin/login" element={user?.token ? <Navigate to={homeOf(user.role)} replace /> : <AdminLogin />} />

      {/* ส่วนพนักงาน */}
      <Route element={<ProtectedRoute role="EMPLOYEE" />}>
        <Route path="/me" element={<EmployeeHome />} />
      </Route>

      {/* ส่วนผู้ดูแล (ใช้ AdminLayout ที่มีเมนูซ้ายร่วมกัน) */}
      <Route element={<ProtectedRoute role="ADMIN" />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminRankings />} />
          <Route path="/admin/employees" element={<AdminEmployees />} />
          <Route path="/admin/attendance" element={<AdminAttendance />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
        </Route>
      </Route>

      {/* path อื่นๆ → ไปหน้าแรก (ProtectedRoute จะส่งต่อไป login ถ้ายังไม่ได้ login) */}
      <Route path="*" element={<Navigate to={user?.token ? homeOf(user.role) : '/login'} replace />} />
    </Routes>
  )
}
