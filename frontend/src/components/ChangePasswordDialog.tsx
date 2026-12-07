import type { ApiError } from '../api/client'
import { useState, type ChangeEvent } from 'react'
import { changePassword } from '../api/endpoints'
import { useAuth } from '../context/AuthContext'
import Dialog from './Dialog'
import PasswordInput from './PasswordInput'
import { ErrorAlert } from './State'

// dialog เปลี่ยนรหัสผ่าน
// forced = true: บังคับ (mustChangePassword) ปิดไม่ได้ ต้องเปลี่ยนก่อนหรือออกจากระบบ
export default function ChangePasswordDialog({ forced = false, onClose }: { forced?: boolean; onClose?: () => void }) {
  const { passwordChanged, logout } = useAuth()
  const [form, setForm] = useState({ oldPw: '', newPw: '', newPw2: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value })

  async function submit() {
    // ตรวจฝั่งหน้าเว็บก่อนส่ง
    if (form.newPw.length < 8) return setError('รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร')
    if (form.newPw !== form.newPw2) return setError('ยืนยันรหัสผ่านใหม่ไม่ตรงกัน')
    if (form.newPw === form.oldPw) return setError('รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม')
    setError('')
    setSaving(true)
    try {
      await changePassword(form.oldPw, form.newPw)
      passwordChanged() // ปลดการบังคับ
      onClose?.()
    } catch (err) {
      const e = err as ApiError
      // 400/401/403 ส่วนใหญ่คือรหัสผ่านเดิมผิด
      setError([400, 401, 403].includes(e.status) ? 'รหัสผ่านเดิมไม่ถูกต้อง' : e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog title="เปลี่ยนรหัสผ่าน" onClose={forced ? undefined : onClose} onSubmit={submit}>
      {forced && <p className="muted">นี่เป็นการเข้าสู่ระบบครั้งแรกหรือรหัสผ่านถูกรีเซ็ต กรุณาตั้งรหัสผ่านใหม่ก่อนใช้งาน</p>}
      <div className="field">
        <label htmlFor="oldpw">รหัสผ่านเดิม</label>
        <PasswordInput id="oldpw" autoComplete="current-password" value={form.oldPw} onChange={set('oldPw')} required />
      </div>
      <div className="field">
        <label htmlFor="newpw">รหัสผ่านใหม่</label>
        <PasswordInput id="newpw" autoComplete="new-password" value={form.newPw} onChange={set('newPw')} required />
        <span className="field-hint">อย่างน้อย 8 ตัวอักษร</span>
      </div>
      <div className="field">
        <label htmlFor="newpw2">ยืนยันรหัสผ่านใหม่</label>
        <PasswordInput id="newpw2" autoComplete="new-password" value={form.newPw2} onChange={set('newPw2')} required />
      </div>
      <ErrorAlert>{error}</ErrorAlert>
      <div className="dialog-actions">
        {forced
          ? <button type="button" className="btn" onClick={logout}>ออกจากระบบ</button>
          : <button type="button" className="btn" onClick={onClose}>ยกเลิก</button>}
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</button>
      </div>
    </Dialog>
  )
}
