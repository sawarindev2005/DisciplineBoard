import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import * as api from '../api/endpoints'
import { loginAs, renderApp } from '../test/utils'
import ChangePasswordDialog from './ChangePasswordDialog'

vi.mock('../api/endpoints')
const changePassword = vi.mocked(api.changePassword)

async function fill(oldPw: string, newPw: string, newPw2: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('รหัสผ่านเดิม'), oldPw)
  await user.type(screen.getByLabelText('รหัสผ่านใหม่'), newPw)
  await user.type(screen.getByLabelText('ยืนยันรหัสผ่านใหม่'), newPw2)
  await user.click(screen.getByRole('button', { name: 'บันทึก' }))
}

beforeEach(() => {
  changePassword.mockReset()
  loginAs()
})

describe('ChangePasswordDialog: ตรวจก่อนส่ง (ต้องไม่ยิง API)', () => {
  it('รหัสใหม่สั้นกว่า 8 ตัว', async () => {
    renderApp(<ChangePasswordDialog onClose={() => {}} />)
    await fill('oldpass123', 'short', 'short')
    expect(await screen.findByRole('alert')).toHaveTextContent('อย่างน้อย 8 ตัวอักษร')
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('ยืนยันรหัสผ่านไม่ตรง', async () => {
    renderApp(<ChangePasswordDialog onClose={() => {}} />)
    await fill('oldpass123', 'newpass1234', 'newpass9999')
    expect(await screen.findByRole('alert')).toHaveTextContent('ยืนยันรหัสผ่านใหม่ไม่ตรงกัน')
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('รหัสใหม่ซ้ำกับรหัสเดิม', async () => {
    renderApp(<ChangePasswordDialog onClose={() => {}} />)
    await fill('samepass123', 'samepass123', 'samepass123')
    expect(await screen.findByRole('alert')).toHaveTextContent('ต้องไม่ซ้ำกับรหัสผ่านเดิม')
    expect(changePassword).not.toHaveBeenCalled()
  })
})

describe('ChangePasswordDialog: ส่งไป API', () => {
  it('สำเร็จ: เรียก API ด้วยค่าที่กรอก แล้วปิด dialog', async () => {
    changePassword.mockResolvedValue(null)
    const onClose = vi.fn()
    renderApp(<ChangePasswordDialog onClose={onClose} />)
    await fill('oldpass123', 'newpass1234', 'newpass1234')
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(changePassword).toHaveBeenCalledWith('oldpass123', 'newpass1234')
  })

  it('สำเร็จตอนถูกบังคับ: ปลด mustChangePassword ใน sessionStorage', async () => {
    loginAs({ mustChangePassword: true })
    changePassword.mockResolvedValue(null)
    renderApp(<ChangePasswordDialog forced />)
    await fill('oldpass123', 'newpass1234', 'newpass1234')
    await waitFor(() => expect(JSON.parse(sessionStorage.getItem('discipline_auth')!).mustChangePassword).toBe(false))
  })

  it('รหัสเดิมผิด (400): แสดงข้อความ และไม่ปิด dialog', async () => {
    changePassword.mockImplementation(async () => { throw new ApiError(400, 'x') })
    const onClose = vi.fn()
    renderApp(<ChangePasswordDialog onClose={onClose} />)
    await fill('wrongold1', 'newpass1234', 'newpass1234')
    expect(await screen.findByRole('alert')).toHaveTextContent('รหัสผ่านเดิมไม่ถูกต้อง')
    expect(onClose).not.toHaveBeenCalled()
  })
})
