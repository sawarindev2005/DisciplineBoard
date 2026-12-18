// รันก่อนทุกไฟล์เทส
import '@testing-library/jest-dom/vitest' // เพิ่ม matcher เช่น toBeInTheDocument()
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup() // ล้างหน้าจอจำลองหลังเทสแต่ละข้อ
  sessionStorage.clear() // ไม่ให้ token จากเทสหนึ่งรั่วไปอีกเทส
})
