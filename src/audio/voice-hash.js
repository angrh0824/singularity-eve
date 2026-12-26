// 音声ファイルの決定論的ハッシュ。
// ブラウザ側（dialogue.js / sound.js）と、ビルド・音声生成スクリプト（tools/extract_voices.mjs 等）で
// 同じ関数を使い、「話し手＋セリフ」から一意の短いID（例: v_3a9f1c82b4d0e712）を生成する。

const SPEAKER_ALIAS = {
  'ダニエル・ヴォス': 'レオ',
  'ダニエル': 'レオ',
  'レオ・ヴァンス': 'レオ',
  'ヴォス': 'レオ',
  '陳静': '陳',
  'チェン': '陳',
  'ヴィクトリア・ケイン': 'ケイン',
  'マーラ': 'オカフォー',
  'マーラ・オカフォー': 'オカフォー',
  'マヤ・オカフォー': 'オカフォー',
  'ギデオン・ウォード': 'ギデオン',
  'グラント・マーサー': 'マーサー',
  '李明': '李明',
  '周蘭': '周蘭',
  '王浩': '王浩',
};

export function normalizeSpeaker(raw, pov = '') {
  let s = String(raw || '').trim();
  if (!s || s === 'あなた') {
    const p = String(pov || '').trim();
    if (p.includes('陳')) return '陳';
    if (p.includes('オカフォー') || p.includes('マーラ')) return 'オカフォー';
    if (p.includes('ケイン')) return 'ケイン';
    return 'レオ';
  }
  if (s.startsWith('ヴェスパー') || s.includes('Vesper') || s.includes('超知能') || s.includes('CONSENSUS-01')) return 'ヴェスパー';
  if (s.startsWith('玄鳥') || s.includes('シュアンニアオ')) return '玄鳥';
  if (s.startsWith('MESSAGE')) s = s.replace(/^MESSAGE[\s\u3000]+/, '').trim();
  return SPEAKER_ALIAS[s] || s;
}

export function normalizeVoiceText(text) {
  return String(text || '').trim().replace(/\s+/g, ' ');
}

// 64ビット相当（2系統の32bit FNV-1a）で、数千セリフでも衝突ゼロの短いIDを返す
export function voiceHash(speaker, text) {
  const key = `${speaker}|${normalizeVoiceText(text)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c + ((i & 0xff) << 8));
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const a = (h1 >>> 0).toString(16).padStart(8, '0');
  const b = (h2 >>> 0).toString(16).padStart(8, '0');
  return `v_${a}${b}`;
}
