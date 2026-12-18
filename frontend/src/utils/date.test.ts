import { afterEach, describe, expect, it, vi } from 'vitest'
import { currentPeriod, formatThaiDate, periodLabel, toBuddhistYear, yearOptions } from './date'

// รูปแบบการเขียนเทส: describe = กลุ่ม, it = เทส 1 ข้อ, expect = ตรวจผล
describe('toBuddhistYear', () => {
  it('บวก 543 จาก ค.ศ. เป็น พ.ศ.', () => {
    expect(toBuddhistYear(2026)).toBe(2569)
  })
  it('รับค่าที่เป็น string ได้ (มาจากสตริงวันที่)', () => {
    expect(toBuddhistYear('2026')).toBe(2569)
  })
})

describe('formatThaiDate', () => {
  it('แปลง yyyy-MM-dd (ค.ศ.) เป็น dd/MM/พ.ศ.', () => {
    expect(formatThaiDate('2026-12-03')).toBe('03/12/2569')
  })
  it('ไม่เพี้ยนวันที่ตอนต้นเดือน/สิ้นปี (ไม่พึ่ง timezone)', () => {
    expect(formatThaiDate('2026-01-01')).toBe('01/01/2569')
    expect(formatThaiDate('2026-12-31')).toBe('31/12/2569')
  })
  it('ตัดส่วนเวลาทิ้งถ้ามี', () => {
    expect(formatThaiDate('2026-12-03T23:30:00')).toBe('03/12/2569')
  })
  it('ค่าว่างแสดง -', () => {
    expect(formatThaiDate(null)).toBe('-')
    expect(formatThaiDate(undefined)).toBe('-')
  })
})

describe('periodLabel', () => {
  it('รายเดือน', () => {
    expect(periodLabel({ mode: 'month', year: 2026, month: 12 })).toBe('ประจำเดือนธันวาคม 2569')
    expect(periodLabel({ mode: 'month', year: 2026, month: 1 })).toBe('ประจำเดือนมกราคม 2569')
  })
  it('รายปี', () => {
    expect(periodLabel({ mode: 'year', year: 2026, month: 5 })).toBe('ประจำปี 2569')
  })
})

describe('yearOptions / currentPeriod (ใช้นาฬิกาปลอม)', () => {
  afterEach(() => vi.useRealTimers())

  it('ให้ 5 ปีล่าสุด: value เป็น ค.ศ. label เป็น พ.ศ.', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 6)) // 6 ธ.ค. 2026
    const options = yearOptions()
    expect(options).toHaveLength(5)
    expect(options[0]).toEqual({ value: 2026, label: '2569' })
    expect(options[4]).toEqual({ value: 2022, label: '2565' })
  })
  it('currentPeriod คืนปี ค.ศ. และเดือน 1-12', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 6))
    expect(currentPeriod()).toEqual({ year: 2026, month: 12 })
  })
})
