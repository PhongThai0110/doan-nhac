import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base: './' => đường dẫn tương đối, nên bản build chạy được ở bất kỳ đâu:
// tên miền gốc (Vercel, Netlify, VPS) lẫn thư mục con (https://<user>.github.io/doan-nhac/).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200, // kho nhạc ~330 KB nằm chung trong bundle
  },
})
