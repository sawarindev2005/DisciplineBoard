import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { clearAuth, loadAuth, saveAuth, setUnauthorizedHandler } from '../api/client'
import type { AuthUser, LoginResponse, Role } from '../types'

interface AuthContextValue {
  user: AuthUser | null
  login: (res: LoginResponse & { role: string }) => AuthUser
  logout: () => void
  passwordChanged: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

// เรียกใช้ในคอมโพเนนต์: const { user, login, logout } = useAuth()
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth ต้องใช้ภายใต้ <AuthProvider>')
  return ctx
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // user = null ถ้ายังไม่ login
  const [user, setUser] = useState<AuthUser | null>(() => loadAuth())

  // ถ้า API ตอบ 401 → client ล้าง token แล้วเรียกฟังก์ชันนี้ → user เป็น null → ProtectedRoute เด้งไปหน้า login
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
  }, [])

  // รับผลตอบจาก API login แล้วเก็บลง state + sessionStorage
  function login(res: LoginResponse & { role: string }): AuthUser {
    const auth: AuthUser = {
      token: res.token,
      role: res.role.replace('ROLE_', '') as Role,
      name: res.fullName || res.name || res.username || '',
      code: res.employeeCode || res.username || '',
      mustChangePassword: !!res.mustChangePassword,
    }
    saveAuth(auth)
    setUser(auth)
    return auth
  }

  function logout() {
    clearAuth()
    setUser(null)
  }

  // เปลี่ยนรหัสผ่านสำเร็จแล้ว → ปลดการบังคับเปลี่ยน
  function passwordChanged() {
    if (!user) return
    const next = { ...user, mustChangePassword: false }
    saveAuth(next)
    setUser(next)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, passwordChanged }}>
      {children}
    </AuthContext.Provider>
  )
}
