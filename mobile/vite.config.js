import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // 示例报告取自仓库根目录的 index.html
  server: { fs: { allow: ['..'] } },
  build: { target: ['chrome87', 'safari16'] },
});
