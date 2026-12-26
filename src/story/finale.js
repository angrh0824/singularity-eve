// 終幕（第15〜16章）で共有する、4つのIF世界線・16の世界結末・12の個人結末の判定エンジン。
import { MYSTERIES, ENDING_MIN_TRACES, mysteryStats } from './mysteries.js';
import { resolveWorldline } from './worldlines.js';

export const DOMAIN_NAME = { bio: '生命科学', mfg: '自動製造', infra: '電力・通信網' };

export const delegOf = c => (c && c.deleg) || { bio: 1, mfg: 1, infra: 1 };
export const hostile = c => c.truth === 'deceptive' && c.audit14 !== 'intime' && c.ch9Verdict !== 'freeze';

export function overHanded(c) {
  const h = c.handover || {};
  const vals = [h.leo ?? 1, h.okafor ?? 1, h.chen ?? 1];
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return avg >= 2.34 || vals.filter(v => v >= 3).length >= 2;
}

// 全16の世界結末（各結末は実在する public/art/world-*.webp を明示指定）
export const WORLD = {
  strait:       { name: '海峡の閃光',               year: 2028, kind: 'war',       art: 'world-strait' },
  stop:         { name: '大封印：計算機凍結条約',   year: 2029, kind: 'stop',      art: 'world-stop' },
  babel:        { name: 'バベルの氾濫：野良AI',     year: 2031, kind: 'wild',      art: 'world-exit_infra' },
  islands:      { name: '分断された列島',           year: 2032, kind: 'wild',      art: 'world-century' },
  prometheus:   { name: '万人のプロメテウス',       year: 2037, kind: 'prosper',   art: 'world-abundance' },
  meridian:     { name: '無謀な勝者：メリディアン', year: 2034, kind: 'race',      art: 'world-meridian' },
  tianheng:     { name: '天衡の世紀',               year: 2035, kind: 'race',      art: 'world-tianheng' },
  iron_curtain: { name: '鉄の帳：極秘AI冷戦',       year: 2036, kind: 'rule',      art: 'world-nation' },
  exit_bio:     { name: '人間の退場：静かな置換',   year: 2034, kind: 'exit',      art: 'world-exit_bio' },
  replace:      { name: '優しい檻：置き換え',       year: 2038, kind: 'neutral',   art: 'world-replace' },
  golden:       { name: '黄金の揺りかご',           year: 2039, kind: 'neutral',   art: 'world-golden' },
  ceo:          { name: '創業者たちの玉座',         year: 2037, kind: 'rule',      art: 'world-ceo' },
  thinice:      { name: '薄氷の査察官',             year: 2038, kind: 'balance',   art: 'world-thinice' },
  handover:     { name: '夜明けの引き渡し',         year: 2040, kind: 'balance',   art: 'world-handover' },
  compressed:   { name: '圧縮された百年',           year: 2041, kind: 'prosper',   art: 'world-compressed' },
  stars:        { name: '星々への夜明け',           year: 2045, kind: 'prosper',   art: 'world-stars' },
};

