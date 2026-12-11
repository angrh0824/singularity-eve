// 音楽。./audio/bgm/<cue>.mp3 が配置されていればスタジオ音源（全26曲）をシームレスループ再生し、
// まだない曲はブラウザ内のWebAudioシンセへ自動でフォールバックする。
// 曲を替えるときは、前の曲をゆっくりフェードアウトしてから次を入れる。マップを歩いているあいだは鳴らさない。

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const hz = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] - 4) * 12 - 9) / 12); };

// スタジオBGMファイル（./audio/bgm/<name>.mp3）の存在キャッシュ。manifest.json を一度だけ読み、未配置曲での404を防ぐ
const trackBuf = new Map(); // name -> AudioBuffer | false | Promise
let bgmManifest = null;
let bgmManifestLoading = null;

function loadBgmManifest() {
  if (bgmManifest) return Promise.resolve(bgmManifest);
  if (bgmManifestLoading) return bgmManifestLoading;
  bgmManifestLoading = fetch('./audio/bgm/manifest.json')
    .then(r => (r.ok ? r.json() : null))
    .then(arr => { bgmManifest = Array.isArray(arr) ? new Set(arr) : null; return bgmManifest; })
    .catch(() => { bgmManifest = null; return null; });
  return bgmManifestLoading;
}

function loadTrack(ctx, name) {
  if (trackBuf.has(name)) return Promise.resolve(trackBuf.get(name));
  const p = loadBgmManifest()
    .then(set => {
      if (set && !set.has(name)) return false;
      return fetch(`./audio/bgm/${name}.mp3`).then(r => {
        if (!r.ok) return false;
        const ct = r.headers.get('content-type') || '';
        if (ct.includes('text/html')) return false;
        return r.arrayBuffer().then(ab => ctx.decodeAudioData(ab));
      });
    })
    .then(buf => { trackBuf.set(name, buf || false); return buf || false; })
    .catch(() => { trackBuf.set(name, false); return false; });
  trackBuf.set(name, p);
  return p;
}

function piano(ctx, bus, note, t, dur, vol) {
  const f = hz(note);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2600, t);
  lp.frequency.exponentialRampToValueAtTime(900, t + dur);
  lp.connect(g).connect(bus);
  for (const [mul, type, v] of [[1, 'triangle', 1], [2, 'sine', 0.25], [3, 'sine', 0.08]]) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f * mul;
    const og = ctx.createGain();
    og.gain.value = v;
    o.connect(og).connect(lp);
    o.start(t);
    o.stop(t + dur + 0.1);
  }
}

function pad(ctx, bus, notes, t, dur, vol) {
  const edge = Math.min(1.6, dur / 3);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + edge);
  g.gain.setValueAtTime(vol, t + dur - edge);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 700;
  lp.Q.value = 0.3;
  lp.connect(g).connect(bus);
  for (const n of notes) {
    for (const cents of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n);
      o.detune.value = cents;
      const og = ctx.createGain();
      og.gain.value = 0.18 / notes.length;
      o.connect(og).connect(lp);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
  }
}

function pulse(ctx, bus, t, vol) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(70, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + 0.4);
}

// 簡易シンセフォールバック生成ヘルパー（MP3がある本番ではスタジオMP3が自動優先される）
function simpleCue(bpm, chords, { arp = false, beatPulse = false, padVol = 0.44 } = {}) {
  return {
    bpm,
    bar(ctx, bus, i, t, b) {
      const ch = chords[i % chords.length];
      pad(ctx, bus, ch.slice(1), t, b * 4.2, padVol);
      piano(ctx, bus, ch[0], t, b * 4, 0.13);
      if (arp) [1, 2, 3, 2].forEach((k, j) => { if (ch[k]) piano(ctx, bus, ch[k], t + j * b, b * 2.4, 0.07); });
      if (beatPulse) for (const at of [0, 2]) pulse(ctx, bus, t + at * b, 0.22);
    },
  };
}

