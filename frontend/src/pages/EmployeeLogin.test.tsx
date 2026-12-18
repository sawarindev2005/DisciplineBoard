import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import * as api from '../api/endpoints'
import { renderApp } from '../test/utils'
import EmployeeLogin from './EmployeeLogin'

// แทนที่ฟังก์ชันใน endpoints ด้วยของปลอม → ไม่ยิง backend จริง
vi.mock('../api/endpoints')
const loginEmployee = vi.mocked(api.loginEmployee)

const routes = { '/me': <div>หน้าพนักงาน</div> }

async function fillAndSubmit(code: string, password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('รหัสพนักงาน'), code)
  await user.type(screen.getByLabelText('รหัสผ่าน'), password)
  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }))
}

beforeEach(() => {
  loginEmployee.mockReset() // ต้องใส่ { } ไม่งั้น beforeEach จะคืนค่า mock ให้ vitest เรียกเป็นฟังก์ชันเก็บกวาด
})

describe('หน้า login พนักงาน', () => {
  it('login สำเร็จ: เก็บ token ใน sessionStorage แล้วไป /me', async () => {
    loginEmployee.mockResolvedValue({ token: 'tok-1', role: 'EMPLOYEE', fullName: 'ธนากร บุญมา', employeeCode: 'EMP003', mustChangePassword: false })
    renderApp(<EmployeeLogin />, { path: '/login', routes })

    await fillAndSubmit('EMP003', 'pass1234')

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/me'))
    expect(loginEmployee).toHaveBeenCalledWith('EMP003', 'pass1234')
    expect(JSON.parse(sessionStorage.getItem('discipline_auth')!)).toMatchObject({ token: 'tok-1', role: 'EMPLOYEE', code: 'EMP003' })
    expect(localStorage.length).toBe(0)
  })

  it('ตัดช่องว่างหน้า-หลังรหัสพนักงานก่อนส่ง', async () => {
    loginEmployee.mockResolvedValue({ token: 't', role: 'EMPLOYEE' })
    renderApp(<EmployeeLogin />, { path: '/login', routes })
    await fillAndSubmit('  EMP003  ', 'pass1234')
    await waitFor(() => expect(loginEmployee).toHaveBeenCalledWith('EMP003', 'pass1234'))
  })

  it('รหัสผิด (401): แสดงข้อความไทย ไม่เก็บ token และอยู่หน้าเดิม', async () => {
    loginEmployee.mockImplementation(async () => { throw new ApiError(401, 'x') })
    renderApp(<EmployeeLogin />, { path: '/login', routes })

    await fillAndSubmit('EMP003', 'wrong')

    expect(await screen.findByRole('alert')).toHaveTextContent('รหัสพนักงานหรือรหัสผ่านไม่ถูกต้อง')
    expect(sessionStorage.getItem('discipline_auth')).toBeNull()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('เซิร์ฟเวอร์ล่ม: แสดงข้อความเชื่อมต่อไม่ได้ (ไม่ใช่ "รหัสผิด")', async () => {
    loginEmployee.mockImplementation(async () => { throw new ApiError(0, 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง') })
    renderApp(<EmployeeLogin />, { path: '/login', routes })
    await fillAndSubmit('EMP003', 'pass1234')
    expect(await screen.findByRole('alert')).toHaveTextContent('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้')
  })

  it('ปุ่ม แสดง/ซ่อน รหัสผ่าน สลับชนิดช่องกรอก', async () => {
    renderApp(<EmployeeLogin />, { path: '/login', routes })
    const user = userEvent.setup()
    const input = screen.getByLabelText('รหัสผ่าน')
    expect(input).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'แสดง' }))
    expect(input).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'ซ่อน' }))
    expect(input).toHaveAttribute('type', 'password')
  })
})
