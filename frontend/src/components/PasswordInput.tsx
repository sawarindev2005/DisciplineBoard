import { useState, type InputHTMLAttributes } from 'react'

// ช่องรหัสผ่านพร้อมปุ่ม แสดง/ซ่อน  (ส่ง prop อื่นๆ เช่น id, value, onChange ต่อให้ <input>)
export default function PasswordInput({ large = false, ...props }: { large?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [shown, setShown] = useState(false)
  return (
    <div className="input-wrap">
      <input {...props} type={shown ? 'text' : 'password'} className={`input ${large ? 'lg' : ''}`} />
      <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)}>
        {shown ? 'ซ่อน' : 'แสดง'}
      </button>
    </div>
  )
}
