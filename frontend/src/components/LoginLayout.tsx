import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from './Icons'
import '../pages/pages.css'

// โครงหน้า login ที่ใช้ร่วมกัน 2 หน้า: ซ้าย = ภาพ/ข้อความ, ขวา = แท็บสลับ + ฟอร์ม (children)
export default function LoginLayout({ admin = false, children }: { admin?: boolean; children: ReactNode }) {
  return (
    <div className="login">
      <div className={`login-side ${admin ? 'admin' : ''}`}>
        <div className="login-brand">
          <div className="logo">{admin ? <Icon.LogoDark /> : <Icon.Logo />}</div>
          ระบบจัดอันดับวินัยพนักงาน
        </div>
        <div>
          <h2>{admin ? 'จัดการข้อมูลวินัยพนักงานในที่เดียว' : 'ดูคะแนนวินัยและอันดับของคุณ'}</h2>
          <p>{admin ? 'เพิ่มพนักงาน บันทึกขาด ลา มาสาย และปรับคะแนนที่ใช้จัดอันดับ' : 'เข้าสู่ระบบด้วยรหัสพนักงาน เพื่อดูผลรายเดือนและรายปี'}</p>
        </div>
        <div className="podium" aria-hidden="true">
          <div className="p2">2</div><div className="p1">1</div><div className="p3">3</div>
        </div>
      </div>
      <div className="login-main">
        <div className="login-form">
          <div className="login-tabs">
            <Link to="/login" className={admin ? '' : 'active'} aria-current={admin ? undefined : 'page'}>พนักงาน</Link>
            <Link to="/admin/login" className={admin ? 'active' : ''} aria-current={admin ? 'page' : undefined}>ผู้ดูแลระบบ</Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
