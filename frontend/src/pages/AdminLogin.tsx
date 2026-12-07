import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { asApiError } from '../api/client'
import { loginAdmin } from '../api/endpoints'
import LoginLayout from '../components/LoginLayout'
import PasswordInput from '../components/PasswordInput'
import { homeOf } from '../components/ProtectedRoute'
import { ErrorAlert } from '../components/State'
import { useAuth } from '../context/AuthContext'

export default function AdminLogin() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await loginAdmin(username.trim(), password)
      const auth = login({ role: 'ADMIN', ...res })
      navigate(homeOf(auth.role), { replace: true })
    } catch (err) {
      const e = asApiError(err)
      setError([400, 401, 403].includes(e.status) ? 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' : e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <LoginLayout admin>
      <form onSubmit={handleSubmit} className="login-form" style={{ maxWidth: 'none' }}>
        <div>
          <h1>เข้าสู่ระบบผู้ดูแล</h1>
          <p className="muted" style={{ marginTop: 6, fontSize: 16 }}>สำหรับผู้ที่ได้รับสิทธิ์เท่านั้น</p>
        </div>
        <div className="field">
          <label htmlFor="username" style={{ fontSize: 15 }}>ชื่อผู้ใช้</label>
          <input id="username" className="input lg" autoComplete="username" placeholder="ชื่อผู้ใช้ผู้ดูแล"
            value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="password" style={{ fontSize: 15 }}>รหัสผ่าน</label>
          <PasswordInput large id="password" autoComplete="current-password" placeholder="กรอกรหัสผ่าน"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <ErrorAlert>{error}</ErrorAlert>
        <button type="submit" className="btn btn-dark btn-lg" disabled={loading}>
          {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
        </button>
      </form>
    </LoginLayout>
  )
}
