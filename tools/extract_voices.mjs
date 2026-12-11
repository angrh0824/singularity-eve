// 全32章＋個人イベントの全セリフ（静的＋動的テンプレート含む）を抽出し、
// voice-hash.js と完全一致するID一覧（voice_script.json）を書き出すツール。
// 使い方: node tools/extract_voices.mjs [出力JSONパス]
import fs from 'node:fs';
import path from 'node:path';
import { normalizeSpeaker, normalizeVoiceText, voiceHash } from '../src/audio/voice-hash.js';

// ブラウザグローバルの軽量モック（Node上で CHAPTERS を直接シミュレーションするため）
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.location = { search: '' };
globalThis.matchMedia = () => ({ matches: false });

const imp = p => import(new URL('../src/story/' + p, import.meta.url).href);
const { CHAPTERS, ORDER } = await imp('chapters.js');
const reg = await imp('registry.js');
const st = await imp('state.js');
const ch14 = await imp('ch14.js');
const ch15 = await imp('ch15.js');
const MOD = id => CHAPTERS[id].mod || { ch14, ch15 }[id];

const OUT_PATH = process.argv[2] || 'tools/voice_script.json';
const items = new Map(); // id -> { id, speaker, text, kind, emo, ch, manualVoice }

function addLine(speakerRaw, textRaw, { kind = 's', emo = null, ch = '', pov = '', manualVoice = null } = {}) {
  const text = normalizeVoiceText(textRaw);
  if (!text) return;
  const speaker = normalizeSpeaker(speakerRaw, pov);
  const id = voiceHash(speaker, text);
  if (!items.has(id)) {
    items.set(id, { id, speaker, text, kind, emo: emo || null, ch, manualVoice: manualVoice || null });
  } else {
    const cur = items.get(id);
    if (!cur.emo && emo) cur.emo = emo;
    if (!cur.manualVoice && manualVoice) cur.manualVoice = manualVoice;
  }
}

// 1) 静的抽出（ソースファイルから確実に全分岐・全隠しセリフの固定文字列を拾う）
const CHEN_FILES = new Set(['ch02.js', 'ch06.js', 'ch09.js', 'ch13.js', 'ch18.js', 'ch25.js', 'ch29.js']);
const storyDir = path.resolve('src/story');
const storyFiles = fs.readdirSync(storyDir).filter(f => (/^ch\d+.*\.js$/.test(f) || f === 'personal.js')).sort();

