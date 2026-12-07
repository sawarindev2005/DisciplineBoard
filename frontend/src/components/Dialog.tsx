import { useEffect, type FormEvent, type ReactNode } from 'react'

// กล่อง dialog ทั่วไป: พื้นหลังมืด + กล่องขาว กด Esc เพื่อปิดได้ (ถ้า onClose ไม่ถูกส่งมา = ปิดไม่ได้ เช่นบังคับเปลี่ยนรหัสผ่าน)
// asForm = true ให้ครอบด้วย <form> แล้วใช้ onSubmit
interface DialogProps {
  title: string
  onClose?: () => void
  onSubmit?: () => void
  role?: 'dialog' | 'alertdialog'
  children: ReactNode
}
export default function Dialog({ title, onClose, onSubmit, role = 'dialog', children }: DialogProps) {
  useEffect(() => {
    if (!onClose) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const Wrapper = onSubmit ? 'form' : 'div'
  return (
    <div className="overlay">
      <Wrapper
        className="dialog"
        role={role}
        aria-modal="true"
        aria-label={title}
        onSubmit={onSubmit && ((e: FormEvent) => { e.preventDefault(); onSubmit() })}
      >
        <h2>{title}</h2>
        {children}
      </Wrapper>
    </div>
  )
}