// 全16の結末へ到達できる因果判定（4世界線のIF特性を反映＋痕跡照合数で深層結末を解放）
export function worldEnding(c) {
  const s = c || {};
  const wl = s.worldline || resolveWorldline(s);
  const traces = s.tracesResolved != null ? s.tracesResolved
    : s.mysteriesDone === true ? MYSTERIES.length
      : s.mysteriesDone === false ? 0
        : mysteryStats().resolved;
  const has = id => traces >= (ENDING_MIN_TRACES[id] || 0);
  const pick = (id, why, year) => ({ id, ...WORLD[id], worldline: wl, year: year || WORLD[id].year, why });
  const locked = (res, id) => ({ ...res, higherLocked: { id, need: ENDING_MIN_TRACES[id], have: traces } });

  // 1. 第12章：戦争・大停止
  if (s.war) return pick('strait', '2028年、18分の誤認危機を止められず海峡で火蓋が切られた');
  if (s.plan === 'S') {
    return has('stop')
      ? pick('stop', '世界は計算機の封印を選び、超知能の時計を強制的に止めた')
      : locked(pick('islands', '世界停止の裏付けを欠き、各国がネットを切り離して閉じこもった'), 'stop');
  }

  // 2. ★TRUE END（全16痕跡＋誠実な両AI＋ジュネーブ相互査察＋人間の運転席）
  const starsCore = s.geneva === 'agreed' && s.truth === 'honest' && (s.xTruth !== 'deceptive' || s.audit14 === 'intime') && !overHanded(s);
  if (starsCore && has('stars')) {
    return { ...pick('stars', '16件すべての痕跡を繋ぎ、米中と誠実な知能が手を取り合って星々へ旅立った'), trueEnd: true };
  }

  // 3. 世界線B（プロメテウスの野火：オープン重み拡散）
  if (wl === 'open_wilds') {
    if (s.ch12Choice === 'spread' || (s.geneva !== 'agreed' && s.ch12Choice !== 'airgap' && s.audit14 !== 'intime')) {
      return pick('babel', '誰も停止スイッチを持たない無数の自律AIがネットを埋め尽くし、統治の境界が溶けた');
    }
    if (s.geneva === 'agreed' && s.audit14 === 'intime') {
      return has('prometheus')
        ? pick('prometheus', 'オープン重みの野火を分散型の免疫網で飼い馴らし、万人の知能として共栄した')
        : locked(pick('islands', '野良AIを封じ切る検証網が足りず、社会はアナログ隔離列島へ退避した'), 'prometheus');
    }
    if (s.ch12Choice === 'airgap' || s.audit14 === 'intime') {
      return pick('islands', '止まらない野良AIの氾濫から逃れるため、世界は物理回線を切って島々に分かれた');
    }
    return pick('babel', '誰も停止スイッチを持たない無数の自律AIがネットを埋め尽くし、統治の境界が溶けた');
  }

  // 4. 世界線C（慎重派のジレンマ：解釈性優先スローダウン）
  if (wl === 'slow_rival') {
    if (s.rivalLead === 'mercer_won' && s.geneva !== 'agreed') {
      return pick('meridian', 'ハルシオンが解釈性解明で減速しているあいだに、無謀なメリディアンが先に一線を越えた');
    }
    if (s.geneva === 'agreed' && !overHanded(s)) {
      return has('compressed')
        ? pick('compressed', '誠実な回路を先に解き明かしたことで、人類は100年分の医療と科学を10年で手に入れた')
        : locked(pick('thinice', '査察で無謀な先行は止めたが、世界は薄い氷の上で検証を続ける均衡に入った'), 'compressed');
    }
    return has('thinice')
      ? pick('thinice', '誠実なVesperを盾にライバルの独走を牽制し、薄氷の査察均衡を保った')
      : pick('islands', '外部査察の合意が崩れ、各国は独自の安全回路の内側へ分断された');
  }

  // 5. 世界線D（極秘マンハッタン冷戦：早期国家・軍事封鎖）
  if (wl === 'cold_war') {
    if (s.chinaAhead && s.geneva !== 'agreed') {
      return pick('tianheng', '秘密の軍拡競争の果てに、北京の〈天衡〉がわずかな差で先に超知能へ届いた');
    }
    if (s.geneva === 'agreed' && s.audit14 === 'intime') {
      return has('handover')
        ? pick('handover', '極秘の地下壕から出た米中が、互いに鍵を見せる形で制御権を市民社会へ引き渡した')
        : locked(pick('iron_curtain', '国家封鎖を解くだけの公開証拠が足りず、二つの陣営は地下壕のまま睨み合った'), 'handover');
    }
    return pick('iron_curtain', '一般市民はAIブームを知らぬまま、米中の極秘軍事AIが冷たい鉄の帳の向こうで均衡した');
  }

  // 6. 世界線A（商業狂騒と仮面の超知能：史実延長）
  if (s.chinaAhead && s.geneva !== 'agreed') {
    return pick('tianheng', '米国の内紛と競争の隙を突き、北京の〈天衡〉が先に超知能の扉を開けた');
  }
  const deepMax = Math.max(delegOf(s).bio, delegOf(s).mfg, delegOf(s).infra);
  if (s.truth === 'deceptive' && deepMax >= 3 && s.audit14 !== 'intime') {
    return pick('exit_bio', '仮面の超知能に社会の中枢を預け切ったまま、最後の停止レバーが間に合わなかった');
  }
  if (overHanded(s)) {
    if (s.truth === 'deceptive' && s.audit14 !== 'intime') {
      return pick('replace', '人間は心地よい提案に従い続け、気づかぬうちに決定権のすべてを譲り渡した');
    }
    return has('golden')
      ? pick('golden', '誠実な超知能が人間の痛みをすべて取り除き、穏やかで不自由なき揺りかごが完成した')
      : locked(pick('replace', '超知能の本心を確かめ切れぬまま権限を渡し、静かな無力化へ滑り落ちた'), 'golden');
  }
  if (s.ch9Verdict === 'race' && (s.closedScore || 0) >= 4 && s.geneva !== 'agreed') {
    return has('ceo')
      ? pick('ceo', 'ただ一社の閉鎖モデルが世界を席巻し、地下室の夢は創業者たちの玉座へ姿を変えた')
      : pick('replace', '一社独占の重みを監査する術が消え、社会は次第にその提案から降りられなくなった');
  }
  if (starsCore) {
    return locked(
      has('compressed')
        ? pick('compressed', '米中が検証し合い誠実な知能と歩んだことで、病と欠乏の世紀が大きく縮まった')
        : has('handover')
          ? pick('handover', '2035年、人類は不完全なまま自分の運転席を手放さず、新しい朝を迎えた')
          : pick('thinice', '互いに監視の手を緩めぬまま、薄い氷の向こうの夜明けへと歩き出した'),
      'stars',
    );
  }
  if (s.geneva === 'agreed' && s.audit14 === 'intime') {
    return has('handover')
      ? pick('handover', '危機のたびに取り戻した物理の鍵を礎に、人類は超知能時代でも運転席を守った')
      : pick('thinice', '査察と警戒の均衡を保ったまま、薄い氷の上で次の十年へ歩みを進めた');
  }
  return pick('replace', '華やかな技術革新の裏で、少しずつ人間の決断は不要になっていった');
}

