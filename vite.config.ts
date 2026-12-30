import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// 設定相對路徑 base: './'，方便部署到 GitHub Pages 子路徑
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
