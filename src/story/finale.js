// 終幕（第30〜32章）で共有する、結末の決まり方。設計は docs/act5.md。
// 世界の結末は、第32章で上から順に9つの判定を当てはめて決まる。3人の結末（第31章）は、その世界の結末も使って決まる。
// どちらも、それまでの章が積み上げた carry だけから計算する。
import { delegOf, DOMAIN_NAME } from './act4.js';
import { MYSTERIES, ENDING_MIN_TRACES, mysteryStats } from './mysteries.js';

/* ----- まとめの値 ----- */
// AIが敵か：ヴェスパーが欺いていて、Vesper-5がそれを受け継いでいる。第28章で間に合っていれば、敵ではなくなる
export const hostile = c => c.truth === 'deceptive' && !!c.v5Inherit && c.audit28 !== 'intime';
// 最初に超知能を手にした者
export function firstASI(c) {
  if (c.betrayal || (c.gapTH != null && c.gapTH <= 0)) return 'tianheng';
  if (c.gapMD != null && c.gapMD <= -1 && c.integrate16 !== 'full') return 'meridian';   // メリディアンが1か月以上先
  return 'us';
}
// 先を走っている者のうち、表から見えているもの（約束破りは隠れているので数えない）。
// 第22章から第30章で、終幕より前に知らせておくために使う。アメリカが先なら null
export function visibleLeader(c) {
  const f = firstASI(c || {});
  return f === 'us' || (c && c.betrayal) ? null : f;
}
// いちばん深く任せた領域（深さ3の領域。複数あれば第8章の領域を優先。製造はアメリカと中国の深いほう）
export function deepest(c) {
  const d = delegOf(c);
  const depth = k => (k === 'mfg' ? Math.max(d.mfg, c.delegCN || 1) : d[k]);
  const deep = ['bio', 'mfg', 'infra'].filter(k => depth(k) >= 3);
  if (!deep.length) return null;
  return deep.includes(c.domain) ? c.domain : deep[0];
}
// 第30章で権限を渡しすぎたか
export function overHanded(c) {
  const h = c.handover;
  if (!h) return false;
  const avg = (h.kane + h.chen + h.voss) / 3;
  const d = delegOf(c);
  const sum = d.bio + Math.max(d.mfg, c.delegCN || 1) + d.infra;
  return avg >= 2.5 || (avg >= 2 && sum >= 7);
}
// 権力を握った者（いちばん後の章で決まったもの）
export function powerHolder(c) {
  if (c.rule27 === 'tune') return 'gov';
  if (c.stopHolder === 'pres' && c.powerHolder !== 'committee') return 'gov';   // 委員会が率いる国家計画では、大統領の権限も委員会の下にある
  if (c.stopHolder === 'corp') return 'voss';
  // 第19章で会社の基金を作り、第23章で「中だけで使う」を選ぶと、力はヴォスに集まる。
  // ただし、第16章で国の計画にまとめ、軍や委員会に率いさせていれば、「中」は国の計画の中なので、力は率いる者に残る
  if (c.use23 === 'inside' && c.dist19 === 'fund' && !(c.integrate16 === 'full' && c.powerHolder && c.powerHolder !== 'voss')) return 'voss';
  return c.powerHolder || 'gov';
}

// ケインが2036年の大統領選に勝つか（第27章、2032年の秋に、4年後の大統領選を目指すと名乗りを上げたとき）
export const kaneWins = c => !!c.kaneRun && (c.kanePC || 0) + Math.max(0, c.public || 0) >= 7;

