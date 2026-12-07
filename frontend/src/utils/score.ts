import type { EventType, ScoreRules } from '../types'

// คะแนนเต็มเลขจำนวนเต็มโชว์ตรงๆ (95) ส่วนค่าเฉลี่ยรายปีโชว์ทศนิยม 2 ตำแหน่ง (98.75)
export function formatScore(score?: number | null) {
  if (score === null || score === undefined) return '-'
  const n = Number(score)
  return Number.isInteger(n) ? String(n) : n.toFixed(2)
}

// แบ่งกลุ่มตามอันดับ: 1-3 หัวแถว, 4-6 กลางแถว, 7-10 ท้ายแถว (เกินนั้นไม่มีกลุ่ม)
export function tierOf(rank: number): { key: 'top' | 'mid' | 'low'; label: string } | null {
  if (rank <= 3) return { key: 'top', label: 'หัวแถว' }
  if (rank <= 6) return { key: 'mid', label: 'กลางแถว' }
  if (rank <= 10) return { key: 'low', label: 'ท้ายแถว' }
  return null
}

// ประเภทเหตุการณ์ ขาด/ลา/สาย: ruleKey = ชื่อฟิลด์ใน score-rules
export const EVENT_TYPES: Record<EventType, { label: string; ruleKey: keyof ScoreRules; cls: string }> = {
  ABSENT: { label: 'ขาด', ruleKey: 'absentDeduction', cls: 'type-absent' },
  LEAVE: { label: 'ลา', ruleKey: 'leaveDeduction', cls: 'type-leave' },
  LATE: { label: 'มาสาย', ruleKey: 'lateDeduction', cls: 'type-late' },
}
export const EVENT_KEYS = Object.keys(EVENT_TYPES) as EventType[]
export const DEFAULT_RULES: ScoreRules = { absentDeduction: 5, leaveDeduction: 1, lateDeduction: 10 }
