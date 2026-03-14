import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    allowedHosts: [
      'desktop-77otlfi.local', 'rung-chuong-vang.local'
    ],  
    host: true, // Để mở port cho LAN
    port: 80
  }
})