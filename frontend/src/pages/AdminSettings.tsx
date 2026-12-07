import { useEffect, useState, type FormEvent } from 'react'
import { asApiError } from '../api/client'
import type { ScoreRules } from '../types'
import { getScoreRules, updateScoreRules } from '../api/endpoints'
import { Icon } from '../components/Icons'
import State, { ErrorAlert } from '../components/State'
import { useFetch } from '../hooks/useFetch'
import { DEFAULT_RULES } from '../utils/score'
import './pages.css'

type FormValues = Record<keyof ScoreRules, string>
const FIELDS: { key: keyof ScoreRules; label: string; id: string }[] = [
  { key: 'absentDeduction', label: 'ขาด', id: 'absent' },
  { key: 'leaveDeduction', label: 'ลา', id: 'leave' },
  { key: 'lateDeduction', label: 'มาสาย', id: 'late' },
]

// แปลงค่าตัวเลขจาก API เป็น string สำหรับใส่ในช่อง input
const toForm = (r: ScoreRules): FormValues => ({
  absentDeduction: String(r.absentDeduction),
  leaveDeduction: String(r.leaveDeduction),
  lateDeduction: String(r.lateDeduction),
})

export default function AdminSettings() {
  const rules = useFetch<ScoreRules>(getScoreRules, [])
  // เก็บค่าในช่องเป็น string เพื่อให้พิมพ์ลบ/ว่างได้ระหว่างแก้
  const [form, setForm] = useState<FormValues | null>(null)
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  // โหลดค่าจาก API เสร็จแล้วเอามาใส่ฟอร์ม
  useEffect(() => {
    const d = rules.data
    if (d) setForm(toForm(d))
  }, [rules.data])

  const num = (key: keyof ScoreRules) => Number(form?.[key]) || 0
  const valid = form && FIELDS.every((f) => form[f.key] !== '' && Number.isInteger(Number(form[f.key])) && Number(form[f.key]) >= 0)

  async function save(e: FormEvent) {
    e.preventDefault()
    setSaveError('')
    setSaved(false)
    setSaving(true)
    try {
      await updateScoreRules({ absentDeduction: num('absentDeduction'), leaveDeduction: num('leaveDeduction'), lateDeduction: num('lateDeduction') })
      setSaved(true)
    } catch (err) {
      setSaveError(asApiError(err).message)
    } finally {
      setSaving(false)
    }
  }

  // ตัวอย่างคำนวณสด: ขาด 1 ครั้ง ลา 2 ครั้ง มาสาย 1 ครั้ง
  const example = 100 - num('absentDeduction') * 1 - num('leaveDeduction') * 2 - num('lateDeduction') * 1

  return (
    <>
      <div className="page-head">
        <div>
          <h1>ตั้งค่าคะแนน</h1>
          <p>กำหนดคะแนนที่หักต่อการขาด ลา มาสาย แต่ละครั้ง</p>
        </div>
      </div>

      <State loading={rules.loading} error={rules.error} onRetry={rules.reload}>
        {form && (
          <form className="card stack" style={{ gap: 16 }} onSubmit={save}>
            <h2 style={{ fontSize: 19 }}>คะแนนที่หักต่อครั้ง</h2>
            <div className="rule-grid">
              {FIELDS.map((f) => (
                <div className="rule-box" key={f.key}>
                  <label htmlFor={f.id}>{f.label}</label>
                  <div className="row">
                    <span style={{ fontSize: 20, fontWeight: 600 }}>−</span>
                    <input id={f.id} type="number" min="0" step="1" className="input" value={form[f.key]}
                      onChange={(e) => { setForm({ ...form, [f.key]: e.target.value }); setSaved(false) }} />
                    <span style={{ fontSize: 14, whiteSpace: 'nowrap' }}>คะแนน</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="example" aria-live="polite">
              <span className="muted">ตัวอย่างการคิด:</span> ขาด 1 ครั้ง ลา 2 ครั้ง มาสาย 1 ครั้ง → 100 − {num('absentDeduction')} − {num('leaveDeduction') * 2} − {num('lateDeduction')} = <strong>{example} คะแนน</strong>
            </div>

            <div className="alert alert-warn" role="note">
              <Icon.Warn />
              <span>อันดับคำนวณใหม่ทุกครั้งที่เปิดดู การแก้ค่านี้จึงเปลี่ยนคะแนนของทุกเดือนย้อนหลังด้วย</span>
            </div>

            {!valid && <ErrorAlert>กรุณากรอกคะแนนเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไปให้ครบทั้ง 3 ช่อง</ErrorAlert>}
            <ErrorAlert>{saveError}</ErrorAlert>
            {saved && <div className="alert alert-ok" role="status">บันทึกเรียบร้อยแล้ว</div>}

            <div className="dialog-actions">
              <button type="button" className="btn"
                onClick={() => setForm(toForm(DEFAULT_RULES))}>
                คืนค่าเดิม (5 / 1 / 10)
              </button>
              <button type="submit" className="btn btn-primary" disabled={!valid || saving}>{saving ? 'กำลังบันทึก...' : 'บันทึก'}</button>
            </div>
          </form>
        )}
      </State>

      <section className="card stack" style={{ gap: 12 }}>
        <h2 style={{ fontSize: 19 }}>การแบ่งกลุ่มอันดับ</h2>
        <div className="tier-grid">
          <div className="tier-top"><b>หัวแถว</b>อันดับ 1–3</div>
          <div className="tier-mid"><b>กลางแถว</b>อันดับ 4–6</div>
          <div className="tier-low"><b>ท้ายแถว</b>อันดับ 7–10</div>
        </div>
        <p className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
          คะแนนเท่ากันได้อันดับเท่ากัน · รายปีใช้ค่าเฉลี่ยคะแนน 12 เดือน · ส่วนนี้แสดงอย่างเดียว แก้ได้ในโค้ด
        </p>
      </section>
    </>
  )
}
