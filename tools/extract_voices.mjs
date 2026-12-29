// 全16章（2012–2045 v6.2）の全セリフ（静的＋動的テンプレート＋選択肢エコー含む）を抽出し、
// voice-hash.js と完全一致するID一覧（voice_script.json）を書き出すツール。
// 使い方: node tools/extract_voices.mjs [出力JSONパス]
import fs from 'node:fs';
import path from 'node:path';
import { normalizeSpeaker, normalizeVoiceText, voiceHash } from '../src/audio/voice-hash.js';

// ブラウザグローバルの軽量モック（Node上で CHAPTERS を直接シミュレーションするため）
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.location = { search: '', hash: '' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.document = {
  createDocumentFragment: () => ({ append() {} }),
  createTextNode: t => ({ t }),
  createElement: () => ({ className: '', dataset: {}, style: {}, setAttribute() {}, addEventListener() {}, append() {}, querySelector: () => null, classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }),
  querySelector: () => null,
  addEventListener() {},
};
globalThis.window = { addEventListener() {}, dispatchEvent() {} };

const { CHAPTERS, ORDER } = await import('../src/story/chapters.js');
const { setChapter } = await import('../src/story/registry.js');
const { setState } = await import('../src/story/state.js');
const { WORLD } = await import('../src/story/finale.js');
const { ART } = await import('../src/story/art.js');
const artManifest = JSON.parse(fs.readFileSync('public/art/manifest.json', 'utf8'));
const webpSet = new Set(artManifest.webp || []);

// src/ui/faces.js と完全一致するポートレート解決ルール（リップシンク動画生成で顔と声と時代を一致させるため）
const SPEAKER_LOOK = {
  'レオ': 'voss', 'ヴォス': 'voss',
  'オカフォー': 'okafor', 'マーラ': 'okafor',
  '陳': 'chen', '陳静': 'chen',
  'ケイン': 'kane', 'ギデオン': 'gideon', 'ノア': 'noah',
  'ラミレス': 'ramirez', 'ロウ': 'lowe', 'マーサー': 'mercer',
  '李明': 'liming', '周蘭': 'zhoulan', '王浩': 'wanghao', '劉': 'cnrep',
  '娘': 'daughter', '大統領': 'president', 'プライス': 'price', 'ンコシ': 'nkosi',
  '分析官': 'analyst', '交渉官': 'diplomat', '抗議者': 'protester',
};
const PAINTED_EMO = {
  okafor: ['tense', 'shock'], gideon: ['tense'], mercer: ['tense'],
  voss: ['tense'], chen: ['tense'], kane: ['tense'], liming: ['tense'], zhoulan: ['shock'],
};
function resolveFaceKey(speaker, chTag, emo) {
  const look = SPEAKER_LOOK[speaker];
  if (!look || !webpSet.has(`face-${look}`)) return null;
  const chNo = Number(String(chTag || '').replace(/\D+/g, '')) || 0;
  if (look === 'daughter') return chNo >= 15 && webpSet.has('face-daughter') ? 'face-daughter' : null;
  if (emo && PAINTED_EMO[look] && PAINTED_EMO[look].includes(emo) && webpSet.has(`face-${look}-${emo}`)) {
    return `face-${look}-${emo}`;
  }
  if (chNo > 0 && chNo <= 2 && webpSet.has(`face-${look}-young`)) return `face-${look}-young`;
  if (chNo >= 13 && webpSet.has(`face-${look}-older`)) return `face-${look}-older`;
  if (look === 'chen' && chNo >= 5 && webpSet.has('face-chen-scarf')) return 'face-chen-scarf';
  return `face-${look}`;
}
function resolveSceneArt(chId, sceneId, S) {
  return Object.keys(ART).find(key => {
    const a = ART[key];
    return a.chapter === chId && a.scene === sceneId && (!a.when || a.when(S));
  }) || null;
}

const OUT_PATH = process.argv[2] || 'tools/voice_script.json';
const items = new Map(); // id -> { id, speaker, text, kind, emo, ch, manualVoice, faceKey, sceneKey }
const beats = new Set();

function addLine(speakerRaw, textRaw, { kind = 's', emo = null, ch = '', pov = '', manualVoice = null, sceneKey = null } = {}) {
  const text = normalizeVoiceText(textRaw);
  if (!text) return;
  const speaker = normalizeSpeaker(speakerRaw, pov);
  const id = voiceHash(speaker, text);
  const faceKey = (kind === 's' || kind === 'you') ? resolveFaceKey(speaker, ch, emo) : null;
  if (!items.has(id)) {
    items.set(id, { id, speaker, text, kind, emo: emo || null, ch, manualVoice: manualVoice || null, faceKey, sceneKey: sceneKey || null });
  } else {
    const cur = items.get(id);
    if (!cur.emo && emo) cur.emo = emo;
    if (!cur.manualVoice && manualVoice) cur.manualVoice = manualVoice;
    if (!cur.faceKey && faceKey) cur.faceKey = faceKey;
    if (!cur.sceneKey && sceneKey) cur.sceneKey = sceneKey;
  }
}

// 1) 静的抽出（全16章の固定文字列を確実に拾う）
const CHEN_AI_FILES = new Set(['ch04.js', 'ch06.js', 'ch10.js']);
const POV_BY_FILE = {
  'ch01.js': 'レオ', 'ch02.js': 'オカフォー', 'ch03.js': 'レオ', 'ch04.js': '陳',
  'ch05.js': 'オカフォー', 'ch06.js': '陳', 'ch07.js': 'レオ', 'ch08.js': 'オカフォー',
  'ch09.js': 'レオ', 'ch10.js': '陳', 'ch11.js': 'オカフォー', 'ch12.js': 'ケイン',
  'ch13.js': 'オカフォー', 'ch14.js': 'レオ', 'ch15.js': 'レオ', 'ch16.js': 'レオ',
};

const storyDir = path.resolve('src/story');
const storyFiles = fs.readdirSync(storyDir).filter(f => /^ch(?:0[1-9]|1[0-6])\.js$/.test(f)).sort();

for (const file of storyFiles) {
  const src = fs.readFileSync(path.join(storyDir, file), 'utf8');
  const chTag = file.replace(/\.js$/, '');
  const defAi = CHEN_AI_FILES.has(file) ? '玄鳥' : 'ヴェスパー';
  const defPov = POV_BY_FILE[file] || 'レオ';

  // T('speaker', 'text'[, 'emo'])
  for (const m of src.matchAll(/\bT\(\s*'([^'\\]*(?:\\.[^'\\]*)*)'\s*,\s*'([^'\\]*(?:\\.[^'\\]*)*)'(?:\s*,\s*'([^']*)')?\s*\)/g)) {
    addLine(m[1], m[2].replace(/\\'/g, "'"), { kind: 's', emo: m[3] || null, ch: chTag, pov: defPov });
  }
  // AI('text'[, 'voice'])
  for (const m of src.matchAll(/\bAI\(\s*'([^'\\]*(?:\\.[^'\\]*)*)'(?:\s*,\s*'([^']*)')?\s*\)/g)) {
    addLine(defAi, m[1].replace(/\\'/g, "'"), { kind: 'ai', ch: chTag, pov: defPov, manualVoice: m[2] || null });
  }
  // GLITCH('text'[, 'raw'[, 'voice']])
  for (const m of src.matchAll(/\bGLITCH\(\s*'([^'\\]*(?:\\.[^'\\]*)*)'(?:\s*,\s*'[^'\\]*(?:\\.[^'\\]*)*')?(?:\s*,\s*'([^']*)')?\s*\)/g)) {
    addLine(defAi, m[1].replace(/\\'/g, "'"), { kind: 'ai', emo: 'glitch', ch: chTag, pov: defPov, manualVoice: m[2] || null });
  }
  // YOU('text')
  for (const m of src.matchAll(/\bYOU\(\s*'([^'\\]*(?:\\.[^'\\]*)*)'\s*\)/g)) {
    addLine(defPov, m[1].replace(/\\'/g, "'"), { kind: 'you', ch: chTag, pov: defPov });
  }
  // Choice say: 'text' (dialogue.js はパネル場面で S.echo を { k: 'you', t: S.echo } として再生する)
  for (const m of src.matchAll(/\bsay\s*:\s*'([^'\\]*(?:\\.[^'\\]*)*)'/g)) {
    addLine(defPov, m[1].replace(/\\'/g, "'"), { kind: 'you', ch: chTag, pov: defPov });
  }
}

const staticCount = items.size;

// 2) 動的シミュレーション抽出（4世界線 × honest/deceptive × 全16結末を240周自動走破）
const val = (v, S) => (typeof v === 'function' ? v(S) : v);
const rnd = a => a[Math.floor(Math.random() * a.length)];
const WLS = ['commercial', 'open_wilds', 'slow_rival', 'cold_war'];
const TRUTHS = ['honest', 'deceptive'];
const WORLD_IDS = Object.keys(WORLD);

function harvestScene(ch, S, id) {
  const sc = ch.SC[id];
  if (!sc || !sc.lines) return;
  const pov = ch.povFor ? ch.povFor(S) : ch.pov;
  const ai = (ch.aiNameFor ? ch.aiNameFor(S) : ch.aiName) || 'ヴェスパー';
  let lines = [];
  try { lines = sc.lines(S).filter(Boolean); } catch (e) { return; }
  const isCinema = sc.mode === 'cinema';
  const sceneKey = isCinema ? resolveSceneArt(ch.id, id, S) : null;
  for (const L of lines) {
    if (L.k === 'beat') { if (L.cut) beats.add(L.cut); continue; }
    if (L.k === 's') addLine(L.s, L.t, { kind: 's', emo: L.emo, ch: ch.id, pov, sceneKey });
    else if (L.k === 'ai') addLine(ai, L.t, { kind: 'ai', emo: L.glitch ? 'glitch' : null, ch: ch.id, pov, manualVoice: L.voice || null, sceneKey });
    else if (L.k === 'you') addLine(pov, L.t, { kind: 'you', ch: ch.id, pov, sceneKey });
    else if (isCinema && ['n', 'era', 'news'].includes(L.k) && L.t) addLine('ナレーター', L.t, { kind: 'narr', ch: ch.id, pov, sceneKey });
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

function runPlaythrough(runIdx) {
  const wl = WLS[runIdx % WLS.length];
  const truth = TRUTHS[Math.floor(runIdx / WLS.length) % 2];
  const xTruth = TRUTHS[Math.floor(runIdx / (WLS.length * 2)) % 2];
  const seedMode = runIdx % 2 === 0 ? 'careful' : 'random';
  let carry = null;

  for (const chId of ORDER) {
    const ch = CHAPTERS[chId];
    if (carry && ch.absent && ch.absent(carry)) continue;
    setChapter(ch);
    const seedCarry = carry || { worldline: wl, truth, xTruth };
    const S = ch.fresh(seedCarry);
    if (chId === 'ch9' || chId === 'ch10' || chId === 'ch14' || chId === 'ch16') {
      S.worldline = S.worldline || wl;
      if (S.truth !== undefined) S.truth = truth;
      if (S.xTruth !== undefined) S.xTruth = xTruth;
    }
    setState(S);
    S.floor = ch.startFloor;
    const wSeen = new Set();
    let steps = 0;

    // まず全シーンを試食してテンプレート文字列も回収
    for (const sid of Object.keys(ch.SC)) {
      harvestScene(ch, S, sid);
    }

    const hub = () => {
      if (S.travel) { S.floor = S.travel.to; S.travel = null; }
      const r = ch.route(S);
      if (r) return r;
      const here = present(ch, S, Object.keys(ch.floors));
      const mains = here.filter(o => ch.main[o.id] && !S.visited[ch.main[o.id].key] && S.clock + S.pend + ch.main[o.id].cost <= ch.deadline);
      const ws = here.filter(o => !ch.main[o.id] && ch.SC['w_' + o.id] && !wSeen.has(o.id));
      if (mains.length && Math.random() < (seedMode === 'careful' ? 0.92 : 0.72)) {
        const o = rnd(mains), m = ch.main[o.id];
        S.visited[m.key] = true; S.pend += m.cost;
        return m.scene;
      }
      if (ws.length && Math.random() < 0.45) { const o = rnd(ws); wSeen.add(o.id); return 'w_' + o.id; }
      S.clock = Math.max(S.clock, ch.deadline);
      return ch.route(S) || '__end';
    };

    let id = ch.start(runIdx % 3 === 0);
    while (++steps < 600) {
      if (id === 'hub') { id = hub(); continue; }
      if (id === '__end') break;
      const sc = ch.SC[id];
      if (!sc) break;
      if (sc.enter) try { sc.enter(S); } catch (e) {}
      if (S.echo) {
        const pov = ch.povFor ? ch.povFor(S) : ch.pov;
        addLine(pov, S.echo, { kind: 'you', ch: ch.id, pov });
        S.echo = null;
      }
      harvestScene(ch, S, id);
      if (sc.custom === 'analysis' && sc.result) {
        const def = sc.analysis(S);
        sc.result(S, { found: def.panels.filter(() => Math.random() < 0.75).map(p => p.id) });
        id = val(sc.next, S);
        continue;
      }
      if (sc.custom === 'testimony' && sc.result) {
        const def = sc.testimony(S);
        sc.result(S, { broken: def.statements.filter(() => Math.random() < 0.75).map(x => x.id), misses: 0, lost: false });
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
        sc.result(S, { done: def.domains.filter(() => Math.random() < 0.75).map(d => d.id), failed: [] });
        id = val(sc.next, S);
        continue;
      }
      const cs = val(sc.choices, S);
      if (cs && cs.length) {
        const vis = cs.filter(c => !c.disabled);
        const pick = vis.length ? rnd(vis) : cs[0];
        S.last = pick.id || null;
        if (pick.fx) try { pick.fx(S); } catch (e) {}
        const nx = pick.next || val(sc.next, S);
        const nextSc = ch.SC[nx];
        S.echo = (!pick.noEcho && nextSc && nextSc.mode !== 'cinema') ? (pick.say || pick.label) : null;
        id = nx;
      } else {
        id = val(sc.next, S);
      }
    }
    carry = ch.mod && ch.mod.carryOut ? ch.mod.carryOut(S) : carry;
  }
}

for (let i = 0; i < 240; i++) {
  runPlaythrough(i);
}

// 全16結末の ch16 エピローグを両 truth パターンで確実に収穫
{
  const ch16 = CHAPTERS.ch16;
  setChapter(ch16);
  for (const wid of WORLD_IDS) {
    for (const tr of TRUTHS) {
      const S = {
        carryIn: { truth: tr, xTruth: tr, worldline: 'commercial', audit14: 'intime' },
        world: { id: wid, ...WORLD[wid], worldline: 'commercial', why: '' },
        fate: { voss: 'hero', okafor: 'bridge', chen: 'peace' },
        clock: 0, pend: 0, visited: {}, f: {}, path: [],
      };
      setState(S);
      harvestScene(ch16, S, `ep_${wid}`);
    }
  }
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

console.log(`Extracted ${list.length} unique voiced lines (static: ${staticCount}, dynamic added: ${list.length - staticCount}, explicit manual clips: ${manualCount}) | Unique visual BEAT cuts: ${beats.size}`);
console.log(`Total chars: ${totalChars.toLocaleString()} (~${estMin} min speech | ~${estMB48} MB @48kbps / ~${estMB64} MB @64kbps)`);
console.log(`Unique speakers: ${Object.keys(bySpeaker).length}`);
console.log('Top 25 speakers:');
Object.entries(bySpeaker).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
