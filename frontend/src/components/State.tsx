import type { ReactNode } from 'react'
import { Icon } from './Icons'

// ข้อความ error สีแดง (ใช้ซ้ำได้ทุกที่)
export function ErrorAlert({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <div className="alert alert-error" role="alert">
      <Icon.Alert />
      <span>{children}</span>
    </div>
  )
}

// ครอบเนื้อหาที่ต้องโหลดจาก API: แสดง loading / error (มีปุ่มลองใหม่) / empty / เนื้อหาจริง
interface StateProps {
  loading: boolean
  error: string
  empty?: boolean
  emptyText?: string
  onRetry?: () => void
  children: ReactNode
}
export default function State({ loading, error, empty, emptyText = 'ไม่พบข้อมูล', onRetry, children }: StateProps) {
  if (loading) {
    return (
      <div className="state" role="status">
        <div className="spinner" />
        <span>กำลังโหลดข้อมูล...</span>
      </div>
    )
  }
  if (error) {
    return (
      <div className="state">
        <ErrorAlert>{error}</ErrorAlert>
        {onRetry && <button type="button" className="btn" onClick={onRetry}>ลองใหม่</button>}
      </div>
    )
  }
  if (empty) return <div className="state">{emptyText}</div>
  return <>{children}</>
}
