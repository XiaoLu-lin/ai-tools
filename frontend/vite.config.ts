import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 开发期由 Vite 代理到本地后端（3000），避免 CORS。
// 注意不设置 changeOrigin：保留浏览器原始 Host，后端 CSRF 校验要求 Origin 与 Host 一致。
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3000' },
      '/uploads': { target: 'http://127.0.0.1:3000' },
      '/healthz': { target: 'http://127.0.0.1:3000' },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-radix': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-hover-card',
            '@radix-ui/react-label',
            '@radix-ui/react-select',
            '@radix-ui/react-slot',
            '@radix-ui/react-switch',
            '@radix-ui/react-tabs',
          ],
          'vendor-ui': ['sonner', 'class-variance-authority', 'clsx', 'tailwind-merge', 'lucide-react'],
          'vendor-markdown': [
            'react-markdown',
            'remark-gfm',
            'remark-breaks',
            'rehype-raw',
            'rehype-sanitize',
          ],
        },
      },
    },
  },
})
