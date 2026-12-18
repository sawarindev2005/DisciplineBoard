import { describe, expect, it } from 'vitest'
import { DEFAULT_RULES, EVENT_KEYS, EVENT_TYPES, formatScore, tierOf } from './score'

describe('formatScore', () => {
  it('จำนวนเต็มแสดงไม่มีทศนิยม', () => {
    expect(formatScore(95)).toBe('95')
    expect(formatScore(100)).toBe('100')
    expect(formatScore(95.0)).toBe('95')
  })
  it('ทศนิยมแสดง 2 ตำแหน่ง', () => {
    expect(formatScore(98.75)).toBe('98.75')
    expect(formatScore(99.5)).toBe('99.50')
  })
  it('ไม่มีค่าแสดง -', () => {
    expect(formatScore(null)).toBe('-')
    expect(formatScore(undefined)).toBe('-')
  })
})

describe('tierOf (ขอบเขตของแต่ละกลุ่ม)', () => {
  // it.each = เขียนเคสหลายค่าในเทสเดียว
  it.each([
    [1, 'top'], [3, 'top'],
    [4, 'mid'], [6, 'mid'],
    [7, 'low'], [10, 'low'],
  ])('อันดับ %i อยู่กลุ่ม %s', (rank, key) => {
    expect(tierOf(rank)?.key).toBe(key)
  })
  it('อันดับเกิน 10 ไม่มีกลุ่ม', () => {
    expect(tierOf(11)).toBeNull()
    expect(tierOf(50)).toBeNull()
  })
  it('ป้ายชื่อภาษาไทยถูกต้อง', () => {
    expect(tierOf(1)?.label).toBe('หัวแถว')
    expect(tierOf(5)?.label).toBe('กลางแถว')
    expect(tierOf(8)?.label).toBe('ท้ายแถว')
  })
})

describe('ประเภทเหตุการณ์และค่าเริ่มต้น', () => {
  it('มี 3 ประเภท และแต่ละอันผูกกับฟิลด์ของ score-rules ที่มีอยู่จริง', () => {
    expect(EVENT_KEYS).toEqual(['ABSENT', 'LEAVE', 'LATE'])
    for (const key of EVENT_KEYS) {
      expect(DEFAULT_RULES).toHaveProperty(EVENT_TYPES[key].ruleKey)
    }
  })
  it('ค่าเริ่มต้น 5 / 1 / 10', () => {
    expect(DEFAULT_RULES).toEqual({ absentDeduction: 5, leaveDeduction: 1, lateDeduction: 10 })
  })
})
