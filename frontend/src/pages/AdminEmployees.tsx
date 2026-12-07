import { useEffect, useState } from 'react'
import { asApiError } from '../api/client'
import type { Employee } from '../types'
import {
  createEmployee, deactivateEmployee, getDepartments, getEmployees, resetPassword, updateEmployee,
} from '../api/endpoints'
import Dialog from '../components/Dialog'
import { Icon } from '../components/Icons'
import State, { ErrorAlert } from '../components/State'
import Table, { Pagination } from '../components/Table'
import { useFetch } from '../hooks/useFetch'
import './pages.css'

type Dialog = { type: 'form' | 'deactivate' | 'reset'; employee?: Employee }
const PAGE_SIZE = 10
const DEFAULT_DEPARTMENTS = ['ฝ่ายขาย', 'บัญชี', 'ไอที', 'บุคคล', 'การตลาด']

// ---------- dialog เพิ่ม/แก้ไขพนักงาน ----------
function EmployeeFormDialog({ employee, departments, onClose, onSaved }: {
  employee?: Employee
  departments: string[]
  onClose: () => void
  onSaved: () => void
}) {
  const editing = !!employee
  const [form, setForm] = useState({
    employeeCode: employee?.employeeCode || '',
    fullName: employee?.fullName || '',
    department: employee?.department || departments[0] || '',
    active: employee ? employee.active : true,
  })
  const [error, setError] = useState('')
  const [codeError, setCodeError] = useState('') // error 409 รหัสซ้ำ แสดงใต้ช่องรหัส
  const [saving, setSaving] = useState(false)

  async function submit() {
    setError('')
    setCodeError('')
    setSaving(true)
    try {
      if (editing) {
        await updateEmployee(employee.id, { fullName: form.fullName.trim(), department: form.department, active: form.active })
      } else {
        await createEmployee({ ...form, employeeCode: form.employeeCode.trim(), fullName: form.fullName.trim() })
      }
      onSaved()
    } catch (err) {
      const e = asApiError(err)
      if (e.status === 409) setCodeError('รหัสพนักงานนี้มีอยู่แล้ว')
      else setError(e.message)
      setSaving(false)
    }
  }

  return (
    <Dialog title={editing ? 'แก้ไขพนักงาน' : 'เพิ่มพนักงาน'} onClose={onClose} onSubmit={submit}>
      <div className="field">
        <label htmlFor="code">รหัสพนักงาน</label>
        <input id="code" className={`input ${codeError ? 'invalid' : ''}`} value={form.employeeCode}
          disabled={editing} required placeholder="เช่น EMP051" aria-invalid={!!codeError}
          onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} />
        {codeError && <span className="field-error">{codeError}</span>}
      </div>
      <div className="field">
        <label htmlFor="fullname">ชื่อ-นามสกุล</label>
        <input id="fullname" className="input" value={form.fullName} required placeholder="เช่น สมหญิง ใจงาม"
          onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="dept">แผนก</label>
        <select id="dept" className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
      <label className="check">
        <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
        ใช้งานอยู่ (นับในการจัดอันดับ)
      </label>
      <ErrorAlert>{error}</ErrorAlert>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onClose}>ยกเลิก</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</button>
      </div>
    </Dialog>
  )
}

// ---------- dialog ยืนยัน (ใช้ทั้ง "ปิดใช้งาน" และ "รีเซ็ตรหัสผ่าน") ----------
function ConfirmDialog({ title, text, confirmLabel, danger, action, onClose, onDone }: {
  title: string
  text: string
  confirmLabel: string
  danger?: boolean
  action: () => Promise<{ temporaryPassword?: string } | null>
  onClose: () => void
  onDone: () => void
}) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<{ temporaryPassword?: string } | null>(null)

  async function run() {
    setSaving(true)
    setError('')
    try {
      const res = await action()
      setResult(res || {})
      onDone()
    } catch (err) {
      setError(asApiError(err).message)
      setSaving(false)
    }
  }

  // ทำสำเร็จแล้ว: ถ้า backend ส่งรหัสผ่านชั่วคราวมา ให้แสดง
  if (result) {
    return (
      <Dialog title="ดำเนินการเรียบร้อย" onClose={onClose} role="alertdialog">
        <p>ทำรายการสำเร็จ</p>
        {result.temporaryPassword && (
          <div className="alert alert-ok">รหัสผ่านชั่วคราว: <b>{result.temporaryPassword}</b> (แจ้งพนักงาน แล้วระบบจะบังคับให้เปลี่ยนเมื่อเข้าสู่ระบบ)</div>
        )}
        <div className="dialog-actions"><button type="button" className="btn btn-primary" onClick={onClose}>ปิด</button></div>
      </Dialog>
    )
  }
  return (
    <Dialog title={title} onClose={onClose} role="alertdialog">
      <p style={{ lineHeight: 1.6, color: 'var(--text-3)' }}>{text}</p>
      <ErrorAlert>{error}</ErrorAlert>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onClose}>ยกเลิก</button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={saving} onClick={run}>
          {saving ? 'กำลังดำเนินการ...' : confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}

