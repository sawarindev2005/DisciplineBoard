import { tierOf } from '../utils/score'

// ป้ายกลุ่ม หัวแถว/กลางแถว/ท้ายแถว ตามอันดับ (อันดับเกิน 10 ไม่แสดง)
export default function TierBadge({ rank }: { rank: number }) {
  const tier = tierOf(rank)
  if (!tier) return null
  return <span className={`badge tier-${tier.key}`}>{tier.label}</span>
}
