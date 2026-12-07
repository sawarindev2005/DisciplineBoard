import type { Period } from '../types'

// ปีใน UI แสดงเป็น พ.ศ. แต่ค่าที่เก็บ/ส่งให้ API เป็น ค.ศ. เสมอ

export const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
]

export const toBuddhistYear = (ceYear: number | string) => Number(ceYear) + 543

// เดือน (1-12) และปี ค.ศ. ปัจจุบัน
export function currentPeriod() {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

// ตัวเลือกปีใน dropdown: ปีนี้ย้อนหลัง 5 ปี (value = ค.ศ., label = พ.ศ.)
export function yearOptions() {
  const { year } = currentPeriod()
  return Array.from({ length: 5 }, (_, i) => ({ value: year - i, label: String(toBuddhistYear(year - i)) }))
}

// '2026-12-03' -> '03/12/2569'  (แยกสตริงเอง ไม่ใช้ Date เพื่อเลี่ยงปัญหา timezone)
export function formatThaiDate(isoDate?: string | null) {
  if (!isoDate) return '-'
  const [y, m, d] = String(isoDate).slice(0, 10).split('-')
  return `${d}/${m}/${toBuddhistYear(y)}`
}

// ข้อความหัวหน้า เช่น 'ประจำเดือนธันวาคม 2569' / 'ประจำปี 2569'
export function periodLabel({ mode, year, month }: Period) {
  return mode === 'year'
    ? `ประจำปี ${toBuddhistYear(year)}`
    : `ประจำเดือน${THAI_MONTHS[month - 1]} ${toBuddhistYear(year)}`
}