// ---------- หน้าหลัก ----------
export default function AdminEmployees() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('') // search ที่ผ่าน debounce แล้ว
  const [department, setDepartment] = useState('')
  const [includeInactive, setIncludeInactive] = useState(true)
  const [page, setPage] = useState(0)
  // dialog = null | { type: 'form' | 'deactivate' | 'reset', employee }
  const [dialog, setDialog] = useState<Dialog | null>(null)

  // รอ 300ms หลังพิมพ์เสร็จค่อยค้นหา (ไม่ยิง API ทุกตัวอักษร)
  useEffect(() => {
    const t = setTimeout(() => { setQuery(search); setPage(0) }, 300)
    return () => clearTimeout(t)
  }, [search])

  const depts = useFetch<string[]>(() => getDepartments().catch(() => DEFAULT_DEPARTMENTS), [])
  const departments = depts.data?.length ? depts.data : DEFAULT_DEPARTMENTS

  const list = useFetch(
    () => getEmployees({ search: query, department, includeInactive, page, size: PAGE_SIZE }),
    [query, department, includeInactive, page],
  )
  const rows = list.data?.content || []
  const total = list.data?.totalElements ?? rows.length
  const from = total === 0 ? 0 : page * PAGE_SIZE + 1

  const closeDialog = () => setDialog(null)
  const savedAndClose = () => { closeDialog(); list.reload() }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>จัดการพนักงาน</h1>
          <p>พนักงานทั้งหมด {total} คน</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setDialog({ type: 'form' })}>
          <Icon.Plus />เพิ่มพนักงาน
        </button>
      </div>

      <div className="controls">
        <label className="search-box">
          <Icon.Search />
          <span style={{ position: 'absolute', left: -9999 }}>ค้นหา</span>
          <input type="search" placeholder="ค้นหาชื่อหรือรหัสพนักงาน" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label className="inline-label">แผนก
          <select className="input" value={department} onChange={(e) => { setDepartment(e.target.value); setPage(0) }}>
            <option value="">ทั้งหมด</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="check" style={{ fontSize: 14 }}>
          <input type="checkbox" checked={includeInactive} onChange={(e) => { setIncludeInactive(e.target.checked); setPage(0) }} />
          แสดงที่ปิดใช้งาน
        </label>
      </div>

      <State loading={list.loading} error={list.error} onRetry={list.reload} empty={rows.length === 0} emptyText="ไม่พบพนักงานตามเงื่อนไขที่เลือก">
        <Table minWidth={680}>
          <thead>
            <tr><th>รหัส</th><th>ชื่อ-นามสกุล</th><th>แผนก</th><th>สถานะ</th><th style={{ textAlign: 'right' }}>จัดการ</th></tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>{e.employeeCode}</td>
                <td style={{ fontWeight: 500 }}>{e.fullName}</td>
                <td>{e.department}</td>
                <td><span className={`badge ${e.active ? 'status-on' : 'status-off'}`}>{e.active ? 'ใช้งานอยู่' : 'ปิดใช้งาน'}</span></td>
                <td className="actions">
                  <button type="button" className="btn-icon" aria-label={`แก้ไข ${e.fullName}`} onClick={() => setDialog({ type: 'form', employee: e })}><Icon.Pencil /></button>
                  <button type="button" className="btn-icon" aria-label={`รีเซ็ตรหัสผ่าน ${e.fullName}`} onClick={() => setDialog({ type: 'reset', employee: e })}><Icon.Key /></button>
                  {e.active && (
                    <button type="button" className="btn-icon danger" aria-label={`ปิดใช้งาน ${e.fullName}`} onClick={() => setDialog({ type: 'deactivate', employee: e })}><Icon.Trash /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        <Pagination page={page} totalPages={list.data?.totalPages ?? 1}
          summary={`แสดง ${from}–${from + rows.length - (rows.length ? 1 : 0)} จาก ${total} คน`} onChange={setPage} />
      </State>

      {dialog?.type === 'form' && (
        <EmployeeFormDialog employee={dialog.employee} departments={departments} onClose={closeDialog} onSaved={savedAndClose} />
      )}
      {dialog?.type === 'deactivate' && (
        <ConfirmDialog
          title="ปิดใช้งานพนักงานคนนี้?" danger confirmLabel="ปิดใช้งาน"
          text={`ปิดใช้งาน ${dialog.employee!.fullName}: ประวัติขาด/ลา/สายจะยังเก็บไว้ แต่จะไม่ถูกนับในการจัดอันดับ เปิดใช้งานกลับได้จากหน้าแก้ไข`}
          action={() => deactivateEmployee(dialog.employee!.id)} onClose={closeDialog} onDone={list.reload}
        />
      )}
      {dialog?.type === 'reset' && (
        <ConfirmDialog
          title="รีเซ็ตรหัสผ่าน?" confirmLabel="รีเซ็ตรหัสผ่าน"
          text={`รีเซ็ตรหัสผ่านของ ${dialog.employee!.fullName} ระบบจะให้พนักงานตั้งรหัสผ่านใหม่เมื่อเข้าสู่ระบบครั้งถัดไป`}
          action={() => resetPassword(dialog.employee!.id)} onClose={closeDialog} onDone={() => {}}
        />
      )}
    </>
  )
}
