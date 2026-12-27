// tools/pack_vids_scripts.mjs
// tools/voice_acting_plan.json (706行・22話者) を、
// Google Vids (Gemini 3.8 Flash Lite TTS) の3プロジェクト（計約40シーン、1シーン<=1,750文字）へパックする。
// - 耳＆F0計測で確定した18プリセット配役表 (CAST_VIDS)
// - 演技レジスターに応じた公式英語音声タグ ([cautious], [serious], [whisper], [sigh], [hopeful] 等) を自動付与
// - 各セリフ間は `\n\n[long pause]\n\n` で確実に >= 0.8s の無音谷を形成（後のWhisper+無音分割精度を100%に）
import fs from 'node:fs';
import path from 'node:path';

const PLAN_PATH = 'tools/voice_acting_plan.json';
const OUT_MANIFEST = 'tools/vids_pack_manifest.json';
const STAGE_DIR = 'C:/Users/asuki/.gemini/antigravity/brain/775f9247-41f5-4ab1-9180-8d8a537081b3/browser_sandbox/references';

// 耳＋F0計測で検証済みの完全配役表（性別・年齢・主要キャラ完全非重複）
export const CAST_VIDS = {
  'ナレーター': { preset: 'Mude', region: '日本語（東京）', pitch: '低音域' },
  'レオ':       { preset: 'Reid', region: '日本語（東京）', pitch: '中音域' },
  'オカフォー': { preset: 'Nabi', region: '日本語（東京）', pitch: '中音域' },
  '陳':         { preset: 'Zuri', region: '日本語（東京）', pitch: '高音域' },
  'ケイン':     { preset: 'Nyla', region: '多言語',         pitch: '高音域' },
  'ギデオン':   { preset: 'Rezo', region: '日本語（東京）', pitch: '中音域' },
  'ヴェスパー': { preset: 'Fira', region: '多言語',         pitch: '高音域' },
  '玄鳥':       { preset: 'Umi',  region: '多言語',         pitch: '中音域' },
  '周蘭':       { preset: 'Hozi', region: '日本語（東京）', pitch: '高音域' },
  'ノア':       { preset: 'Zeno', region: '多言語',         pitch: '中音域' },
  '王浩':       { preset: 'Enzi', region: '日本語（大阪）', pitch: '中音域' },
  '李明':       { preset: 'Knox', region: '多言語',         pitch: '低音域' },
  'ラミレス':   { preset: 'Jett', region: '多言語',         pitch: '低音域' },
  'マーサー':   { preset: 'Paz',  region: '多言語',         pitch: '低音域' },
  '抗議者':     { preset: 'Hapo', region: '日本語（福岡）', pitch: '低音域' },
  '分析官':     { preset: 'Zuri', region: '日本語（東京）', pitch: '高音域' },
  'ロウ':       { preset: 'Kori', region: '日本語（大阪）', pitch: '低音域' },
  '娘':         { preset: 'Hozi', region: '日本語（東京）', pitch: '高音域' },
  'ンコシ':     { preset: 'Kozu', region: '日本語（福岡）', pitch: '低音域' },
  '交渉官':     { preset: 'Holt', region: '多言語',         pitch: '低音域' },
  '大統領':     { preset: 'Knox', region: '多言語',         pitch: '低音域' },
  '劉':         { preset: 'Holt', region: '多言語',         pitch: '低音域' },
};

// Scene 16でGoogle Vids自身が生成・実証した公式英語音声タグをレジスター別に付与
function tagPrefixFor(item) {
  const txt = String(item.text || '');
  switch (item.register) {
    case 'tense':
      if (/(ねえ|聞こえる|黙って|極秘|秘密|地下室|覚えてる)/.test(txt)) return '[whisper] ';
      return '[cautious] ';
    case 'urgent':
      if (/(！|!)/.test(txt)) return '[serious] [fast pace] ';
      return '[serious] ';
    case 'sorrow':
      return '[sigh] [slow pace] ';
    case 'warm':
      if (/(！|!)/.test(txt)) return '[excited] ';
      return '[hopeful] ';
    case 'crisis_doc':
      return '[serious] ';
    case 'documentary':
      return '[thoughtful] ';
    case 'uncanny_ai':
      return '[natural] ';
    default:
      return '';
  }
}

const MAX_SCENE_CHARS = 1500; // 2,500文字制限に対して十分な余裕
const MAX_LINES_PER_SCENE = 22; // 無音分割と生成時間の安定性

