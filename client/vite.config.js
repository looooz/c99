import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3099,
    proxy: {
      '/api': 'http://localhost:5099',
      '/uploads': 'http://localhost:5099'
    }
  }
})
