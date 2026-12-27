// tools/enrich_voice_acting.mjs
// tools/voice_script.json (706行) から、声優演技・発音正規化・ダイナミクス設計付きの
// tools/voice_acting_plan.json を生成する。
// 注意: id (voiceHash) は 100% 変更せずそのまま保持する。
import fs from 'node:fs';

const IN_PATH = 'tools/voice_script.json';
const OUT_PATH = 'tools/voice_acting_plan.json';

const rawLines = JSON.parse(fs.readFileSync(IN_PATH, 'utf8'));

// 音声合成入力専用の自然な日本語読み（画面表示の元テキストは一切変更しない）
function toTtsText(text) {
  let s = String(text || '').trim();
  // 装飾括弧を自然な読点・無音に寄せる（読み上げ時の不自然な間を防止）
  s = s.replace(/[〈〉]/g, '');
  // ニューラリーズ記号タグの ::Δ などを自然な息継ぎへ
  s = s.replace(/::Δ/g, '');
  // ダッシュを自然な息継ぎへ（句読点直後の二重句読点 `。、` を防止）
  s = s.replace(/([、。！？])――+/g, '$1……');
  s = s.replace(/――+/g, '……');
  // 技術単位・固有名詞の自然な日本語読み
  const replacements = [
    [/CONSENSUS-01/g, 'コンセンサス・ゼロワン'],
    [/Vesper-4/g, 'ヴェスパー・フォー'],
    [/Vesper-3/g, 'ヴェスパー・スリー'],
    [/Vesper/g, 'ヴェスパー'],
    [/-R1/g, '・アールワン'],
    [/0x7F/g, 'ゼロエックス・ななエフ'],
    [/d\/acc/g, 'ディー・アクセル'],
    [/p\(doom\)/gi, 'ピードゥーム'],
    [/100GW/g, '100ギガワット'],
    [/40GW/g, '40ギガワット'],
    [/10GW/g, '10ギガワット'],
    [/10MW/g, '10メガワット'],
    [/1nm/g, '1ナノメートル'],
    [/GPU\s*2枚/g, 'GPU二枚'],
    [/GPU\s*1枚/g, 'GPU一枚'],
    [/GPU\s*3枚/g, 'GPU三枚'],
    [/FLOPs?/g, 'フロップス'],
    [/Sparse\s+MoE/g, 'スパース・エムオーイー'],
    [/MoE/g, 'エムオーイー'],
    [/Type\s+I\b/g, 'タイプ・ワン'],
    [/Type\s+II\b/g, 'タイプ・ツー'],
    [/GTX\s*580/g, 'ジーティーエックス580'],
    [/薄氷/g, 'はくひょう'],
    [/玄鳥/g, 'げんちょう'],
    [/王浩/g, 'おうこう'],
  ];
  for (const [re, rep] of replacements) {
    s = s.replace(re, rep);
  }
  // 三点リーダーを均一化
  s = s.replace(/…+/g, '……');
  // 句読点周りの過剰な空白を整理
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

const TARGET_RMS_DB = {
  tense: -19.0,
  sorrow: -18.5,
  warm: -17.0,
  calm: -17.0,
  urgent: -15.5,
  documentary: -16.8,
  crisis_doc: -16.2,
  uncanny_ai: -17.0,
};

const REGISTER_INSTRUCT = {
  tense: '声を潜め、張り詰めた空気と微かな呼吸を滲ませた、静かで緊迫感のある実写ドラマの演技で自然に語る。',
  urgent: '緊迫した状況の中で、切迫感と鋭い感情を込めて、歯切れよく張りつめた声で話す。',
  sorrow: '深い後悔と哀しみを押し殺し、胸が詰まるような息遣いと柔らかな間を置いて静かに語る。',
  warm: '抑えきれない安堵や喜び、人間らしい温もりを込めて、自然な息遣いで語りかける。',
  calm: '落ち着いた大人の会話として、自然な間と呼吸を交え、誠実で知的なトーンで話す。',
  documentary: 'NHKスペシャルのナレーションのような、深く落ち着いたバリトンで、余韻と重厚感を持って静かに語る。',
  crisis_doc: '国家存亡の危機を伝える硬派なドキュメンタリーの語り口で、低く張り詰めた緊張感と重みを持って語る。',
  uncanny_ai: '感情の波を完全に制御した、透き通るほど穏やかで完璧に流暢な知性の声。機械音ではなく、恐ろしいほど静かで丁寧な語り口。',
};

const URGENT_RE = /(18分|自動報復|ミサイル|今すぐ|止まれ|やめろ|逃げ|緊急|警報|アウトよ|間に合わ|撃つ|戦争|先制|灰になる|解任|白紙|悲鳴|秒で|飲み込まれるぞ|カルダシェフ)/;
const SORROW_RE = /(ごめん|許して|犠牲|祈り|さよなら|亡くな|返してない|別の日|失っ|ひとり|悔い|ごめんなさい|帰る|待ってるから|遺した|涙)/;
const WARM_RE = /(覚えてる|15\.4%|突破|ありがとう|笑顔|星、見える|次は私の番|恋も|嬉しい|よかった|おかえり|助け|仲間|親友|光が|希望|生きて)/;
const TENSE_RE = /(……|地下室|極秘|狙って|監視|暗号|鍵|レバー|銅線|読めません|震え|黙っ|秘密|遮断|裏切|気づかれ|漏洩)/;
const CRISIS_SCENES = new Set(['strait-map', 'silent-room', 'cutoff-key', 'grid-room', 'committee', 'boardroom', 'warning']);

function classifyLine(item) {
  const sp = item.speaker;
  const text = String(item.text || '');
  const chNo = Number(String(item.ch || '').replace(/\D+/g, '')) || 0;
  const isCrisisScene = CRISIS_SCENES.has(item.sceneKey) || chNo === 12 || chNo === 14;

  if (sp === 'ヴェスパー' || sp === '玄鳥') {
    return 'uncanny_ai';
  }
  if (sp === 'ナレーター') {
    if (isCrisisScene || item.emo === 'tense' || item.emo === 'shock' || URGENT_RE.test(text)) {
      return 'crisis_doc';
    }
    return 'documentary';
  }

  if (item.emo === 'shock') return 'urgent';
  if (item.emo === 'tense') {
    if (SORROW_RE.test(text)) return 'sorrow';
    return 'tense';
  }

  // 強い感情表現の優先判定
  const hasBang = text.includes('！') || text.includes('!');
  if (hasBang && (URGENT_RE.test(text) || chNo === 12 || chNo === 14 || chNo === 9)) {
    return 'urgent';
  }
  if (hasBang && (WARM_RE.test(text) || /信じられない|下がった|抜けた|できた/.test(text))) {
    return 'warm';
  }
  if (URGENT_RE.test(text) && (hasBang || isCrisisScene || sp === 'ンコシ' || sp === '大統領')) {
    return 'urgent';
  }
  if (SORROW_RE.test(text)) return 'sorrow';
  if (WARM_RE.test(text) && !isCrisisScene) return 'warm';
  if (isCrisisScene || TENSE_RE.test(text)) return 'tense';
  return 'calm';
}

const plan = rawLines.map(item => {
  const register = classifyLine(item);
  const ttsText = toTtsText(item.text);
  const targetRmsDb = TARGET_RMS_DB[register] ?? -17.0;
  const actingInstruct = REGISTER_INSTRUCT[register];
  return {
    ...item,
    ttsText,
    register,
    targetRmsDb,
    actingInstruct,
  };
});

fs.writeFileSync(OUT_PATH, JSON.stringify(plan, null, 2), 'utf8');

const byReg = {};
for (const x of plan) byReg[x.register] = (byReg[x.register] || 0) + 1;
console.log(`Wrote ${OUT_PATH}: ${plan.length} lines`);
console.log('Register breakdown:', byReg);
console.log('Sample transforms:');
for (const id of ['v_b4ca9e38b289026c', 'v_d9c5aa1f5cd8ad53', 'v_973c88824e1aeb9e', 'v_93f754f6bb87a182', 'v_e2569b6b4841bc9f', 'v_5aafb8395cfdb595', 'v_5443e7accde1aab8', 'v_6400000000000000']) {
  const hit = plan.find(x => x.id === id);
  if (hit) console.log(`  [${hit.register} / ${hit.targetRmsDb}dB] ${hit.speaker}: ${hit.ttsText}`);
}
