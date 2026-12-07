import { useState } from 'react'
import type { Period } from '../types'
import { getMyScore, getTop10 } from '../api/endpoints'
import ChangePasswordDialog from '../components/ChangePasswordDialog'
import { Icon } from '../components/Icons'
import PeriodControls from '../components/PeriodControls'
import State from '../components/State'
import TierBadge from '../components/TierBadge'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { currentPeriod, periodLabel } from '../utils/date'
import { formatScore, tierOf } from '../utils/score'
import './pages.css'

export default function EmployeeHome() {
  const { user: authUser, logout } = useAuth()
  const user = authUser! // ProtectedRoute รับประกันว่า login แล้ว
  const [period, setPeriod] = useState<Period>({ mode: 'month', ...currentPeriod() })
  const [showPw, setShowPw] = useState(false)

  // โหลดคะแนนตัวเอง + 10 อันดับแรก ใหม่ทุกครั้งที่เปลี่ยนช่วงเวลา
  const deps = [period.mode, period.year, period.month]
  const me = useFetch(() => getMyScore(period), deps)
  const top = useFetch(() => getTop10(period), deps)

  const data = me.data
  const board = top.data || []

  return (
    <div>
      <header className="top-header">
        <div className="brand">
          <div className="logo"><Icon.Logo /></div>
          ระบบจัดอันดับวินัยพนักงาน
        </div>
        <div className="who">
          <span className="muted" style={{ fontSize: 14 }}>{user.name} · {user.code}</span>
          <button type="button" className="btn" onClick={() => setShowPw(true)}>เปลี่ยนรหัสผ่าน</button>
          <button type="button" className="btn" onClick={logout}>ออกจากระบบ</button>
        </div>
      </header>

      <main className="emp-main">
        <div className="page-head">
          <div>
            <h1>สวัสดี {user.name}</h1>
            <p>ผล{periodLabel(period)}{period.mode === 'year' ? ' (เฉลี่ยรายเดือน)' : ''}</p>
          </div>
          <PeriodControls period={period} onChange={setPeriod} />
        </div>

        {/* การ์ดคะแนนของตัวเอง */}
        <section className="card me-card" aria-label="คะแนนของคุณ">
          <State loading={me.loading} error={me.error} onRetry={me.reload} empty={!data} emptyText="ยังไม่มีข้อมูลคะแนนของช่วงนี้">
            {data && (
              <>
                <div style={{ flex: '1 1 220px' }}>
                  <span className="muted" style={{ fontSize: 14 }}>คะแนนวินัยของคุณ</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
                    <span className="big-score">{formatScore(data.score)}</span>
                    <span className="muted">/ 100</span>
                  </div>
                </div>
                <div style={{ flex: '1 1 200px' }}>
                  <span className="muted" style={{ fontSize: 14 }}>อันดับของคุณ</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                    <span className="big-rank">{data.rank}</span>
                    <TierBadge rank={data.rank} />
                  </div>
                </div>
                <div className="counts">
                  <div className="count-box"><div className="l">ขาด</div><div className="v">{data.absentCount ?? 0} <small>ครั้ง</small></div></div>
                  <div className="count-box"><div className="l">ลา</div><div className="v">{data.leaveCount ?? 0} <small>ครั้ง</small></div></div>
                  <div className="count-box"><div className="l">มาสาย</div><div className="v">{data.lateCount ?? 0} <small>ครั้ง</small></div></div>
                </div>
              </>
            )}
          </State>
        </section>

        {/* 10 อันดับแรก: โชว์แค่ชื่อ + คะแนน (ไม่โชว์ข้อมูลคนอื่นเพิ่ม) */}
        <section className="card" aria-label="10 อันดับแรก">
          <h2 style={{ fontSize: 20 }}>10 อันดับแรกของบริษัท</h2>
          <p className="muted" style={{ fontSize: 14, margin: '4px 0 8px' }}>
            แสดงเฉพาะชื่อและคะแนน รายละเอียดการขาด ลา มาสาย ของคนอื่นไม่แสดง
          </p>
          <State loading={top.loading} error={top.error} onRetry={top.reload} empty={board.length === 0} emptyText="ยังไม่มีข้อมูลอันดับ">
            {board.map((r, i) => {
              const tier = tierOf(r.rank)
              return (
                <div key={`${r.rank}-${i}`} className={`board-row ${r.me ? 'me' : ''}`}>
                  <div className={`rank-circle ${tier ? `tier-${tier.key}` : ''}`}>{r.rank}</div>
                  <div style={{ flex: 1, minWidth: 0, fontWeight: 600 }}>
                    {r.fullName}
                    {r.me && <span className="me-tag">คุณ</span>}
                  </div>
                  <TierBadge rank={r.rank} />
                  <div style={{ width: 64, textAlign: 'right', fontSize: 20, fontWeight: 700 }}>{formatScore(r.score)}</div>
                </div>
              )
            })}
          </State>
        </section>
      </main>

      {showPw && <ChangePasswordDialog onClose={() => setShowPw(false)} />}
    </div>
  )
}
