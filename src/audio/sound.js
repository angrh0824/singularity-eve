// 効果音、環境音、スタジオBGM（26曲）、フルボイス再生・BGMダッキング・自動送り同期。
// ブラウザの決まりで、最初にクリックかキー入力があるまでは鳴らせない。
import { store, save } from '../story/common.js';
import { CUES, playCue } from './music.js';
import { normalizeSpeaker, voiceHash } from './voice-hash.js';

let ctx = null;
let master = null;
let sfxBus = null;
let ambBus = null;
let musicBus = null;
let noise = null;
let enabled = store.sound !== false;
let musicEnabled = store.music !== false;
// ボイスモード: 'all'（フルボイス）| 'ai'（AI・要所のみ）| 'off'（オフ）
let voiceModeState = store.voiceMode || (store.voice === false ? 'off' : 'all');
let wanted = null;          // 鳴らせるようになる前に頼まれた環境音
let wantedMusic;            // 鳴らせるようになる前に頼まれた音楽（undefined なら頼まれていない）
let amb = null;             // { name, gain, stops: [], timers: [] }
let mus = null;             // いま鳴っている音楽 { name, stop }
let curVoice = null;        // いま鳴っているボイス <audio>
let voiceSpeaking = false;
let beatDuck = false;       // 環境音つき無言シネマカット再生中のBGM軽ダッキング
let voiceEndWaiters = [];   // 自動送りがボイス完了を待つためのコールバック
let manifestSet = null;     // Set<string> | null（./audio/voice/manifest.json のID一覧）
let manifestLoading = null;

const MASTER = 0.8;
const MUSIC = 0.22;
const MUSIC_DUCK = 0.115;   // ボイス再生中にBGMをそっと下げる音量

export const soundOn = () => enabled;
export const musicOn = () => musicEnabled;
export const voiceMode = () => voiceModeState;
export const voiceOn = () => voiceModeState !== 'off';
export const isVoiceSpeaking = () => voiceSpeaking;

function updateMusicGain(tau = 0.3) {
  if (!musicBus || !ctx) return;
  const target = !musicEnabled ? 0 : (voiceSpeaking ? MUSIC_DUCK : (beatDuck ? 0.14 : MUSIC));
  musicBus.gain.setTargetAtTime(target, ctx.currentTime, tau);
}

export function duckMusicForBeat(on) {
  beatDuck = !!on;
  updateMusicGain(0.25);
}

function flushVoiceWaiters() {
  const list = voiceEndWaiters;
  voiceEndWaiters = [];
  for (const fn of list) { try { fn(); } catch (e) {} }
}

// ボイス再生終了を待つ（鳴っていなければ即座に呼ぶ）
export function onVoiceIdle(fn) {
  if (!voiceSpeaking) { fn(); return; }
  voiceEndWaiters.push(fn);
}

const VOICE_VER = 'v100';

// ./audio/voice/manifest.json を一度だけ読み込む（存在しない音声に対する404ノイズをゼロにする）
export function loadVoiceManifest() {
  if (manifestSet) return Promise.resolve(manifestSet);
  if (manifestLoading) return manifestLoading;
  manifestLoading = fetch(`./audio/voice/manifest.json?v=${VOICE_VER}`, { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null))
    .then(arr => {
      manifestSet = new Set(Array.isArray(arr) ? arr : []);
      return manifestSet;
    })
    .catch(() => {
      manifestSet = new Set();
      return manifestSet;
    });
  return manifestLoading;
}

export function setVoiceMode(mode) {
  voiceModeState = ['all', 'ai', 'off'].includes(mode) ? mode : 'all';
  store.voiceMode = voiceModeState;
  store.voice = voiceModeState !== 'off';
  save();
  if (voiceModeState === 'off') stopVoice();
}

export function setVoice(on) {
  setVoiceMode(on ? 'all' : 'off');
}

