import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  // ตั้งค่าเทส: jsdom = เบราว์เซอร์จำลอง, setupFiles = โค้ดที่รันก่อนทุกไฟล์เทส
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    css: false,
  },
})
