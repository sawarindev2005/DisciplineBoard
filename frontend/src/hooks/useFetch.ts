import { useEffect, useState } from 'react'

interface FetchState<T> {
  data: T | null
  loading: boolean
  error: string
}

// hook ช่วยโหลดข้อมูล: คืน { data, loading, error, reload }
// fetcher = ฟังก์ชันที่คืน Promise<T>, deps = ค่าที่ถ้าเปลี่ยนให้โหลดใหม่ (เหมือน useEffect)
export function useFetch<T>(fetcher: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<FetchState<T>>({ data: null, loading: true, error: '' })
  const [tick, setTick] = useState(0) // เพิ่มค่าเพื่อสั่งโหลดซ้ำ

  useEffect(() => {
    let cancelled = false // กันผลของคำขอเก่ามาทับคำขอใหม่
    setState((s) => ({ ...s, loading: true, error: '' }))
    fetcher()
      .then((data) => !cancelled && setState({ data, loading: false, error: '' }))
      .catch((err: Error) => !cancelled && setState({ data: null, loading: false, error: err.message }))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  return { ...state, reload: () => setTick((t) => t + 1) }
}
