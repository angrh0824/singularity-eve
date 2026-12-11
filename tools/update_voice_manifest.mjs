// public/audio/voice/ にある全 .mp3 を走査し、manifest.json を自動生成する。
// ブラウザは起動時に manifest.json を1回だけ読み、存在する音声だけを再生するため404エラーが出ない。
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('public/audio/voice');
fs.mkdirSync(dir, { recursive: true });
const ids = fs.readdirSync(dir)
  .filter(f => f.endsWith('.mp3') && !f.startsWith('trailer_'))
  .map(f => f.slice(0, -4))
  .sort();

const outPath = path.join(dir, 'manifest.json');
fs.writeFileSync(outPath, JSON.stringify(ids), 'utf8');
console.log(`Updated ${outPath}: ${ids.length} voice clips indexed.`);