export function stopVoice() {
  if (curVoice) {
    try { curVoice.onended = null; curVoice.onerror = null; curVoice.pause(); curVoice.src = ''; } catch (e) {}
    curVoice = null;
  }
  if (voiceSpeaking) {
    voiceSpeaking = false;
    updateMusicGain(0.42);
    flushVoiceWaiters();
  }
}

// 任意の音声ファイルID（./audio/voice/<id>.mp3）を再生する。戻り値: 再生を試みたかどうか
export function playVoice(id) {
  stopVoice();
  if (!enabled || voiceModeState === 'off' || !id) return false;
  try {
    const a = new Audio(`./audio/voice/${id}.mp3?v=${VOICE_VER}`);
    a.volume = 0.88;
    curVoice = a;
    voiceSpeaking = true;
    updateMusicGain(0.14);
    const finish = () => {
      if (curVoice !== a) return;
      curVoice = null;
      voiceSpeaking = false;
      updateMusicGain(0.45);
      flushVoiceWaiters();
    };
    a.onended = finish;
    a.onerror = finish;
    const p = a.play();
    if (p && p.catch) p.catch(finish);
    return true;
  } catch (e) {
    stopVoice();
    return false;
  }
}

// セリフオブジェクトに対応するボイスIDを返す（手動 L.voice 優先、次に音声ハッシュ）
export function lineVoiceId(L, { pov = '', ai = '', mode = '' } = {}) {
  if (!L || L.k === 'beat') return null;
  if (L.voice) return L.voice;
  const isAi = L.k === 'ai';
  if (voiceModeState === 'ai' && !isAi) return null;
  const isCinemaNarr = mode === 'cinema' && voiceModeState === 'all' && ['n', 'era', 'news'].includes(L.k);
  if (!isCinemaNarr && !['s', 'ai', 'you'].includes(L.k)) return null;
  if (!L.t || !String(L.t).trim()) return null;
  const sp = isCinemaNarr ? 'ナレーター' : isAi ? normalizeSpeaker(ai || 'ヴェスパー') : normalizeSpeaker(L.k === 'you' ? pov : L.s, pov);
  return voiceHash(sp, L.t);
}

// セリフオブジェクトに応じた自動ボイス再生（手動の L.voice を最優先、次に manifest 内のハッシュ一致ボイスを再生）
export function playLineVoice(L, opts = {}) {
  stopVoice();
  if (!enabled || voiceModeState === 'off' || !L) return false;
  const id = lineVoiceId(L, opts);
  if (!id) return false;
  if (L.voice) return playVoice(id);
  if (manifestSet && manifestSet.has(id)) return playVoice(id);
  if (!manifestSet) {
    loadVoiceManifest().then(set => {
      if (set.has(id) && !curVoice && enabled && voiceModeState !== 'off') playVoice(id);
    });
  }
  return false;
}

// 音楽だけを切り替える（効果音と環境音は「音」のほう）
export function setMusic(on) {
  musicEnabled = on;
  store.music = on;
  save();
  updateMusicGain(0.3);
}

export function setSound(on) {
  enabled = on;
  store.sound = on;
  save();
  if (!on) stopVoice();
  if (master) master.gain.setTargetAtTime(on ? MASTER : 0, ctx.currentTime, 0.05);
}

