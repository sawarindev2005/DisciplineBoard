import type { ReactNode } from 'react'

// ตารางที่เลื่อนแนวนอนได้เมื่อจอแคบ: ใส่ <thead>/<tbody> เป็น children
export default function Table({ minWidth = 640, children }: { minWidth?: number; children: ReactNode }) {
  return (
    <div className="table-wrap">
      <table className="table" style={{ minWidth }}>{children}</table>
    </div>
  )
}

// ปุ่มก่อนหน้า/ถัดไป (page เริ่มที่ 0 ตาม Spring)
export function Pagination({ page, totalPages, summary, onChange }: { page: number; totalPages: number; summary: string; onChange: (page: number) => void }) {
  return (
    <div className="pagination">
      <span>{summary}</span>
      <div>
        <button type="button" className="btn" disabled={page <= 0} onClick={() => onChange(page - 1)}>ก่อนหน้า</button>
        <span>หน้า {page + 1} / {Math.max(totalPages, 1)}</span>
        <button type="button" className="btn" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>ถัดไป</button>
      </div>
    </div>
  )
}
