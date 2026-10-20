// 音楽。音のファイルは使わず、ブラウザの中で合成する（sound.js と同じ仕組み）。
// 場面の気分ごとの短い曲（cue）を、くり返し鳴らす。ピアノに似た音と、やわらかい和音と、低い鼓動だけで作る。
// 曲を替えるときは、前の曲をゆっくり消してから次を入れる。マップを歩いているあいだは鳴らさない（環境音だけ）。

const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
// 'A4' → 周波数
const hz = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return 440 * Math.pow(2, (NOTE[m[1]] + (+m[2] - 4) * 12 - 9) / 12); };

// ピアノに似た音：三角波と、その倍音を、すぐに立ち上げてゆっくり減らす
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

// やわらかい和音：少しずらしたのこぎり波を、低い音だけ通して、ゆっくり出し入れする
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

// 心臓の鼓動に似た、低い音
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

// 曲の中身。bar(ctx, bus, i, t, b) が i 小節目を、時刻 t から、1拍 b 秒で鳴らす（1小節は4拍）
export const CUES = {
  // 始まり（章の「ここまでのこと」、章の終わり、タイトル）：イ短調。分散和音と、ときどき短い旋律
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
  // 家族（クレア、ケインの母、陳の娘の場面）：ヘ長調。高い音で、ゆっくり、少しだけ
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
  // 張りつめた時間（制限時間つきの決断から、章の終わりまで）：ニ短調の低い持続音と、鼓動
  tension: {
    bpm: 84,
    bar(ctx, bus, i, t, b) {
      pad(ctx, bus, i % 2 ? ['D2', 'A2', 'Eb3'] : ['D2', 'A2', 'D3'], t, b * 4.2, 0.55);
      for (const at of [0, 0.4, 2, 2.4]) pulse(ctx, bus, t + at * b, at % 2 ? 0.22 : 0.32);
      if (i % 4 === 3) piano(ctx, bus, 'Eb5', t + 3 * b, b * 3, 0.05);
    },
  },
  // 終幕（第31・32章）：ハ長調。ゆっくりした分散和音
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
  // 喪失（滅び、戦争、置き換えの結末）：イ短調。下がっていく、間の多い音
  loss: {
    bpm: 52,
    bar(ctx, bus, i, t, b) {
      const ch = [['A2', 'E3', 'A3', 'C4'], ['G2', 'E3', 'G3', 'C4'], ['F2', 'C3', 'F3', 'A3'], ['E2', 'B2', 'E3', 'G#3']][i % 4];
      pad(ctx, bus, ch.slice(1), t, b * 4.2, 0.4);
      piano(ctx, bus, ch[0], t, b * 4, 0.12);
      piano(ctx, bus, ['E4', 'D4', 'C4', 'B3'][i % 4], t + 2 * b, b * 3, 0.07);
    },
  },
};

// 曲を、小節ごとに少し先まで予約しながら鳴らしつづける。止めるときは stop() を呼ぶ
export function playCue(ctx, bus, name) {
  const cue = CUES[name];
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(bus);
  gain.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
  const beat = 60 / cue.bpm;
  let i = 0;
  let next = ctx.currentTime + 0.15;
  let timer = null;
  const tick = () => {
    while (next < ctx.currentTime + 0.6) {
      try { cue.bar(ctx, gain, i, next, beat); } catch (e) { /* 鳴らせない音は飛ばす */ }
      i++;
      next += beat * 4;
    }
    timer = setTimeout(tick, 200);
  };
  tick();
  return {
    name,
    stop() {
      clearTimeout(timer);
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.8);
      setTimeout(() => gain.disconnect(), 6000);
    },
  };
}
