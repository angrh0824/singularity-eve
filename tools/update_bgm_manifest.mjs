// public/audio/bgm/ にある全 .mp3 を走査し、manifest.json を自動生成する。
// ブラウザは起動時に1回だけ manifest.json を読み、存在するスタジオ音源だけをfetchするため404が出ない。
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('public/audio/bgm');
fs.mkdirSync(dir, { recursive: true });
const ids = fs.readdirSync(dir)
  .filter(f => f.endsWith('.mp3'))
  .map(f => f.slice(0, -4))
  .sort();

const outPath = path.join(dir, 'manifest.json');
fs.writeFileSync(outPath, JSON.stringify(ids), 'utf8');
console.log(`Updated ${outPath}: ${ids.length} BGM tracks indexed.`);
