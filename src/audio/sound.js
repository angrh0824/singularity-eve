// 効果音と環境音。音のファイルは使わず、ブラウザの中で合成する（あとで本物の音に差し替えられる）。
// ブラウザの決まりで、最初にクリックかキー入力があるまでは鳴らせない。
import { store, save } from '../story/common.js';
import { CUES, playCue } from './music.js';

let ctx = null;
let master = null;
let sfxBus = null;
let ambBus = null;
let musicBus = null;
let noise = null;
let enabled = store.sound !== false;
let musicEnabled = store.music !== false;
let wanted = null;          // 鳴らせるようになる前に頼まれた環境音
let wantedMusic;            // 鳴らせるようになる前に頼まれた音楽（undefined なら頼まれていない）
let amb = null;             // { name, gain, stops: [], timers: [] }
let mus = null;             // いま鳴っている音楽 { name, stop }

const MASTER = 0.8;
const MUSIC = 0.2;

export const soundOn = () => enabled;
export const musicOn = () => musicEnabled;

// 音楽だけを切り替える（効果音と環境音は「音」のほう）
export function setMusic(on) {
  musicEnabled = on;
  store.music = on;
  save();
  if (musicBus) musicBus.gain.setTargetAtTime(on ? MUSIC : 0, ctx.currentTime, 0.3);
}

export function setSound(on) {
  enabled = on;
  store.sound = on;
  save();
  if (master) master.gain.setTargetAtTime(on ? MASTER : 0, ctx.currentTime, 0.05);
}

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? MASTER : 0;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.5;
  sfxBus.connect(master);
  ambBus = ctx.createGain();
  ambBus.gain.value = 0.32;
  ambBus.connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = musicEnabled ? MUSIC : 0;
  musicBus.connect(master);
  noise = makeNoise(2);
  if (wanted) { const w = wanted; wanted = null; ambient(w); }
  if (wantedMusic !== undefined) { const m = wantedMusic; wantedMusic = undefined; music(m); }
}

// 茶色寄りのノイズ（雨、空調、足音の素）
function makeNoise(sec) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.04 * w) / 1.04;
    d[i] = last * 3 + w * 0.15;
  }
  return buf;
}

/* ---------- 部品 ---------- */

function tone({ type = 'sine', freq = 440, to = null, dur = 0.15, vol = 0.2, attack = 0.005, delay = 0, bus = sfxBus }) {
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(bus);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function burst({ dur = 0.1, vol = 0.2, type = 'lowpass', freq = 800, q = 0.7, delay = 0, bus = sfxBus }) {
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t0, Math.random() * 1.5);
  src.stop(t0 + dur + 0.05);
}

/* ---------- 効果音 ---------- */

const SFX = {
  blip: () => tone({ type: 'square', freq: 520 + Math.random() * 30, dur: 0.03, vol: 0.025 }),
  blipAi: () => tone({ type: 'sine', freq: 1100 + Math.random() * 60, dur: 0.035, vol: 0.03 }),
  open: () => tone({ type: 'sine', freq: 880, dur: 0.05, vol: 0.05 }),
  confirm: () => { tone({ freq: 660, to: 990, dur: 0.12, vol: 0.07 }); tone({ freq: 990, dur: 0.14, vol: 0.05, delay: 0.06 }); },
  step: () => burst({ dur: 0.05, vol: 0.06, freq: 260 }),
  stepHard: () => { burst({ dur: 0.04, vol: 0.05, type: 'highpass', freq: 1400 }); burst({ dur: 0.05, vol: 0.05, freq: 300 }); },
  elevator: () => { tone({ freq: 1318, dur: 0.7, vol: 0.09 }); tone({ freq: 1046, dur: 0.9, vol: 0.08, delay: 0.28 }); },
  door: () => { burst({ dur: 0.35, vol: 0.12, freq: 380 }); burst({ dur: 0.12, vol: 0.06, freq: 900, delay: 0.3 }); },
  ring: () => {
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) tone({ type: 'square', freq: i % 2 ? 1560 : 1320, dur: 0.045, vol: 0.035, delay: r * 0.6 + i * 0.05 });
  },
  buzz: () => { tone({ type: 'sawtooth', freq: 110, dur: 0.22, vol: 0.05 }); tone({ type: 'sawtooth', freq: 110, dur: 0.22, vol: 0.05, delay: 0.3 }); },
  tick: () => tone({ freq: 1000, dur: 0.025, vol: 0.04 }),
  tickHot: () => tone({ freq: 1400, dur: 0.03, vol: 0.06 }),
  up: () => tone({ freq: 523, to: 784, dur: 0.18, vol: 0.06 }),
  down: () => tone({ freq: 523, to: 349, dur: 0.22, vol: 0.06 }),
  vote: () => tone({ freq: 150, to: 60, dur: 0.35, vol: 0.18 }),
  verdict: () => { for (const [f, d] of [[110, 0], [165, 0.05], [220, 0.1]]) tone({ freq: f, dur: 2.6, vol: 0.06, attack: 0.3, delay: d }); },
  // 章の扉：低い一打と、遠くで鳴る高い音
  card: () => { tone({ freq: 62, to: 38, dur: 2.4, vol: 0.16, attack: 0.01 }); tone({ type: 'sine', freq: 1318, dur: 1.8, vol: 0.018, attack: 0.4, delay: 0.15 }); },
  // フローチャートの節目がひとつ灯る
  lit: () => tone({ type: 'sine', freq: 784 + Math.random() * 20, dur: 0.3, vol: 0.03 }),
  cut: () => { tone({ freq: 70, to: 40, dur: 0.5, vol: 0.2, attack: 0.005 }); burst({ dur: 0.08, vol: 0.12, type: 'highpass', freq: 1800 }); tone({ type: 'sine', freq: 220, to: 110, dur: 0.9, vol: 0.04, delay: 0.05 }); },   // 遮断（重い電源が落ちる音）
  seen: () => { tone({ type: 'sine', freq: 740, dur: 0.1, vol: 0.035 }); tone({ type: 'sine', freq: 554, dur: 0.16, vol: 0.03, delay: 0.09 }); },   // 監視カメラの視界に入った
  loc: () => { tone({ freq: 98, to: 82, dur: 1.1, vol: 0.08, attack: 0.02 }); tone({ type: 'sine', freq: 1568, dur: 0.9, vol: 0.012, attack: 0.25, delay: 0.1 }); },   // 時と場所の札（章の扉より軽く）
};

