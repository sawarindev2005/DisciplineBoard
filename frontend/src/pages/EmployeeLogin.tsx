import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { asApiError } from '../api/client'
import { loginEmployee } from '../api/endpoints'
import LoginLayout from '../components/LoginLayout'
import PasswordInput from '../components/PasswordInput'
import { ErrorAlert } from '../components/State'
import { useAuth } from '../context/AuthContext'
import { homeOf } from '../components/ProtectedRoute'

export default function EmployeeLogin() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault() // กันหน้าเว็บรีโหลดตอนกด submit
    setError('')
    setLoading(true)
    try {
      const res = await loginEmployee(code.trim(), password)
      const auth = login({ role: 'EMPLOYEE', ...res }) // บันทึก token ลง context + sessionStorage
      navigate(homeOf(auth.role), { replace: true })
    } catch (err) {
      const e = asApiError(err)
      // 400/401 = รหัสหรือรหัสผ่านผิด, อย่างอื่นใช้ข้อความกลางจาก client
      setError([400, 401, 403].includes(e.status) ? 'รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง' : e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <LoginLayout>
      <form onSubmit={handleSubmit} className="login-form" style={{ maxWidth: 'none' }}>
        <div>
          <h1>เข้าสู่ระบบ</h1>
          <p className="muted" style={{ marginTop: 6, fontSize: 16 }}>ยินดีต้อนรับกลับมา</p>
        </div>
        <div className="field">
          <label htmlFor="empcode" style={{ fontSize: 15 }}>รหัสพนักงาน</label>
          <input id="empcode" className="input lg" autoComplete="username" placeholder="เช่น EMP003"
            value={code} onChange={(e) => setCode(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="emppass" style={{ fontSize: 15 }}>รหัสผ่าน</label>
          <PasswordInput large id="emppass" autoComplete="current-password" placeholder="กรอกรหัสผ่าน"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <ErrorAlert>{error}</ErrorAlert>
        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
          {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
        </button>
        <p className="muted" style={{ textAlign: 'center', lineHeight: 1.6 }}>ลืมรหัสผ่าน? ติดต่อผู้ดูแลระบบเพื่อรีเซ็ตให้</p>
      </form>
    </LoginLayout>
  )
}
