import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Lets the ngrok tunnel (rotating *.ngrok-free.app subdomain) through
    // Vite's DNS-rebinding host check for phone testing on another network.
    allowedHosts: ['.ngrok-free.app'],
  },
})