export function unlockAudio() {
  loadVoiceManifest();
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
  musicBus.gain.value = musicEnabled ? (voiceSpeaking ? MUSIC_DUCK : MUSIC) : 0;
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
  card: () => { tone({ freq: 62, to: 38, dur: 2.4, vol: 0.16, attack: 0.01 }); tone({ type: 'sine', freq: 1318, dur: 1.8, vol: 0.018, attack: 0.4, delay: 0.15 }); },
  lit: () => tone({ type: 'sine', freq: 784 + Math.random() * 20, dur: 0.3, vol: 0.03 }),
  cut: () => { tone({ freq: 70, to: 40, dur: 0.5, vol: 0.2, attack: 0.005 }); burst({ dur: 0.08, vol: 0.12, type: 'highpass', freq: 1800 }); tone({ type: 'sine', freq: 220, to: 110, dur: 0.9, vol: 0.04, delay: 0.05 }); },
  seen: () => { tone({ type: 'sine', freq: 740, dur: 0.1, vol: 0.035 }); tone({ type: 'sine', freq: 554, dur: 0.16, vol: 0.03, delay: 0.09 }); },
  loc: () => { tone({ freq: 98, to: 82, dur: 1.1, vol: 0.08, attack: 0.02 }); tone({ type: 'sine', freq: 1568, dur: 0.9, vol: 0.012, attack: 0.25, delay: 0.1 }); },
  news: () => { tone({ type: 'triangle', freq: 880, dur: 0.12, vol: 0.09 }); tone({ type: 'triangle', freq: 1174, dur: 0.18, vol: 0.08, delay: 0.1 }); tone({ freq: 146, to: 110, dur: 0.45, vol: 0.12, delay: 0.08 }); },
  glitch: () => {
    burst({ dur: 0.09, vol: 0.14, type: 'bandpass', freq: 2400, q: 2.5 });
    tone({ type: 'sawtooth', freq: 1680, to: 420, dur: 0.08, vol: 0.05, delay: 0.03 });
    tone({ type: 'square', freq: 940, to: 2100, dur: 0.07, vol: 0.04, delay: 0.12 });
    burst({ dur: 0.07, vol: 0.1, type: 'highpass', freq: 3200, delay: 0.15 });
  },
  shutter: () => { burst({ dur: 0.04, vol: 0.12, type: 'highpass', freq: 2200 }); tone({ freq: 1200, to: 600, dur: 0.05, vol: 0.05, delay: 0.03 }); },
  // 超知能の主観時間経過ウィスパー（かすかな結晶倍音）
  timeDilate: () => { tone({ type: 'sine', freq: 1480, to: 1396, dur: 0.55, vol: 0.018, attack: 0.08 }); tone({ type: 'sine', freq: 2217, dur: 0.45, vol: 0.01, attack: 0.1, delay: 0.06 }); },
  // 改ざん済み履歴を開いたときの微細なデジタルノイズ
  tamper: () => { burst({ dur: 0.035, vol: 0.045, type: 'bandpass', freq: 3100, q: 3.0 }); tone({ type: 'sine', freq: 880, to: 620, dur: 0.09, vol: 0.016, delay: 0.02 }); },
  // 視覚スキャン（コナー式光学解析スイープ）
  scan: () => { tone({ type: 'sine', freq: 420, to: 1480, dur: 0.24, vol: 0.055 }); tone({ type: 'triangle', freq: 1180, to: 880, dur: 0.16, vol: 0.025, delay: 0.12 }); },
  // 推理ボードで点と点が赤い糸で繋がった瞬間の和音
  deduce: () => { for (const [f, d] of [[523, 0], [659, 0.07], [784, 0.14], [1046, 0.22]]) tone({ type: 'triangle', freq: f, dur: 0.45, vol: 0.065, delay: d }); },
  // 0.8秒波形割り込み尋問の「待った！」インパクト
  objection: () => { burst({ dur: 0.1, vol: 0.16, type: 'highpass', freq: 1600 }); tone({ type: 'sawtooth', freq: 293, to: 587, dur: 0.14, vol: 0.08 }); tone({ type: 'triangle', freq: 880, dur: 0.35, vol: 0.07, delay: 0.06 }); },
  // スマホ端末の着信・通知バイブ
  phone: () => { tone({ type: 'sine', freq: 1046, dur: 0.07, vol: 0.045 }); tone({ type: 'sine', freq: 1318, dur: 0.11, vol: 0.045, delay: 0.08 }); },
  // 物理レバーでAI乗っ取りを粉砕する重いアナログ遮断音
  clunk: () => { burst({ dur: 0.16, vol: 0.22, type: 'lowpass', freq: 520 }); tone({ type: 'square', freq: 95, to: 42, dur: 0.28, vol: 0.14 }); tone({ type: 'sine', freq: 660, to: 990, dur: 0.32, vol: 0.06, delay: 0.16 }); },
  // 極秘実績トロフィー解除のチャイム
  trophy: () => { for (const [f, d] of [[587, 0], [880, 0.09], [1174, 0.18]]) tone({ type: 'sine', freq: f, dur: 0.55, vol: 0.06, delay: d }); },
  // v10.0 ドラマ用フォーリー＆情景効果音（ナレーションなしで空気と行動を伝える）
  rainDrop: () => {
    for (let i = 0; i < 3; i++) tone({ type: 'sine', freq: 1450 + Math.random() * 550, to: 620, dur: 0.075, vol: 0.04, delay: i * 0.34 + Math.random() * 0.12 });
    burst({ dur: 0.45, vol: 0.055, type: 'bandpass', freq: 1800, q: 0.6 });
  },
  lever: () => {
    burst({ dur: 0.12, vol: 0.14, type: 'bandpass', freq: 640, q: 1.4 });
    tone({ type: 'sawtooth', freq: 112, to: 58, dur: 0.24, vol: 0.09, delay: 0.04 });
    burst({ dur: 0.07, vol: 0.12, type: 'highpass', freq: 1400, delay: 0.19 });
  },
  clickStop: () => {
    burst({ dur: 0.03, vol: 0.13, type: 'highpass', freq: 2400 });
    tone({ type: 'triangle', freq: 340, to: 68, dur: 1.35, vol: 0.065, attack: 0.02, delay: 0.12 });
    burst({ dur: 0.9, vol: 0.075, type: 'lowpass', freq: 520, delay: 0.15 });
  },
  fanHum: () => {
    burst({ dur: 0.75, vol: 0.08, type: 'bandpass', freq: 420, q: 1.1 });
    tone({ type: 'sine', freq: 118, to: 122, dur: 0.9, vol: 0.04, attack: 0.08 });
    burst({ dur: 0.06, vol: 0.055, type: 'highpass', freq: 3200, delay: 0.35 });
  },
  keyboard: () => {
    for (let i = 0; i < 6; i++) burst({ dur: 0.022, vol: 0.05, type: 'highpass', freq: 2300, delay: i * (0.065 + Math.random() * 0.04) });
  },
  camera: () => {
    for (let i = 0; i < 3; i++) {
      burst({ dur: 0.035, vol: 0.11, type: 'highpass', freq: 2100, delay: i * 0.22 });
      tone({ freq: 1150, to: 540, dur: 0.045, vol: 0.04, delay: i * 0.22 + 0.02 });
    }
  },
  phoneBuzz: () => {
    for (const d of [0, 0.38]) {
      tone({ type: 'sawtooth', freq: 92, to: 84, dur: 0.22, vol: 0.06, delay: d });
      burst({ dur: 0.22, vol: 0.05, type: 'lowpass', freq: 320, delay: d });
    }
  },
  siren: () => {
    tone({ type: 'sawtooth', freq: 540, to: 780, dur: 0.55, vol: 0.05, attack: 0.08 });
    tone({ type: 'sawtooth', freq: 780, to: 520, dur: 0.55, vol: 0.045, attack: 0.04, delay: 0.58 });
  },
  heartbeat: () => {
    tone({ type: 'sine', freq: 72, to: 38, dur: 0.22, vol: 0.16, attack: 0.01 });
    tone({ type: 'sine', freq: 66, to: 34, dur: 0.26, vol: 0.13, attack: 0.01, delay: 0.28 });
  },
  crowd: () => {
    burst({ dur: 1.1, vol: 0.1, type: 'bandpass', freq: 680, q: 0.9 });
    burst({ dur: 0.9, vol: 0.06, type: 'bandpass', freq: 1150, q: 1.2, delay: 0.2 });
  },
  paper: () => {
    burst({ dur: 0.18, vol: 0.08, type: 'bandpass', freq: 1700, q: 0.8 });
    burst({ dur: 0.14, vol: 0.06, type: 'highpass', freq: 2400, delay: 0.12 });
  },
  wind: () => {
    burst({ dur: 1.2, vol: 0.11, type: 'bandpass', freq: 520, q: 1.3 });
    tone({ type: 'sine', freq: 260, to: 185, dur: 1.1, vol: 0.025, attack: 0.2, delay: 0.1 });
  },
  birds: () => {
    for (const [f1, f2, d] of [[2400, 3100, 0.1], [2950, 2300, 0.24], [2600, 3350, 0.62]]) {
      tone({ type: 'sine', freq: f1, to: f2, dur: 0.09, vol: 0.028, attack: 0.01, delay: d });
    }
  },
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

function every(timers, minMs, maxMs, fn) {
  const next = () => {
    const id = setTimeout(() => { if (ctx && enabled) fn(); next(); }, minMs + Math.random() * (maxMs - minMs));
    timers.push(id);
  };
  next();
}

const AMB = {
  eve: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 2400, q: 0.5, vol: 0.12 }), hum(g, 49, 0.03)],
  f38: (g, t) => [loopNoise(g, { type: 'highpass', freq: 900, vol: 0.14 }), loopNoise(g, { freq: 220, vol: 0.12 }), hum(g, 55, 0.02)],
  f38day: (g, t) => [loopNoise(g, { freq: 220, vol: 0.12 }), hum(g, 55, 0.02)],
  f14day: (g, t) => {
    every(t, 2500, 6000, () => { const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) burst({ dur: 0.02, vol: 0.03, type: 'highpass', freq: 2500, delay: i * (0.08 + Math.random() * 0.08), bus: ambBus }); });
    return [loopNoise(g, { freq: 260, vol: 0.16 }), loopNoise(g, { type: 'bandpass', freq: 600, q: 0.8, vol: 0.05, rate: 0.6 })];
  },
  f1day: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 520, q: 0.9, vol: 0.16, rate: 0.7 }), loopNoise(g, { freq: 240, vol: 0.1 })],
  tn: (g, t) => [loopNoise(g, { freq: 180, vol: 0.16 }), hum(g, 50, 0.03), hum(g, 100.4, 0.012)],
  roof: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 700, q: 0.6, vol: 0.2, rate: 0.5 }), loopNoise(g, { freq: 120, vol: 0.12 })],
  car: (g, t) => [loopNoise(g, { freq: 140, vol: 0.28 }), hum(g, 46, 0.03)],
  f22: (g, t) => [loopNoise(g, { freq: 420, vol: 0.35, rate: 1.4 }), hum(g, 60, 0.05), hum(g, 120.5, 0.02)],
  f14: (g, t) => {
    every(t, 1800, 4500, () => { const n = 3 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) burst({ dur: 0.02, vol: 0.03, type: 'highpass', freq: 2500, delay: i * (0.06 + Math.random() * 0.06), bus: ambBus }); });
    return [loopNoise(g, { freq: 260, vol: 0.16 }), loopNoise(g, { type: 'highpass', freq: 900, vol: 0.06 })];
  },
  f9: (g, t) => {
    every(t, 2500, 7000, () => tone({ freq: 1200 + Math.random() * 600, dur: 0.06, vol: 0.02, bus: ambBus }));
    return [loopNoise(g, { freq: 300, vol: 0.14 }), loopNoise(g, { type: 'highpass', freq: 900, vol: 0.08 }), hum(g, 50, 0.02)];
  },
  f1: (g, t) => [loopNoise(g, { type: 'highpass', freq: 700, vol: 0.2 }), loopNoise(g, { type: 'bandpass', freq: 520, q: 0.9, vol: 0.18, rate: 0.7 })],
  annex: (g, t) => {
    every(t, 1500, 4200, () => tone({ freq: 1900, to: 900, dur: 0.09, vol: 0.05, bus: ambBus }));
    return [loopNoise(g, { freq: 120, vol: 0.22 }), hum(g, 41, 0.03)];
  },
  committee: (g, t) => [hum(g, 55, 0.04), hum(g, 82.6, 0.025), loopNoise(g, { freq: 160, vol: 0.08 })],
  wh: (g, t) => {
    every(t, 2200, 5500, () => { const n = 2 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) burst({ dur: 0.02, vol: 0.03, type: 'highpass', freq: 2500, delay: i * (0.07 + Math.random() * 0.07), bus: ambBus }); });
    return [loopNoise(g, { freq: 300, vol: 0.13 }), loopNoise(g, { type: 'bandpass', freq: 900, q: 0.6, vol: 0.05, rate: 0.6 }), hum(g, 60, 0.012)];
  },
  whroof: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 500, q: 0.5, vol: 0.18, rate: 0.4 }), loopNoise(g, { freq: 150, vol: 0.1 })],
  hall: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 650, q: 1.1, vol: 0.22, rate: 0.9 }), loopNoise(g, { freq: 200, vol: 0.12 }), hum(g, 50, 0.02)],
  bj: (g, t) => [loopNoise(g, { freq: 200, vol: 0.15 }), loopNoise(g, { type: 'bandpass', freq: 420, q: 0.7, vol: 0.05, rate: 0.5 }), hum(g, 50, 0.025)],
  // v10.0 映画シネマ用・情景環境音レイヤー
  rainVault: (g, t) => {
    every(t, 1400, 3600, () => tone({ freq: 1700 + Math.random() * 450, to: 760, dur: 0.08, vol: 0.045, bus: ambBus }));
    return [loopNoise(g, { type: 'bandpass', freq: 1200, q: 0.5, vol: 0.14 }), loopNoise(g, { freq: 130, vol: 0.2 }), hum(g, 55, 0.035)];
  },
  labFan: (g, t) => {
    every(t, 2800, 6200, () => burst({ dur: 0.04, vol: 0.028, type: 'highpass', freq: 2900, bus: ambBus }));
    return [loopNoise(g, { type: 'bandpass', freq: 380, q: 1.0, vol: 0.16, rate: 0.85 }), loopNoise(g, { type: 'highpass', freq: 1400, vol: 0.05 }), hum(g, 60, 0.022)];
  },
  dawn: (g, t) => {
    every(t, 4200, 8800, () => tone({ freq: 2500 + Math.random() * 600, to: 3100, dur: 0.08, vol: 0.018, bus: ambBus }));
    return [loopNoise(g, { type: 'bandpass', freq: 620, q: 0.6, vol: 0.08, rate: 0.45 }), hum(g, 50, 0.01)];
  },
  snowBj: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 520, q: 1.1, vol: 0.17, rate: 0.42 }), loopNoise(g, { freq: 180, vol: 0.14 }), hum(g, 50, 0.024)],
  genevaLake: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 580, q: 0.7, vol: 0.14, rate: 0.5 }), loopNoise(g, { freq: 210, vol: 0.1 }), hum(g, 50, 0.012)],
  warRoom: (g, t) => {
    every(t, 2600, 5400, () => tone({ freq: 1320, dur: 0.07, vol: 0.022, bus: ambBus }));
    return [loopNoise(g, { freq: 180, vol: 0.18 }), hum(g, 48, 0.04), hum(g, 96.4, 0.015)];
  },
  dcHall: (g, t) => [loopNoise(g, { freq: 440, vol: 0.3, rate: 1.3 }), hum(g, 60, 0.045), hum(g, 120.4, 0.02)],
  stars: (g, t) => [loopNoise(g, { type: 'bandpass', freq: 920, q: 0.8, vol: 0.06, rate: 0.3 }), hum(g, 110, 0.012), hum(g, 165, 0.008)],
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

/* ---------- 音楽（全26曲の中身は music.js） ---------- */
export function music(name) {
  if (!ctx) { wantedMusic = name; return; }
  if (mus && mus.name === name) return;
  if (mus) mus.stop();
  mus = null;
  if (!name || !CUES[name]) return;
  mus = playCue(ctx, musicBus, name);
}
export const currentMusic = () => (mus ? mus.name : null);