function packSpeakerScenes(speaker, items) {
  const cast = CAST_VIDS[speaker];
  if (!cast) throw new Error(`Missing cast for speaker: ${speaker}`);
  const scenes = [];
  let bucket = [];
  let curLen = 0;

  for (const it of items) {
    const tagged = `${tagPrefixFor(it)}${it.ttsText}`;
    const addLen = tagged.length + (bucket.length ? 16 : 0); // "\n\n[long pause]\n\n"
    if (bucket.length > 0 && (curLen + addLen > MAX_SCENE_CHARS || bucket.length >= MAX_LINES_PER_SCENE)) {
      scenes.push(bucket);
      bucket = [];
      curLen = 0;
    }
    bucket.push({
      id: it.id,
      speaker,
      ch: it.ch,
      register: it.register,
      targetRmsDb: it.targetRmsDb,
      ttsText: it.ttsText,
      taggedText: tagged,
    });
    curLen += addLen;
  }
  if (bucket.length > 0) scenes.push(bucket);

  return scenes.map((lines, idx) => ({
    speaker,
    part: idx + 1,
    totalParts: scenes.length,
    preset: cast.preset,
    region: cast.region,
    pitch: cast.pitch,
    lineCount: lines.length,
    charCount: lines.map(l => l.taggedText).join('\n\n[long pause]\n\n').length,
    script: lines.map(l => l.taggedText).join('\n\n[long pause]\n\n'),
    lines,
  }));
}

const plan = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
const bySpeaker = new Map();
for (const item of plan) {
  if (!bySpeaker.has(item.speaker)) bySpeaker.set(item.speaker, []);
  bySpeaker.get(item.speaker).push(item);
}

const MAIN_SPEAKERS = ['オカフォー', 'レオ', '陳', 'ケイン', 'ギデオン', 'ヴェスパー'];
const SUPPORT_SPEAKERS = [...bySpeaker.keys()].filter(s => s !== 'ナレーター' && !MAIN_SPEAKERS.includes(s));

function estSceneSec(sc) {
  const spoken = sc.lines.reduce((a, l) => a + l.ttsText.length, 0);
  return spoken / 4.8 + sc.lineCount * 1.15;
}

function makeProject(title, scenesIn) {
  const scenes = scenesIn.map((sc, i) => ({ ...sc, sceneNum: i + 1 }));
  return {
    title,
    sceneCount: scenes.length,
    totalLines: scenes.reduce((s, sc) => s + sc.lineCount, 0),
    totalChars: scenes.reduce((s, sc) => s + sc.charCount, 0),
    estMin: Number((scenes.reduce((s, sc) => s + estSceneSec(sc), 0) / 60).toFixed(1)),
    scenes,
  };
}

function buildScenesFor(speakerList) {
  const scenes = [];
  for (const sp of speakerList) {
    scenes.push(...packSpeakerScenes(sp, bySpeaker.get(sp) || []));
  }
  return scenes;
}

// Google Vids 30分上限に対して安全な余裕（<= 22分/プロジェクト）を持つように自動分割
function splitByMinutes(baseTitle, scenes, maxMin = 22.0) {
  const chunks = [];
  let cur = [];
  let curMin = 0;
  for (const sc of scenes) {
    const m = estSceneSec(sc) / 60;
    if (cur.length > 0 && curMin + m > maxMin) {
      chunks.push(cur);
      cur = [];
      curMin = 0;
    }
    cur.push(sc);
    curMin += m;
  }
  if (cur.length > 0) chunks.push(cur);
  if (chunks.length === 1) return [makeProject(baseTitle, chunks[0])];
  return chunks.map((ch, idx) => makeProject(`${baseTitle}_${String.fromCharCode(65 + idx)}`, ch));
}

const projects = [
  ...splitByMinutes('SE_VOICES_P1_NARR', buildScenesFor(['ナレーター'])),
  ...splitByMinutes('SE_VOICES_P2_MAIN', buildScenesFor(MAIN_SPEAKERS)),
  ...splitByMinutes('SE_VOICES_P3_SUPP', buildScenesFor(SUPPORT_SPEAKERS)),
];

const manifest = { version: 'v9.1', generatedAt: new Date().toISOString(), cast: CAST_VIDS, projects };
fs.writeFileSync(OUT_MANIFEST, JSON.stringify(manifest, null, 2), 'utf8');

fs.mkdirSync(STAGE_DIR, { recursive: true });
for (const proj of projects) {
  const slim = {
    title: proj.title,
    sceneCount: proj.sceneCount,
    totalLines: proj.totalLines,
    scenes: proj.scenes.map(sc => ({
      sceneNum: sc.sceneNum,
      label: `S${String(sc.sceneNum).padStart(2, '0')}`,
      speaker: sc.speaker,
      preset: sc.preset,
      region: sc.region,
      pitch: sc.pitch,
      lineCount: sc.lineCount,
      charCount: sc.charCount,
      script: sc.script,
    })),
  };
  const out = path.join(STAGE_DIR, `${proj.title}.json`);
  fs.writeFileSync(out, JSON.stringify(slim, null, 2), 'utf8');
  console.log(`Staged ${proj.title}: ${proj.sceneCount} scenes | ${proj.totalLines} lines | ~${proj.estMin} min -> ${out}`);
}
const sumLines = projects.reduce((s, p) => s + p.totalLines, 0);
console.log(`TOTAL LINES PACKED: ${sumLines} / ${plan.length}`);
if (sumLines !== plan.length) throw new Error('Line count mismatch!');
