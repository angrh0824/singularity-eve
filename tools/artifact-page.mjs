// dist-artifact/index.html を、Claude のアーティファクトに載せる形にする。
// アーティファクトは公開のときにページを doctype・html・head・body で包むので、それらの行と charset・viewport の meta を取り除き、
// ゲーム本体のスクリプトの前に、cdnjs の Phaser を足す。できたページは dist-artifact/page.html。
// 一緒に載せるファイル（assets、一枚絵と動画、文章で遊ぶ版）の一覧を、Artifact の files に渡せる形で表示する。
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';

const PHASER = 'https://cdnjs.cloudflare.com/ajax/libs/phaser/3.90.0/phaser.min.js';   // package.json の phaser と同じ版
const dir = new URL('../dist-artifact/', import.meta.url);
let html = readFileSync(new URL('index.html', dir), 'utf8');
html = html
  .replace(/<!doctype html>\s*/i, '')
  .replace(/<html[^>]*>\s*/i, '').replace(/<\/html>\s*/i, '')
  .replace(/<head>\s*/i, '').replace(/<\/head>\s*/i, '')
  .replace(/<body>\s*/i, '').replace(/<\/body>\s*/i, '')
  .replace(/<meta charset="utf-8">\s*/i, '')
  .replace(/<meta name="viewport"[^>]*>\s*/i, '');
const main = html.match(/<script type="module"[^>]*><\/script>/);
if (!main) throw new Error('module script not found');
html = html.replace(main[0], '');
html += `\n<script src="${PHASER}"></script>\n${main[0]}\n`;
// アーティファクトでは「prototype」という名前のパスを使えないので、文章で遊ぶ版は text/ に置く
html = html.replace('./prototype/committee-night.html', './text/committee-night.html');
mkdirSync(new URL('text/', dir), { recursive: true });
copyFileSync(new URL('prototype/committee-night.html', dir), new URL('text/committee-night.html', dir));
writeFileSync(new URL('page.html', dir), html);
// 手元で確かめる用：アーティファクトと同じように包んだページ（artifact-preview で /_test.html を開く。ルートの index.html は Phaser がないので動かない）
writeFileSync(new URL('_test.html', dir), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>
${html}</body></html>
`);

const list = d => readdirSync(new URL(d, dir)).map(f => `${d}${f}`);
const files = [...list('assets/'), ...list('art/').filter(f => f.endsWith('.webp') || f.endsWith('.mp4')), 'text/committee-night.html'];
console.log(JSON.stringify(Object.fromEntries(files.map(f => [f, f]))));