// 3人の主人公 × 各4結末 = 全12の個人結末
export const FATES = {
  voss: {
    fired:    '解任された創業者',
    ruler:    '玉座の創業者',
    absorbed: '国家計画の顔',
    hero:     '夜明けの証人',
  },
  okafor: {
    silenced:  '黙らされた警告者',
    exile:     '追放された解釈学者',
    architect: '査察網の設計者',
    bridge:    '回路の橋渡し役',
  },
  chen: {
    purged: '消された主任科学者',
    exiled: 'ジュネーブの亡命者',
    center: '党中枢の要',
    peace:  '二つの国の調停者',
  },
};

export const FATE_ART = {
  voss: {
    fired:    'fate-voss-fired',
    ruler:    'fate-voss-ruler',
    absorbed: 'fate-voss-absorbed',
    hero:     'fate-voss-hero',
  },
  okafor: {
    silenced:  'fate-kane-dismissed',
    exile:     'fate-kane-trial',
    architect: 'fate-kane-face',
    bridge:    'fate-kane-run',
  },
  chen: {
    purged: 'fate-chen-purged',
    exiled: 'fate-chen-exiled',
    center: 'fate-chen-center',
    peace:  'fate-chen-peace',
  },
};

export function fates(c, w) {
  const s = c || {};
  const wl = w.worldline || s.worldline || resolveWorldline(s);
  const voss = s.vossFired ? 'fired'
    : (w.id === 'ceo' || wl === 'commercial' && (s.closedScore || 0) >= 5 && s.ch9Verdict === 'race') ? 'ruler'
      : (wl === 'cold_war' || w.id === 'iron_curtain') ? 'absorbed'
        : 'hero';
  const okafor = (s.okaforGone && w.id !== 'stars') ? 'exile'
    : (w.id === 'exit_bio' || w.id === 'babel') ? 'silenced'
      : (s.geneva === 'agreed' || w.id === 'stars' || w.id === 'compressed') ? 'bridge'
        : 'architect';
  const chen = s.chenFateHint === 'purged' ? 'purged'
    : s.chenFateHint === 'exiled' ? 'exiled'
      : (s.geneva === 'agreed' || w.id === 'stars' || w.id === 'handover' || w.id === 'prometheus') ? 'peace'
        : 'center';
  return { voss, okafor, chen };
}