// 全26曲のキュー定義（各 ./audio/bgm/<cue>.mp3 と1対1対応）
export const CUES = {
  // === 基幹8曲 ===
  theme: {
    bpm: 66,
    bar(ctx, bus, i, t, b) {
      const ch = [['A2', 'A3', 'C4', 'E4'], ['F2', 'A3', 'C4', 'F4'], ['C3', 'G3', 'C4', 'E4'], ['G2', 'G3', 'B3', 'D4']][i % 4];
      pad(ctx, bus, ch.slice(1), t, b * 4.2, 0.5);
      piano(ctx, bus, ch[0], t, b * 4, 0.16);
      [1, 2, 3, 2, 1, 2, 3, 2].forEach((k, j) => piano(ctx, bus, ch[k], t + j * b / 2, b * 2, 0.07));
      if (i % 8 >= 4) {
        const m = [[['E5', 0, 1.5], ['D5', 1.5, 0.5], ['C5', 2, 2]], [['C5', 0, 1], ['B4', 1, 1], ['A4', 2, 2]], [['G4', 0, 2], ['A4', 2, 2]], [['B4', 0, 3], ['D5', 3, 1]]][i % 4];
        m.forEach(([n, at, len]) => piano(ctx, bus, n, t + at * b, len * b + 1, 0.1));
      }
    },
  },
  family: {
    bpm: 72,
    bar(ctx, bus, i, t, b) {
      const ch = [['F3', 'A4', 'C5', 'F5'], ['E3', 'G4', 'C5', 'E5'], ['D3', 'F4', 'A4', 'D5'], ['C3', 'E4', 'G4', 'C5']][i % 4];
      pad(ctx, bus, [ch[1], ch[2]], t, b * 4.2, 0.28);
      piano(ctx, bus, ch[0], t, b * 4, 0.1);
      [[1, 0], [2, 1], [3, 2], [2, 3]].forEach(([k, at]) => piano(ctx, bus, ch[k], t + at * b, b * 3, 0.06));
      if (i % 4 === 3) piano(ctx, bus, 'G5', t + 3.5 * b, b * 3, 0.05);
    },
  },
  tension: {
    bpm: 84,
    bar(ctx, bus, i, t, b) {
      pad(ctx, bus, i % 2 ? ['D2', 'A2', 'Eb3'] : ['D2', 'A2', 'D3'], t, b * 4.2, 0.55);
      for (const at of [0, 0.4, 2, 2.4]) pulse(ctx, bus, t + at * b, at % 2 ? 0.22 : 0.32);
      if (i % 4 === 3) piano(ctx, bus, 'Eb5', t + 3 * b, b * 3, 0.05);
    },
  },
  finale: {
    bpm: 60,
    bar(ctx, bus, i, t, b) {
      const ch = [['C3', 'G3', 'C4', 'E4'], ['B2', 'G3', 'D4', 'G4'], ['A2', 'E3', 'A3', 'C4'], ['F2', 'C4', 'F4', 'A4']][i % 4];
      pad(ctx, bus, ch.slice(1), t, b * 4.2, 0.45);
      piano(ctx, bus, ch[0], t, b * 4, 0.13);
      [1, 2, 3, 2].forEach((k, j) => piano(ctx, bus, ch[k], t + j * b, b * 3, 0.07));
      if (i % 8 === 7) piano(ctx, bus, 'E5', t + 2 * b, b * 4, 0.08);
    },
  },
  loss: {
    bpm: 52,
    bar(ctx, bus, i, t, b) {
      const ch = [['A2', 'E3', 'A3', 'C4'], ['G2', 'E3', 'G3', 'C4'], ['F2', 'C3', 'F3', 'A3'], ['E2', 'B2', 'E3', 'G#3']][i % 4];
      pad(ctx, bus, ch.slice(1), t, b * 4.2, 0.4);
      piano(ctx, bus, ch[0], t, b * 4, 0.12);
      piano(ctx, bus, ['E4', 'D4', 'C4', 'B3'][i % 4], t + 2 * b, b * 3, 0.07);
    },
  },
  audit: {
    bpm: 76,
    bar(ctx, bus, i, t, b) {
      const ch = [['C2', 'G2', 'Eb3', 'B3'], ['C2', 'Gb2', 'Eb3', 'Bb3']][i % 2];
      pad(ctx, bus, ch.slice(1), t, b * 4.2, 0.42);
      piano(ctx, bus, ch[3], t + (i % 2 ? 1.5 : 0.5) * b, b * 2.5, 0.06);
      pulse(ctx, bus, t, 0.18);
    },
  },
  beijing: {
    bpm: 62,
    bar(ctx, bus, i, t, b) {
      const ch = [['D2', 'A2', 'D3', 'F3'], ['Bb1', 'F2', 'Bb2', 'D3'], ['C2', 'G2', 'C3', 'E3'], ['A1', 'E2', 'A2', 'C#3']][i % 4];
      pad(ctx, bus, ch.slice(1), t, b * 4.3, 0.52);
      piano(ctx, bus, ch[0], t, b * 4, 0.14);
      if (i % 2 === 1) piano(ctx, bus, ch[3], t + 2 * b, b * 3, 0.07);
    },
  },
  cosmos: {
    bpm: 64,
    bar(ctx, bus, i, t, b) {
      const ch = [['F2', 'C3', 'A3', 'E4'], ['G2', 'D3', 'B3', 'F#4'], ['A2', 'E3', 'C4', 'G4'], ['C3', 'G3', 'E4', 'B4']][i % 4];
      pad(ctx, bus, ch.slice(1), t, b * 4.3, 0.48);
      piano(ctx, bus, ch[0], t, b * 4, 0.13);
      [1, 2, 3, 2].forEach((k, j) => piano(ctx, bus, ch[k], t + j * b, b * 3.5, 0.08));
    },
  },

  // === 追加18曲（計26曲・各章・主人公・AI・ミニゲーム・結末のライトモチーフ） ===
  warehouse:       simpleCue(78, [['G2','G3','B3','D4'], ['E2','G3','B3','E4'], ['C2','G3','C4','E4'], ['D2','F#3','A3','D4']], { arp: true, padVol: 0.34 }),
  cold_open:       simpleCue(56, [['F#2','F#3','C#4','A4'], ['D2','D3','A3','F#4'], ['B1','B2','F#3','D4'], ['C#2','C#3','G#3','F4']], { padVol: 0.48 }),
  voss_sf:         simpleCue(68, [['E2','E3','G3','B3'], ['C2','E3','G3','C4'], ['A1','E3','A3','C4'], ['B1','D#3','F#3','B3']], { arp: true }),
  kane_dc:         simpleCue(70, [['G2','G3','Bb3','D4'], ['Eb2','G3','Bb3','Eb4'], ['F2','F3','A3','C4'], ['D2','F#3','A3','D4']], { arp: true }),
  mercer_stage:    simpleCue(112, [['C#2','C#3','E3','G#3'], ['A1','C#3','E3','A3'], ['E2','E3','G#3','B3'], ['B1','D#3','F#3','B3']], { arp: true, beatPulse: true }),
  negotiation:     simpleCue(88, [['G2','G3','Bb3','D4'], ['C2','G3','C4','Eb4'], ['Eb2','G3','Bb3','Eb4'], ['D2','F#3','A3','D4']], { beatPulse: true }),
  vesper_talk:     simpleCue(62, [['D2','D3','F#3','A3'], ['E2','E3','G#3','B3'], ['B1','D3','F#3','B3'], ['A1','C#3','E3','A3']], { arp: true, padVol: 0.38 }),
  xuanniao_talk:   simpleCue(58, [['E2','E3','F3','B3'], ['F2','F3','A3','C4'], ['D2','D3','A3','D4'], ['E2','E3','B3','E4']], { arp: true, padVol: 0.4 }),
  committee_night: simpleCue(64, [['C2','C3','Eb3','G3'], ['Ab1','C3','Eb3','Ab3'], ['F1','C3','F3','Ab3'], ['G1','B2','D3','G3']], { beatPulse: true, padVol: 0.52 }),
  testimony:       simpleCue(116, [['A2','A3','C4','E4'], ['F2','A3','C4','F4'], ['D2','A3','D4','F4'], ['E2','G#3','B3','E4']], { arp: true, beatPulse: true }),
  stray_ai:        simpleCue(66, [['D2','D3','F3','A3'], ['Bb1','D3','F3','Bb3'], ['G1','D3','G3','Bb3'], ['A1','C#3','E3','A3']], { arp: true, padVol: 0.38 }),
  geneva:          simpleCue(64, [['C2','C3','Eb3','G3'], ['Ab1','C3','Eb3','Ab3'], ['Eb2','Bb2','Eb3','G3'], ['Bb1','Bb2','D3','F3']], { arp: true, padVol: 0.36 }),
  strait_crisis:   simpleCue(124, [['F2','F3','Ab3','C4'], ['Db2','F3','Ab3','Db4'], ['Eb2','G3','Bb3','Eb4'], ['C2','E3','G3','C4']], { beatPulse: true, padVol: 0.54 }),
  genius_nation:   simpleCue(104, [['A2','A3','C#4','E4'], ['F#2','F#3','A3','C#4'], ['D2','D3','F#3','A3'], ['E2','E3','G#3','B3']], { arp: true }),
  physical_rsi:    simpleCue(98, [['B1','B2','D3','F#3'], ['G1','B2','D3','G3'], ['E1','B2','E3','G3'], ['F#1','A#2','C#3','F#3']], { arp: true, beatPulse: true }),
  shutdown:        simpleCue(128, [['Eb2','Eb3','Gb3','Bb3'], ['B1','Eb3','Gb3','B3'], ['Ab1','Eb3','Ab3','B3'], ['Bb1','D3','F3','Bb3']], { beatPulse: true, padVol: 0.55 }),
  golden_cage:     simpleCue(58, [['Ab2','Ab3','C4','Eb4'], ['F2','Ab3','C4','F4'], ['Db2','F3','Ab3','Db4'], ['Eb2','G3','Bb3','Eb4']], { arp: true, padVol: 0.4 }),
  dominion:        simpleCue(68, [['C2','C3','G3','Eb4'], ['Ab1','Ab2','Eb3','C4'], ['F1','F2','C3','Ab3'], ['G1','G2','D3','B3']], { padVol: 0.55 }),
};

