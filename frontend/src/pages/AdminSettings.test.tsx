import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/endpoints'
import { renderApp } from '../test/utils'
import AdminSettings from './AdminSettings'

vi.mock('../api/endpoints')
const getScoreRules = vi.mocked(api.getScoreRules)
const updateScoreRules = vi.mocked(api.updateScoreRules)

beforeEach(() => {
  getScoreRules.mockReset().mockResolvedValue({ absentDeduction: 5, leaveDeduction: 1, lateDeduction: 10 })
  updateScoreRules.mockReset()
})

// userEvent.clear + type = แทนค่าในช่อง
async function setValue(label: string, value: string) {
  const user = userEvent.setup()
  const input = screen.getByLabelText(label)
  await user.clear(input)
  await user.type(input, value)
}

describe('หน้าตั้งค่าคะแนน', () => {
  it('โหลดค่าปัจจุบันมาใส่ช่อง และคำนวณตัวอย่าง (100−5−2−10 = 83)', async () => {
    renderApp(<AdminSettings />)
    expect(await screen.findByLabelText('ขาด')).toHaveValue(5)
    expect(screen.getByLabelText('ลา')).toHaveValue(1)
    expect(screen.getByLabelText('มาสาย')).toHaveValue(10)
    expect(screen.getByText(/83 คะแนน/)).toBeInTheDocument()
  })

  it('ตัวอย่างเปลี่ยนสดตามที่พิมพ์', async () => {
    renderApp(<AdminSettings />)
    await screen.findByLabelText('ขาด')
    await setValue('ลา', '4') // 100 − 5 − (4×2) − 10 = 77
    expect(screen.getByText(/77 คะแนน/)).toBeInTheDocument()
  })

  it('บันทึก: ส่งค่าเป็นตัวเลขให้ API แล้วแจ้งสำเร็จ', async () => {
    updateScoreRules.mockResolvedValue({ absentDeduction: 6, leaveDeduction: 1, lateDeduction: 10 })
    renderApp(<AdminSettings />)
    await screen.findByLabelText('ขาด')
    await setValue('ขาด', '6')
    await userEvent.setup().click(screen.getByRole('button', { name: 'บันทึก' }))
    await waitFor(() => expect(updateScoreRules).toHaveBeenCalledWith({ absentDeduction: 6, leaveDeduction: 1, lateDeduction: 10 }))
    expect(await screen.findByText('บันทึกเรียบร้อยแล้ว')).toBeInTheDocument()
  })

  it('ช่องว่าง: ปุ่มบันทึกกดไม่ได้ และมีข้อความเตือน', async () => {
    renderApp(<AdminSettings />)
    await screen.findByLabelText('ขาด')
    await userEvent.setup().clear(screen.getByLabelText('ขาด'))
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('จำนวนเต็มตั้งแต่ 0')
  })

  it('คืนค่าเดิม (5/1/10) ใส่ค่าเริ่มต้นกลับช่อง โดยยังไม่บันทึก', async () => {
    getScoreRules.mockResolvedValue({ absentDeduction: 9, leaveDeduction: 9, lateDeduction: 9 })
    renderApp(<AdminSettings />)
    await screen.findByLabelText('ขาด')
    await userEvent.setup().click(screen.getByRole('button', { name: /คืนค่าเดิม/ }))
    expect(screen.getByLabelText('ขาด')).toHaveValue(5)
    expect(screen.getByLabelText('มาสาย')).toHaveValue(10)
    expect(updateScoreRules).not.toHaveBeenCalled()
  })

  it('โหลดไม่สำเร็จ: แสดง error ไทย + ปุ่มลองใหม่', async () => {
    const { ApiError } = await import('../api/client')
    getScoreRules.mockImplementation(async () => { throw new ApiError(0, 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง') })
    renderApp(<AdminSettings />)
    expect(await screen.findByRole('alert')).toHaveTextContent('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้')
    expect(screen.getByRole('button', { name: 'ลองใหม่' })).toBeInTheDocument()
  })
})