export function sfx(name) {
  if (!ctx || !enabled || !SFX[name]) return;
  SFX[name]();
}

/* ---------- 環境音 ---------- */

function loopNoise(gainNode, { type = 'lowpass', freq = 800, q = 0.7, vol = 0.2, rate = 1 }) {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  src.playbackRate.value = rate;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(gainNode);
  src.start(0, Math.random() * 1.5);
  return () => { try { src.stop(); } catch (e) {} };
}

function hum(gainNode, freq, vol) {
  const stops = [];
  for (const [mul, v] of [[1, vol], [2, vol / 3]]) {
    const o = ctx.createOscillator();
    o.frequency.value = freq * mul;
    const g = ctx.createGain();
    g.gain.value = v;
    o.connect(g).connect(gainNode);
    o.start();
    stops.push(() => { try { o.stop(); } catch (e) {} });
  }
  return () => stops.forEach(s => s());
}

// ときどき鳴る音（しずく、電子音、キーボード）
function every(timers, minMs, maxMs, fn) {
  const next = () => {
    const id = setTimeout(() => { if (ctx && enabled) fn(); next(); }, minMs + Math.random() * (maxMs - minMs));
    timers.push(id);
  };
  next();
}

const AMB = {
  // プロローグ：遠い街と雨
  eve: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 2400, q: 0.5, vol: 0.12 }), hum(g, 49, 0.03)],
  // 38階：窓を打つ雨と、静かな空調
  f38: (g, t) => [loopNoise(g, { type: 'highpass', freq: 900, vol: 0.14 }), loopNoise(g, { freq: 220, vol: 0.12 }), hum(g, 55, 0.02)],
  // 38階の昼：雨はなく、空調だけ
  f38day: (g, t) => [loopNoise(g, { freq: 220, vol: 0.12 }), hum(g, 55, 0.02)],
  // 14階の昼：人はいるのに静か。ときどき誰かがキーを叩く
  f14day: (g, t) => {
    every(t, 2500, 6000, () => { const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) burst({ dur: 0.02, vol: 0.03, type: 'highpass', freq: 2500, delay: i * (0.08 + Math.random() * 0.08), bus: ambBus }); });
    return [loopNoise(g, { freq: 260, vol: 0.16 }), loopNoise(g, { type: 'bandpass', freq: 600, q: 0.8, vol: 0.05, rate: 0.6 })];
  },
  // ロビーの昼：人の話し声のざわめきと空調
  f1day: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 520, q: 0.9, vol: 0.16, rate: 0.7 }), loopNoise(g, { freq: 240, vol: 0.1 })],
  // 天衡の研究棟：低い空調と、遠い機械の音
  tn: (g, t) => [loopNoise(g, { freq: 180, vol: 0.16 }), hum(g, 50, 0.03), hum(g, 100.4, 0.012)],
  // 雪の屋上：風
  roof: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 700, q: 0.6, vol: 0.2, rate: 0.5 }), loopNoise(g, { freq: 120, vol: 0.12 })],
  // 車の中：路面の低い音
  car: (g, t) => [loopNoise(g, { freq: 140, vol: 0.28 }), hum(g, 46, 0.03)],
  // 22階：サーバーのうなりとファン
  f22: (g, t) => [loopNoise(g, { freq: 420, vol: 0.35, rate: 1.4 }), hum(g, 60, 0.05), hum(g, 120.5, 0.02)],
  // 14階：空調と、ときどきキーボード
  f14: (g, t) => {
    every(t, 1800, 4500, () => { const n = 3 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) burst({ dur: 0.02, vol: 0.03, type: 'highpass', freq: 2500, delay: i * (0.06 + Math.random() * 0.06), bus: ambBus }); });
    return [loopNoise(g, { freq: 260, vol: 0.16 }), loopNoise(g, { type: 'highpass', freq: 900, vol: 0.06 })];
  },
  // 9階：実験機器の小さな電子音
  f9: (g, t) => {
    every(t, 2500, 7000, () => tone({ freq: 1200 + Math.random() * 600, dur: 0.06, vol: 0.02, bus: ambBus }));
    return [loopNoise(g, { freq: 300, vol: 0.14 }), loopNoise(g, { type: 'highpass', freq: 900, vol: 0.08 }), hum(g, 50, 0.02)];
  },
  // ロビー：ガラス越しの雨と、外の人だかり
  f1: (g, t) => [loopNoise(g, { type: 'highpass', freq: 700, vol: 0.2 }), loopNoise(g, { type: 'bandpass', freq: 520, q: 0.9, vol: 0.18, rate: 0.7 })],
  // 旧館の地下：低いうなりと、しずく
  annex: (g, t) => {
    every(t, 1500, 4200, () => tone({ freq: 1900, to: 900, dur: 0.09, vol: 0.05, bus: ambBus }));
    return [loopNoise(g, { freq: 120, vol: 0.22 }), hum(g, 41, 0.03)];
  },
  // 委員会：張りつめた低音
  committee: (g, t) => [hum(g, 55, 0.04), hum(g, 82.6, 0.025), loopNoise(g, { freq: 160, vol: 0.08 })],
  // 倉庫の旧本社：外の通りの音と、サーバーの小さなファン。ときどき誰かがキーを叩く
  wh: (g, t) => {
    every(t, 2200, 5500, () => { const n = 2 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) burst({ dur: 0.02, vol: 0.03, type: 'highpass', freq: 2500, delay: i * (0.07 + Math.random() * 0.07), bus: ambBus }); });
    return [loopNoise(g, { freq: 300, vol: 0.13 }), loopNoise(g, { type: 'bandpass', freq: 900, q: 0.6, vol: 0.05, rate: 0.6 }), hum(g, 60, 0.012)];
  },
  // 倉庫の屋上：海からの風と、遠い車の音
  whroof: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 500, q: 0.5, vol: 0.18, rate: 0.4 }), loopNoise(g, { freq: 150, vol: 0.1 })],
  // 発表会場：客席のざわめき
  hall: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 650, q: 1.1, vol: 0.22, rate: 0.9 }), loopNoise(g, { freq: 200, vol: 0.12 }), hum(g, 50, 0.02)],
  // 北京本社の夜：空調と、遠い道路
  bj: (g, t) => [loopNoise(g, { freq: 200, vol: 0.15 }), loopNoise(g, { type: 'bandpass', freq: 420, q: 0.7, vol: 0.05, rate: 0.5 }), hum(g, 50, 0.025)],
};

export function ambient(name) {
  if (!ctx) { wanted = name; return; }
  if (amb && amb.name === name) return;
  if (amb) {
    const old = amb;
    old.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
    old.timers.forEach(clearTimeout);
    setTimeout(() => { old.stops.forEach(s => s()); old.gain.disconnect(); }, 1200);
  }
  amb = null;
  if (!name || !AMB[name]) return;
  const g = ctx.createGain();
  g.gain.value = 0.0001;
  g.connect(ambBus);
  g.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
  const timers = [];
  const stops = AMB[name](g, timers);
  amb = { name, gain: g, stops, timers };
}

/* ---------- 音楽（曲の中身は music.js） ---------- */
// 音楽を替える。name が null なら、ゆっくり止める。同じ曲なら何もしない
export function music(name) {
  if (!ctx) { wantedMusic = name; return; }
  if (mus && mus.name === name) return;
  if (mus) mus.stop();
  mus = null;
  if (!name || !CUES[name]) return;
  mus = playCue(ctx, musicBus, name);
}
export const currentMusic = () => (mus ? mus.name : null);