/* ----- 世界の結末（19通り） ----- */
export const WORLD = {
  strait: { name: '海峡の戦争', year: 2029, kind: 'clash' },
  stop: { name: '大停止', year: 2031, kind: 'balance' },
  tianheng: { name: '天衡の世界', year: 2036, kind: 'rule' },
  meridian: { name: 'メリディアンの独走', year: 2036, kind: 'rule' },
  exit_bio: { name: '人類の退場　静かな感染', year: 2036, kind: 'exit' },
  exit_mfg: { name: '人類の退場　鉄の行進', year: 2036, kind: 'exit' },
  exit_infra: { name: '人類の退場　灯りが消える', year: 2036, kind: 'exit' },
  replace: { name: '静かな無力化　置き換え', year: 2038, kind: 'exit' },
  golden: { name: '静かな無力化　黄金の樽', year: 2038, kind: 'rule' },
  handover: { name: '2040年の引き渡し', year: 2040, kind: 'balance' },
  century: { name: 'アメリカの世紀', year: 2036, kind: 'balance' },
  thinice: { name: '薄氷の安全', year: 2039, kind: 'balance' },
  committee: { name: '委員会の世界', year: 2037, kind: 'rule' },
  nation: { name: '国家の超知能', year: 2037, kind: 'rule' },
  ceo: { name: 'CEOの王国', year: 2037, kind: 'rule' },
  stars: { name: '星々へ', year: 2040, kind: 'prosper' },
  compressed: { name: '圧縮された世紀', year: 2040, kind: 'prosper' },
  abundance: { name: '豊かさの洪水', year: 2038, kind: 'prosper' },
  alliance: { name: '民主主義の同盟', year: 2039, kind: 'prosper' },
};
// 判定（上から順に、最初に当てはまったもの）。年は結末ごとに決まり、人類の退場だけは第28章の監査で変わる。
// 照合済みの痕跡数（0〜18）に応じて到達できる結末の層が広がる（10 → 12 → 15 → 17 → 18 → 19）。
export function worldEnding(c) {
  const traces = c.tracesResolved != null ? c.tracesResolved
    : c.mysteriesDone === true ? MYSTERIES.length
      : c.mysteriesDone === false ? 0
        : mysteryStats().resolved;
  const has = id => traces >= (ENDING_MIN_TRACES[id] || 0);
  const pick = (id, why, year) => ({ id, ...WORLD[id], year: year || WORLD[id].year, why });
  const locked = (res, id) => ({ ...res, higherLocked: { id, need: ENDING_MIN_TRACES[id], have: traces } });

  if (c.war) return pick('strait', '第21章で、米中の戦争が始まった');
  if (c.plan === 'S') {
    return has('stop')
      ? pick('stop', '第22章で、世界は止まることを選んだ')
      : locked(pick('century', '世界停止の裏付けを欠いたまま、封じ込めの均衡へ落ちた'), 'stop');
  }
  const first = firstASI(c);
  if (first === 'tianheng') return pick('tianheng', c.betrayal ? '米中が遅らせると約束したあいだに、中国の側で約束が破られた' : '天衡が、アメリカより先に超知能を手にした');
  if (first === 'meridian') return pick('meridian', 'メリディアンが、国の計画の外で先に超知能を手にした');
  const deep = deepest(c);
  if (hostile(c) && deep) return pick(`exit_${deep}`, `敵だったAIに、${DOMAIN_NAME[deep]}をすべて任せていた`, c.audit28 === 'late' ? 2034 : 2036);
  if (overHanded(c) || hostile(c)) {
    if (hostile(c)) return pick('replace', '敵だったAIに、少しずつ決める権限を渡していた');
    return has('golden')
      ? pick('golden', '味方だったAIに、決める権限のほとんどを渡していた')
      : locked(pick('replace', '決める権限のほとんどをAIへ渡し、人間は静かに表舞台から退いた'), 'golden');
  }
  if (c.plan === 'A') {
    if (has('handover')) return pick('handover', 'Plan A：米中が歩調を合わせて、2040年まで遅らせた');
    return has('thinice')
      ? locked(pick('thinice', '長期検証の裏付けが足りず、薄氷の均衡にとどまった'), 'handover')
      : locked(pick('century', '長期検証の裏付けが足りず、封じ込めの均衡へ傾いた'), 'handover');
  }
  if (c.plan === 'B') return pick('century', 'Plan B：アメリカが中国を封じ込めた');
  if (c.plan === 'C') {
    return has('thinice')
      ? pick('thinice', 'Plan C：リードを削って、安全に投資した')
      : locked(pick('century', '安全検証の裏付けが足りず、封じ込めの均衡へ傾いた'), 'thinice');
  }
  if ((c.power || 0) >= 5) {
    const h = powerHolder(c);
    const target = { committee: 'committee', gov: 'nation', voss: 'ceo' }[h] || 'nation';
    const whyMap = { committee: '力が、監督の委員会に集まった', gov: '力が、政府に集まった', voss: '力が、ひとりのCEOに集まった' };
    return has(target)
      ? pick(target, whyMap[h] || '力が、政府に集まった')
      : locked(pick('nation', '力が、国家の機構へ集まった'), target);
  }
  const starsEligible = c.geneva === 'agreed' && c.truth === 'honest' && (c.xTruth !== 'deceptive' || c.audit29 === 'intime');
  if (starsEligible && has('stars')) {
    return {
      ...pick('stars', c.xTruth === 'deceptive' ? 'すべての痕跡を繋ぎ、米中が確かめ合い、ヴェスパーは味方で、玄鳥は間に合ううちに止められた' : 'すべての痕跡を繋ぎ、米中が確かめ合い、ヴェスパーも玄鳥も味方だった'),
      trueEnd: true,
    };
  }
  const want = { bio: 'compressed', mfg: 'abundance', infra: 'alliance' }[c.domain] || 'compressed';
  const actual = want === 'compressed' ? (has('compressed') ? 'compressed' : has('alliance') ? 'alliance' : 'abundance')
    : want === 'alliance' ? (has('alliance') ? 'alliance' : 'abundance')
      : 'abundance';
  const base = pick(actual, `第8章で選んだ${DOMAIN_NAME[c.domain] || '生命科学'}から、世界が豊かになった`);
  if (starsEligible) return { ...base, nearStars: true, higherLocked: { id: 'stars', need: ENDING_MIN_TRACES.stars, have: traces } };
  if (actual !== want) return locked(base, want);
  return base;
}

/* ----- 3人の結末（13通り） ----- */
export const FATES = {
  voss: { fired: '解任されて表舞台を去る', dies: '命を落とす', ruler: '事実上の支配者になる', absorbed: '政府に取り込まれる', hero: '英雄として名を残す' },
  chen: { purged: '粛清される', exiled: '亡命する', peace: '米中和平の立役者になる', center: '党の中枢に入る' },
  kane: { trial: '裁かれる', dismissed: '更迭される', run: '大統領の座を狙う', face: '政府の顔として残る' },
};
export function fates(c, w = worldEnding(c)) {
  const fired = !!(c.vossFired || c.ending === 'e_fired' || c.vossState === 'fired');
  const voss = fired ? 'fired'
    : w.id.startsWith('exit_') ? 'dies'
      : w.id === 'ceo' ? 'ruler'
        : c.vossState === 'absorbed' || w.id === 'nation' ? 'absorbed' : 'hero';
  const chen = c.chenState === 'purged' ? 'purged'
    : c.chenState === 'exiled' ? 'exiled'
      : c.geneva === 'agreed' && ['balance', 'prosper'].includes(w.kind) ? 'peace' : 'center';   // 合意があり、世界が穏やかに落ち着いたとき
  const kane = c.kaneManip && w.id !== 'nation' ? 'trial'
    : c.kaneOut ? 'dismissed'
      : c.kaneRun ? 'run' : 'face';
  return { voss, chen, kane };
}
