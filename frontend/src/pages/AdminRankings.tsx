import { useState } from 'react'
import type { Period, RankingEntry, ScoreRules } from '../types'
import { getRankings, getScoreRules } from '../api/endpoints'
import PeriodControls from '../components/PeriodControls'
import State from '../components/State'
import Table from '../components/Table'
import { useFetch } from '../hooks/useFetch'
import { currentPeriod, periodLabel } from '../utils/date'
import { DEFAULT_RULES, tierOf } from '../utils/score'
import { formatScore } from '../utils/score'
import './pages.css'

const REST_PREVIEW = 5 // ตารางอันดับอื่นๆ แสดงกี่แถวก่อนกด "ดูทั้งหมด"

// แถวเล็กของกลางแถว/ท้ายแถว
function GroupRow({ r, tier }: { r: RankingEntry; tier: 'mid' | 'low' }) {
  return (
    <div className="group-row">
      <div className={`rank-circle tier-${tier}`}>{r.rank}</div>
      <div className="info">
        <div style={{ fontWeight: 600 }}>{r.fullName}</div>
        <div className="sub">{r.department} · ขาด {r.absentCount} · ลา {r.leaveCount} · สาย {r.lateCount}</div>
      </div>
      <div className="score">{formatScore(r.score)}</div>
    </div>
  )
}

export default function AdminRankings() {
  const [period, setPeriod] = useState<Period>({ mode: 'month', ...currentPeriod() })
  const [showAll, setShowAll] = useState(false)

  const ranks = useFetch(() => getRankings(period), [period.mode, period.year, period.month])
  // ค่าที่หักต่อครั้ง ใช้แสดงในแถบสรุป (โหลดไม่ได้ก็ใช้ค่าเริ่มต้น)
  const rules = useFetch<ScoreRules>(() => getScoreRules().catch(() => DEFAULT_RULES), [])
  const r = rules.data || DEFAULT_RULES

  const rows = ranks.data || []
  // แบ่งตาม "ลำดับในรายการ" (ไม่ใช่เลขอันดับ เพราะอันดับเท่ากันได้)
  const top = rows.slice(0, 3)
  const mid = rows.slice(3, 6)
  const low = rows.slice(6, 10)
  const rest = rows.slice(10)
  const restShown = showAll ? rest : rest.slice(0, REST_PREVIEW)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>อันดับวินัยพนักงาน</h1>
          <p>{periodLabel(period)} · พนักงานทั้งหมด {rows.length} คน</p>
        </div>
        <PeriodControls period={period} onChange={setPeriod} />
      </div>

      <div className="chips">
        <span className="chip" style={{ fontWeight: 600 }}>คะแนนเต็ม 100</span>
        <span className="chip">ขาด −{r.absentDeduction}</span>
        <span className="chip">ลา −{r.leaveDeduction}</span>
        <span className="chip">มาสาย −{r.lateDeduction}</span>
        <span className="muted" style={{ padding: '6px 4px' }}>
          {period.mode === 'month' ? 'คะแนนเท่ากันได้อันดับเท่ากัน' : 'คะแนนรายปี = เฉลี่ยคะแนนรายเดือน 12 เดือน'}
        </span>
      </div>

      <State loading={ranks.loading} error={ranks.error} onRetry={ranks.reload} empty={rows.length === 0} emptyText="ยังไม่มีข้อมูลอันดับของช่วงนี้">
        {/* หัวแถว 1-3 */}
        <section className="stack" style={{ gap: 12 }}>
          <h2 className="group-title">หัวแถว <small>อันดับ 1–3</small></h2>
          <div className="top-grid">
            {top.map((p) => (
              <article key={p.employeeCode} className="card top-card">
                <div className="head">
                  <div className="circle">{p.rank}</div>
                  <span className="badge tier-top">หัวแถว</span>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 600 }}>{p.fullName}</div>
                  <div className="muted" style={{ fontSize: 14 }}>{p.employeeCode} · {p.department}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span className="score">{formatScore(p.score)}</span>
                  <span className="muted" style={{ fontSize: 14 }}>/ 100 คะแนน</span>
                </div>
                <div className="mini">
                  <div><div className="l">ขาด</div><b>{p.absentCount} ครั้ง</b></div>
                  <div><div className="l">ลา</div><b>{p.leaveCount} ครั้ง</b></div>
                  <div><div className="l">มาสาย</div><b>{p.lateCount} ครั้ง</b></div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* กลางแถว 4-6 กับ ท้ายแถว 7-10 วางสองคอลัมน์ */}
        <div className="two-col">
          <section className="card">
            <h2 className="group-title">กลางแถว <small>อันดับ 4–6</small></h2>
            {mid.length === 0 ? <div className="state">ไม่มีข้อมูล</div> : mid.map((p) => <GroupRow key={p.employeeCode} r={p} tier="mid" />)}
          </section>
          <section className="card">
            <h2 className="group-title">ท้ายแถว <small>อันดับ 7–10</small></h2>
            {low.length === 0 ? <div className="state">ไม่มีข้อมูล</div> : low.map((p) => <GroupRow key={p.employeeCode} r={p} tier="low" />)}
          </section>
        </div>

        {/* ที่เหลือ */}
        <section className="card stack" style={{ gap: 12 }}>
          <div className="page-head" style={{ alignItems: 'center' }}>
            <h2 style={{ fontSize: 20 }}>อันดับอื่นๆ <small className="muted" style={{ fontSize: 14, fontWeight: 500 }}>ไม่อยู่ในกลุ่ม</small></h2>
            {rest.length > REST_PREVIEW && (
              <button type="button" className="btn" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'ย่อรายการ' : `ดูทั้งหมด ${rows.length} คน`}
              </button>
            )}
          </div>
          {rest.length === 0 ? (
            <div className="state">ไม่มีอันดับอื่นๆ</div>
          ) : (
            <Table minWidth={640}>
              <thead>
                <tr><th>อันดับ</th><th>พนักงาน</th><th>แผนก</th><th className="num">ขาด</th><th className="num">ลา</th><th className="num">สาย</th><th className="num">คะแนน</th></tr>
              </thead>
              <tbody>
                {restShown.map((p) => (
                  <tr key={p.employeeCode}>
                    <td style={{ fontWeight: 600 }}>{p.rank}</td>
                    <td>{p.fullName} <span className="muted" style={{ fontSize: 13 }}>{p.employeeCode}</span></td>
                    <td>{p.department}</td>
                    <td className="num">{p.absentCount}</td><td className="num">{p.leaveCount}</td><td className="num">{p.lateCount}</td>
                    <td className="num" style={{ fontWeight: 700 }}>{formatScore(p.score)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </section>
      </State>
    </>
  )
}