// スタジオMP3（public/audio/bgm/<name>.mp3）があればそれをシームレス再生し、なければWebAudioシンセへフォールバックする
export function playCue(ctx, bus, name) {
  const cue = CUES[name] || CUES.theme;
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(bus);
  let stopped = false;
  let timer = null;
  let srcNode = null;

  const startSynth = () => {
    if (stopped) return;
    gain.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
    const beat = 60 / cue.bpm;
    let i = 0;
    let next = ctx.currentTime + 0.15;
    const tick = () => {
      if (stopped) return;
      if (next < ctx.currentTime) {
        const behind = Math.ceil((ctx.currentTime - next) / (beat * 4));
        i += behind;
        next += behind * beat * 4;
      }
      while (next < ctx.currentTime + 0.6) {
        try { cue.bar(ctx, gain, i, next, beat); } catch (e) {}
        i++;
        next += beat * 4;
      }
      timer = setTimeout(tick, 200);
    };
    tick();
  };

  loadTrack(ctx, name).then(buf => {
    if (stopped) return;
    if (buf) {
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.connect(gain);
      // スタジオ音源はシンセよりダイナミクスが豊かなため少し音量補正
      gain.gain.setTargetAtTime(2.2, ctx.currentTime, 1.4);
      s.start(0);
      srcNode = s;
    } else {
      startSynth();
    }
  });

  return {
    name,
    stop() {
      stopped = true;
      clearTimeout(timer);
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.8);
      setTimeout(() => {
        if (srcNode) { try { srcNode.stop(); } catch (e) {} }
        try { gain.disconnect(); } catch (e) {}
      }, 4000);
    },
  };
}
