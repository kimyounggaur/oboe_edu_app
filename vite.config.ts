import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// 웹 서버의 루트나 하위 경로에 dist/를 그대로 둘 수 있게 한다.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', assetsDir: 'app', target: ['es2020', 'safari15'] },
});
