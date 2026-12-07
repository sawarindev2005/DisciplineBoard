import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Icon } from './Icons'
import '../pages/pages.css'

// โครงหน้าผู้ดูแล: เมนูซ้าย + เนื้อหา (<Outlet /> คือที่ที่หน้าลูกจะมาแสดง)
// จอแคบ (<800px) เมนูจะซ้อนไปอยู่ด้านบน (ดู pages.css)
const linkClass = ({ isActive }: { isActive: boolean }) => `nav-link ${isActive ? 'active' : ''}`

export default function AdminLayout() {
  const { logout } = useAuth()
  return (
    <div className="admin-shell">
      <nav className="admin-nav" aria-label="เมนูผู้ดูแล">
        <div className="brand">
          <div className="logo"><Icon.Logo size={20} /></div>
          <div>
            <div style={{ fontWeight: 700 }}>วินัยพนักงาน</div>
            <div className="muted" style={{ fontSize: 12 }}>ผู้ดูแลระบบ</div>
          </div>
        </div>
        <NavLink to="/admin/employees" className={linkClass}><Icon.Users />จัดการพนักงาน</NavLink>
        <NavLink to="/admin/attendance" className={linkClass}><Icon.Calendar />บันทึกขาด ลา สาย</NavLink>
        <NavLink to="/admin/settings" className={linkClass}><Icon.Sliders />ตั้งค่าคะแนน</NavLink>
        <div className="nav-sep" />
        {/* end = ให้ active เฉพาะ /admin เป๊ะๆ ไม่ใช่ทุกหน้าที่ขึ้นต้นด้วย /admin */}
        <NavLink to="/admin" end className={linkClass}><Icon.Medal />ดูหน้าอันดับ</NavLink>
        <button type="button" className="nav-link" onClick={logout}><Icon.Logout />ออกจากระบบ</button>
      </nav>
      <main className="admin-main"><Outlet /></main>
    </div>
  )
}
