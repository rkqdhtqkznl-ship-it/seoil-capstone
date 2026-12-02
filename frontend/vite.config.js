import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// 카카오 개발자 콘솔에 등록한 도메인(http://localhost:3000)과 맞추기 위해 포트를 3000으로 고정합니다.
export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
  // 단위 테스트 페이지(tests/test.html)도 함께 빌드해서 Vercel Preview URL 뒤에 /tests/test.html 로 열 수 있게 합니다.
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        test: fileURLToPath(new URL('./tests/test.html', import.meta.url)),
      },
    },
  },
})
