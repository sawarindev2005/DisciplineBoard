import type { Period } from '../types'
import { THAI_MONTHS, yearOptions } from '../utils/date'

// ตัวเลือกช่วงเวลา: สลับ รายเดือน/รายปี + เลือกเดือน + เลือกปี (แสดง พ.ศ. แต่ value เป็น ค.ศ.)
// period = { mode: 'month' | 'year', year, month }
export default function PeriodControls({ period, onChange }: { period: Period; onChange: (p: Period) => void }) {
  const set = (patch: Partial<Period>) => onChange({ ...period, ...patch })
  return (
    <div className="controls">
      <div className="seg">
        <button type="button" aria-pressed={period.mode === 'month'} onClick={() => set({ mode: 'month' })}>รายเดือน</button>
        <button type="button" aria-pressed={period.mode === 'year'} onClick={() => set({ mode: 'year' })}>รายปี</button>
      </div>
      {period.mode === 'month' && (
        <label className="inline-label">เดือน
          <select className="input" value={period.month} onChange={(e) => set({ month: Number(e.target.value) })}>
            {THAI_MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>
        </label>
      )}
      <label className="inline-label">ปี
        <select className="input" value={period.year} onChange={(e) => set({ year: Number(e.target.value) })}>
          {yearOptions().map((y) => <option key={y.value} value={y.value}>{y.label}</option>)}
        </select>
      </label>
    </div>
  )
}
