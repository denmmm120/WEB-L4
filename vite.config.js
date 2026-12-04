import { defineConfig } from 'vite';
import { ViteEjsPlugin } from 'vite-plugin-ejs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  plugins: [
    ViteEjsPlugin(),
  ],
  css: {
    preprocessorOptions: {
      scss: { api: 'modern-compiler' },
    },
    devSourcemap: true,
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        assets: resolve(root, 'assets.html'),
        assetDetails: resolve(root, 'asset-details.html'),
        profile: resolve(root, 'profile.html'),
      },
    },
  },
});