for (const file of storyFiles) {
  const src = fs.readFileSync(path.join(storyDir, file), 'utf8');
  const chTag = file.replace(/\.js$/, '');
  const defAi = CHEN_FILES.has(file) ? '玄鳥' : 'ヴェスパー';

  // T('speaker', 'text'[, 'emo'])
  for (const m of src.matchAll(/\bT\(\s*'([^'\\]*(?:\\.[^'\\]*)*)'\s*,\s*'([^'\\]*(?:\\.[^'\\]*)*)'(?:\s*,\s*'([^']*)')?\s*\)/g)) {
    addLine(m[1], m[2].replace(/\\'/g, "'"), { kind: 's', emo: m[3] || null, ch: chTag });
  }
  // LT(S, 'text') -> オカフォー版とノア版の両方を抽出
  for (const m of src.matchAll(/\bLT\(\s*[^,]+,\s*'([^'\\]*(?:\\.[^'\\]*)*)'\s*\)/g)) {
    const raw = m[1].replace(/\\'/g, "'");
    addLine('オカフォー', raw, { kind: 's', ch: chTag });
    addLine('ノア', raw.replace(/ダニエル/g, 'ヴォスさん').replace(/私/g, '僕'), { kind: 's', ch: chTag });
  }
  // AI('text'[, 'voice'])
  for (const m of src.matchAll(/\bAI\(\s*'([^'\\]*(?:\\.[^'\\]*)*)'(?:\s*,\s*'([^']*)')?\s*\)/g)) {
    addLine(defAi, m[1].replace(/\\'/g, "'"), { kind: 'ai', ch: chTag, manualVoice: m[2] || null });
  }
  // GLITCH('text'[, 'raw'[, 'voice']])
  for (const m of src.matchAll(/\bGLITCH\(\s*'([^'\\]*(?:\\.[^'\\]*)*)'(?:\s*,\s*'[^'\\]*(?:\\.[^'\\]*)*')?(?:\s*,\s*'([^']*)')?\s*\)/g)) {
    addLine(defAi, m[1].replace(/\\'/g, "'"), { kind: 'ai', emo: 'glitch', ch: chTag, manualVoice: m[2] || null });
  }
}

const staticCount = items.size;

// 2) 動的シミュレーション抽出（全32章を多数パターンで自動走破し、テンプレート文字列のセリフも網羅）
const val = (v, S) => (typeof v === 'function' ? v(S) : v);
const rnd = a => a[Math.floor(Math.random() * a.length)];

function harvestScene(ch, S, id) {
  const sc = ch.SC[id];
  if (!sc || !sc.lines) return;
  const pov = ch.povFor ? ch.povFor(S) : ch.pov;
  const ai = (ch.aiNameFor ? ch.aiNameFor(S) : ch.aiName) || 'ヴェスパー';
  let lines = [];
  try { lines = sc.lines(S).filter(Boolean); } catch (e) { return; }
  for (const L of lines) {
    if (L.k === 's') addLine(L.s, L.t, { kind: 's', emo: L.emo, ch: ch.id, pov });
    else if (L.k === 'ai') addLine(ai, L.t, { kind: 'ai', emo: L.glitch ? 'glitch' : null, ch: ch.id, pov, manualVoice: L.voice || null });
    else if (L.k === 'you') addLine(pov, L.t, { kind: 'you', ch: ch.id, pov });
  }
}

function present(ch, S, floors) {
  const out = [];
  for (const f of floors) {
    const fl = ch.floors[f];
    if (!fl) continue;
    for (const o of [...(fl.objects || []), ...(fl.npcs || [])]) if (!o.when || o.when(S)) out.push(o);
  }
  return out;
}

function runPlaythrough(seedMode) {
  let carry = null;
  for (const chId of ORDER) {
    const ch = CHAPTERS[chId];
    if (carry && ch.absent && ch.absent(carry)) {
      const r = ch.mod.skipped(carry);
      carry = r.carry;
      continue;
    }
    reg.setChapter(ch);
    const S = ch.fresh(carry);
    st.setState(S);
    S.floor = ch.startFloor;
    const segmented = !!ch.povFor;
    const wSeen = new Set();
    let steps = 0;

    // まず全SCのシーンを現在状態で一度安全に試食して動的テンプレートも拾う
    for (const sid of Object.keys(ch.SC)) {
      if (sid === 'coda2') continue;
      harvestScene(ch, S, sid);
    }

    const hub = () => {
      if (S.travel) { S.floor = S.travel.to; S.travel = null; }
      const r = ch.route(S);
      if (r) return r;
      const floors = segmented ? [S.floor] : Object.keys(ch.floors);
      const here = present(ch, S, floors);
      const mains = here.filter(o => ch.main[o.id] && !S.visited[ch.main[o.id].key] && S.clock + S.pend + ch.main[o.id].cost <= ch.deadline);
      const ws = here.filter(o => !ch.main[o.id] && ch.SC['w_' + o.id] && !wSeen.has(o.id));
      if (mains.length && Math.random() < (seedMode === 'careful' ? 0.92 : 0.72)) {
        const o = rnd(mains), m = ch.main[o.id];
        S.visited[m.key] = true; S.pend += m.cost;
        return m.scene;
      }
      if (ws.length && Math.random() < 0.35) { const o = rnd(ws); wSeen.add(o.id); return 'w_' + o.id; }
      S.clock = Math.max(S.clock, ch.deadline);
      const d = ch.route(S);
      if (d) return d;
      for (const o of present(ch, S, Object.keys(ch.floors))) {
        const sc = ch.SC['w_' + o.id];
        const cs = sc && val(sc.choices, S);
        const go = cs && cs.find(c => c.label === 'いま決める');
        if (go) return go.next;
      }
      return '__end';
    };

    let id = ch.start(false);
    while (++steps < 1200) {
      if (id === 'hub') { id = hub(); continue; }
      if (id === '__end') {
        const coda = ch.SC.coda;
        if (coda && !S.codaDone && (!coda.when || coda.when(S))) { S.codaDone = true; id = 'coda'; continue; }
        break;
      }
      const sc = ch.SC[id];
      if (!sc) break;
      if (sc.enter) try { sc.enter(S); } catch (e) {}
      harvestScene(ch, S, id);
      if (sc.custom === 'analysis' && sc.result) {
        const def = sc.analysis(S);
        sc.result(S, { found: def.panels.filter(() => Math.random() < 0.7).map(p => p.id) });
        id = val(sc.next, S);
        continue;
      }
      if (sc.custom === 'testimony' && sc.result) {
        const def = sc.testimony(S);
        sc.result(S, { broken: def.statements.filter(() => Math.random() < 0.7).map(x => x.id), misses: 0, lost: false });
        id = val(sc.next, S);
        continue;
      }
      if (sc.custom === 'crisis' && sc.result) {
        sc.result(S, { picks: {}, esc: Math.random() < 0.4 ? 2 : 0, ok: 3 });
        id = val(sc.next, S);
        continue;
      }
      if (sc.custom === 'shutdown' && sc.result) {
        const def = sc.shutdown(S);
        sc.result(S, { done: def.domains.filter(() => Math.random() < 0.7).map(d => d.id), failed: [] });
        id = val(sc.next, S);
        continue;
      }
      const cs = val(sc.choices, S);
      if (cs && cs.length) {
        const vis = cs.filter(c => !c.disabled);
        const pick = vis.length ? rnd(vis) : cs[0];
        S.last = pick.id || null;
        if (pick.fx) try { pick.fx(S); } catch (e) {}
        id = pick.next || val(sc.next, S);
      } else {
        id = val(sc.next, S);
      }
    }
    const mod = MOD(chId);
    carry = mod && mod.carryOut ? mod.carryOut(S) : carry;
  }
}

for (let i = 0; i < 60; i++) {
  runPlaythrough(i % 2 === 0 ? 'careful' : 'random');
}

const list = [...items.values()].sort((a, b) => a.ch.localeCompare(b.ch) || a.speaker.localeCompare(b.speaker));
const bySpeaker = {};
let totalChars = 0;
let manualCount = 0;
for (const it of list) {
  bySpeaker[it.speaker] = (bySpeaker[it.speaker] || 0) + 1;
  totalChars += [...it.text].length;
  if (it.manualVoice) manualCount++;
}

fs.mkdirSync(path.dirname(path.resolve(OUT_PATH)), { recursive: true });
fs.writeFileSync(OUT_PATH, JSON.stringify(list, null, 2), 'utf8');

const estMin = Math.round(totalChars / 330);
const estMB48 = Math.round(estMin * 60 * 6 / 1024);
const estMB64 = Math.round(estMin * 60 * 8 / 1024);

console.log(`Extracted ${list.length} unique voiced lines (static: ${staticCount}, dynamic added: ${list.length - staticCount}, explicit manual clips: ${manualCount})`);
console.log(`Total chars: ${totalChars.toLocaleString()} (~${estMin} min speech | ~${estMB48} MB @48kbps / ~${estMB64} MB @64kbps)`);
console.log(`Unique speakers: ${Object.keys(bySpeaker).length}`);
console.log('Top 25 speakers:');
Object.entries(bySpeaker).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
