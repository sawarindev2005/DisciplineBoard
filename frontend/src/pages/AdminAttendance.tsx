import { useState, type FormEvent } from 'react'
import { asApiError } from '../api/client'
import type { AttendanceEvent, EventType, ScoreRules } from '../types'
import { createEvent, deleteEvent, getEmployees, getEvents, getScoreRules, updateEvent } from '../api/endpoints'
import Dialog from '../components/Dialog'
import { Icon } from '../components/Icons'
import State, { ErrorAlert } from '../components/State'
import Table, { Pagination } from '../components/Table'
import { useFetch } from '../hooks/useFetch'
import { THAI_MONTHS, currentPeriod, formatThaiDate, yearOptions } from '../utils/date'
import { DEFAULT_RULES, EVENT_KEYS, EVENT_TYPES } from '../utils/score'
import './pages.css'

const PAGE_SIZE = 10
const today = () => new Date().toISOString().slice(0, 10) // yyyy-MM-dd (ค.ศ. ตามที่ API ต้องการ)
interface FormState { employeeId: string; eventDate: string; type: EventType; note: string }
const emptyForm = (): FormState => ({ employeeId: '', eventDate: today(), type: 'ABSENT', note: '' })

export default function AdminAttendance() {
  const [filter, setFilter] = useState({ employeeId: '', type: '', ...currentPeriod() })
  const [page, setPage] = useState(0)
  const [form, setForm] = useState<FormState>(emptyForm())
  const [editingId, setEditingId] = useState<number | null>(null) // null = เพิ่มใหม่, มีค่า = กำลังแก้ไขรายการนั้น
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState<AttendanceEvent | null>(null)
  const [deleteError, setDeleteError] = useState('')

  // รายชื่อพนักงานสำหรับ dropdown (ดึงมาทีเดียวเยอะๆ)
  const emps = useFetch(() => getEmployees({ size: 500, includeInactive: false }), [])
  const employees = emps.data?.content || []
  // ค่าหักจาก score-rules (ใช้โชว์ตัวเลขข้างปุ่ม radio และคอลัมน์ "หัก")
  const rulesQ = useFetch<ScoreRules>(() => getScoreRules().catch(() => DEFAULT_RULES), [])
  const rules = rulesQ.data || DEFAULT_RULES

  const events = useFetch(
    () => getEvents({ employeeId: filter.employeeId, year: filter.year, month: filter.month, type: filter.type, page, size: PAGE_SIZE }),
    [filter.employeeId, filter.year, filter.month, filter.type, page],
  )
  const rows = events.data?.content || []
  const total = events.data?.totalElements ?? rows.length
  const from = page * PAGE_SIZE + 1

  const changeFilter = (patch: Partial<typeof filter>) => { setFilter({ ...filter, ...patch }); setPage(0) }
  const points = (type: EventType) => `−${rules[EVENT_TYPES[type].ruleKey]}`

  function startEdit(ev: AttendanceEvent) {
    setEditingId(ev.id)
    setForm({ employeeId: String(ev.employeeId), eventDate: String(ev.eventDate).slice(0, 10), type: ev.type, note: ev.note || '' })
    setFormError('')
  }
  function resetForm() {
    setEditingId(null)
    setForm(emptyForm())
    setFormError('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!form.employeeId) return setFormError('กรุณาเลือกพนักงาน')
    setFormError('')
    setSaving(true)
    try {
      const body = { employeeId: Number(form.employeeId), eventDate: form.eventDate, type: form.type, note: form.note.trim() }
      if (editingId) await updateEvent(editingId, body)
      else await createEvent(body)
      resetForm()
      events.reload()
    } catch (err) {
      const ae = asApiError(err)
      setFormError(ae.status === 409 ? 'พนักงานคนนี้มีบันทึกในวันที่นี้แล้ว' : ae.message)
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleteError('')
    try {
      await deleteEvent(toDelete.id)
      if (editingId === toDelete.id) resetForm()
      setToDelete(null)
      events.reload()
    } catch (err) {
      setDeleteError(asApiError(err).message)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>บันทึกขาด / ลา / สาย</h1>
          <p>บันทึกเหตุการณ์รายวัน คะแนนจะถูกหักตามค่าที่ตั้งไว้ในหน้า “ตั้งค่าคะแนน”</p>
        </div>
      </div>

      <div className="att-layout">
        <section className="att-list">
          {/* ตัวกรอง */}
          <div className="controls">
            <label className="field-label field" style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-2)' }}>พนักงาน
              <select className="input" value={filter.employeeId} onChange={(e) => changeFilter({ employeeId: e.target.value })}>
                <option value="">ทุกคน</option>
                {employees.map((m) => <option key={m.id} value={m.id}>{m.employeeCode} {m.fullName}</option>)}
              </select>
            </label>
            <label className="field-label field" style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-2)' }}>เดือน
              <select className="input" value={filter.month} onChange={(e) => changeFilter({ month: Number(e.target.value) })}>
                {THAI_MONTHS.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
              </select>
            </label>
            <label className="field-label field" style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-2)' }}>ปี
              <select className="input" value={filter.year} onChange={(e) => changeFilter({ year: Number(e.target.value) })}>
                {yearOptions().map((y) => <option key={y.value} value={y.value}>{y.label}</option>)}
              </select>
            </label>
            <label className="field-label field" style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-2)' }}>ประเภท
              <select className="input" value={filter.type} onChange={(e) => changeFilter({ type: e.target.value })}>
                <option value="">ทั้งหมด</option>
                {EVENT_KEYS.map((k) => <option key={k} value={k}>{EVENT_TYPES[k].label}</option>)}
              </select>
            </label>
          </div>

          <State loading={events.loading} error={events.error} onRetry={events.reload} empty={rows.length === 0} emptyText="ไม่มีรายการในช่วงที่เลือก">
            <Table minWidth={620}>
              <thead>
                <tr><th>วันที่</th><th>พนักงาน</th><th>ประเภท</th><th className="num">หัก</th><th>หมายเหตุ</th><th style={{ textAlign: 'right' }}>จัดการ</th></tr>
              </thead>
              <tbody>
                {rows.map((ev) => (
                  <tr key={ev.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatThaiDate(ev.eventDate)}</td>
                    <td><div style={{ fontWeight: 500 }}>{ev.employeeName}</div><div className="muted" style={{ fontSize: 12 }}>{ev.employeeCode}</div></td>
                    <td><span className={`badge ${EVENT_TYPES[ev.type]?.cls}`}>{EVENT_TYPES[ev.type]?.label}</span></td>
                    <td className="num" style={{ fontWeight: 600 }}>{points(ev.type)}</td>
                    <td style={{ color: 'var(--text-3)' }}>{ev.note || '—'}</td>
                    <td className="actions">
                      <button type="button" className="btn-icon" aria-label="แก้ไขรายการ" onClick={() => startEdit(ev)}><Icon.Pencil /></button>
                      <button type="button" className="btn-icon danger" aria-label="ลบรายการ" onClick={() => { setDeleteError(''); setToDelete(ev) }}><Icon.Trash /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination page={page} totalPages={events.data?.totalPages ?? 1}
              summary={`แสดง ${from}–${from + rows.length - 1} จาก ${total} รายการ`} onChange={setPage} />
          </State>
        </section>

        {/* ฟอร์มเพิ่ม/แก้ไข ด้านขวา */}
        <form className="card att-form" aria-label="บันทึกเหตุการณ์" onSubmit={submit}>
          <h2>{editingId ? 'แก้ไขเหตุการณ์' : 'บันทึกเหตุการณ์ใหม่'}</h2>
          <div className="field">
            <label htmlFor="emp">พนักงาน</label>
            <select id="emp" className="input" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} required>
              <option value="">เลือกพนักงาน</option>
              {employees.map((m) => <option key={m.id} value={m.id}>{m.employeeCode} {m.fullName}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="date">วันที่</label>
            <input id="date" type="date" className={`input ${formError.includes('วันที่นี้') ? 'invalid' : ''}`} value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })} required />
          </div>
          <fieldset>
            <legend>ประเภท</legend>
            {EVENT_KEYS.map((key) => { const t = EVENT_TYPES[key]; return (
              <label key={key} className={`radio-opt ${form.type === key ? 'on' : ''}`}>
                <span>
                  <input type="radio" name="type" value={key} checked={form.type === key} onChange={() => setForm({ ...form, type: key })} />
                  {t.label}
                </span>
                <b>{points(key)}</b>
              </label>
            )})}
          </fieldset>
          <div className="field">
            <label htmlFor="note">หมายเหตุ <span className="muted" style={{ fontWeight: 400 }}>(ไม่บังคับ)</span></label>
            <textarea id="note" className="input" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
          <ErrorAlert>{formError}</ErrorAlert>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</button>
          {editingId && <button type="button" className="btn" onClick={resetForm}>ยกเลิกการแก้ไข</button>}
        </form>
      </div>

      {toDelete && (
        <Dialog title="ลบรายการนี้?" role="alertdialog" onClose={() => setToDelete(null)}>
          <p style={{ lineHeight: 1.6, color: 'var(--text-3)' }}>
            ลบ{EVENT_TYPES[toDelete.type]?.label}ของ {toDelete.employeeName} วันที่ {formatThaiDate(toDelete.eventDate)} คะแนนของพนักงานจะถูกคำนวณใหม่
          </p>
          <ErrorAlert>{deleteError}</ErrorAlert>
          <div className="dialog-actions">
            <button type="button" className="btn" onClick={() => setToDelete(null)}>ยกเลิก</button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete}>ลบรายการ</button>
          </div>
        </Dialog>
      )}
    </>
  )
}
