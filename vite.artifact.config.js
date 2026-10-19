import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Claude のアーティファクト（スマホで見る用の公開ページ）に載せるためのビルド。
// アーティファクトのページは決まったCDNからしかスクリプトを読めないので、Phaser は cdnjs から読み（tools/artifact-page.mjs が足す）、
// ゲーム本体は相対パスの別ファイルにする。手順は CLAUDE.md の「アーティファクト」。
export default defineConfig({
  base: './',
  resolve: { alias: { phaser: fileURLToPath(new URL('./tools/phaser-global.js', import.meta.url)) } },
  build: { outDir: 'dist-artifact', emptyOutDir: true, chunkSizeWarningLimit: 1600 },
});
