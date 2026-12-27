// public/art/ にある全 .webp / .mp4、public/art/talk/ にあるリップシンク動画 .mp4、
// および public/art/cuts/ にある行単位シネマカット動画 .mp4 を走査し、manifest.json を自動生成する。
// ブラウザは起動時に manifest.json を1回だけ読み、存在する画像・動画・口パク動画・カット動画だけを参照するため404が出ない。
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('public/art');
const talkDir = path.join(dir, 'talk');
const cutsDir = path.join(dir, 'cuts');
fs.mkdirSync(dir, { recursive: true });
const entries = fs.readdirSync(dir);
const webp = entries.filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
const mp4 = entries.filter(f => f.endsWith('.mp4')).map(f => f.slice(0, -4)).sort();
const talk = fs.existsSync(talkDir)
  ? fs.readdirSync(talkDir).filter(f => f.endsWith('.mp4')).map(f => f.slice(0, -4)).sort()
  : [];
const cuts = fs.existsSync(cutsDir)
  ? fs.readdirSync(cutsDir).filter(f => f.endsWith('.mp4')).map(f => f.slice(0, -4)).sort()
  : [];
const cutWebp = fs.existsSync(cutsDir)
  ? fs.readdirSync(cutsDir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort()
  : [];

const outPath = path.join(dir, 'manifest.json');
fs.writeFileSync(outPath, JSON.stringify({ webp, mp4, talk, cuts, cutWebp }, null, 2) + '\n', 'utf8');
console.log(`Updated ${outPath}: ${webp.length} webp, ${mp4.length} mp4, ${talk.length} talk, ${cuts.length} cuts, ${cutWebp.length} cutWebp indexed.`);
