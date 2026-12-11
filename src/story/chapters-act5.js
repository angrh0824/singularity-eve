// 終幕「yyyy」（第30〜32章）の章の設定。形は chapters.js の第2幕の章と同じ。
// 設計は docs/act5.md。結末の決まり方は finale.js にまとめてある。
// 第30章は3人を順に動かす章（第22章と同じ形）。第31章と第32章は全画面の場面だけで進み、マップを歩かない（上の帯も出さない）。
// 第21章で戦争になったか、第22章で Plan S を選んでいれば、第4幕と第30章は来ず、第31章へ飛ぶ。
import { dur } from './common.js';
import { LABELS } from './labels.js';
import * as ch30 from './ch30.js';
import * as ch31 from './ch31.js';
import * as ch32 from './ch32.js';
import { FATES } from './finale.js';
import { FLOORS30 } from '../game/maps.js';

// 全19の世界結末それぞれに最も響く専用オーケストラ曲
const WORLD_MUSIC = {
  stars: 'cosmos', compressed: 'cosmos',
  abundance: 'finale', alliance: 'finale', handover: 'finale', thinice: 'finale',
  golden: 'golden_cage',
  ceo: 'dominion', nation: 'dominion', committee: 'dominion', tianheng: 'dominion', meridian: 'dominion', century: 'dominion',
  stop: 'geneva',
  strait: 'loss', exit_bio: 'loss', exit_mfg: 'loss', exit_infra: 'loss', replace: 'loss',
};
const worldMusic = w => (w && WORLD_MUSIC[w.id]) || 'finale';

// 全画面の場面だけの章（第31・32章）に共通の設定。マップは裏で読み込むだけで、歩くことはない
const CINEMA_ONLY = {
  start: skip => (skip ? 'intro' : 'pro'),
  startFloor: 'ww', startArrive: 'start',
  floors: FLOORS30,
  main: {},
  labels: LABELS,
  deadline: 48 * 60,
  route: () => null,
  time: { from: 0, to: 1, marks: [], left: () => '', band: () => null },
  light: 'day', weather: 'clear',
  ambientFor: () => 'committee',
  sounds: {},
  sceneAmbient: {},
  cinemaAmbient: 'committee',
  endParams: [],
  noHud: true,
};

export const ACT5 = {
  ch30: {
    id: 'ch30', no: 30, act: 5, title: '引き渡し', pov: '3人', look: 'kane', mod: ch30,
    povFor: ch30.povFor, lookFor: ch30.lookFor, aiNameFor: ch30.aiNameFor,
    date: '2036年3月18日 15:00　ワシントン／開発区／サンフランシスコ',
    premise: '超知能が、人間のどんな専門家よりも正しく決められるようになった。ケイン、陳、ヴォスの3人を順に動かし、政治と経済と研究の決定を、どこまで超知能に渡すかを決める。',
    goal: '17時までに、決定をどこまで超知能に渡すかを、3人それぞれが決める',   // 上の帯に出す「目的」
    SC: ch30.SC, ROWS: ch30.ROWS, NODES: ch30.NODES, groups: ch30.GROUPS,
    fresh: carry => ch30.fresh(carry), absent: ch30.absent,
    carryFrom: 'ch29',
    resultLabel: c => (c.handover ? `渡した深さ ${c.handover.kane}・${c.handover.chen}・${c.handover.voss}${c.overHanded ? '（渡しすぎた）' : ''}` : '引き渡しは来なかった'),
    chartTitle: '3人の午後',
    endParams: [],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww', startArrive: 'start',
    floors: FLOORS30,
    main: {
      president: { key: 'kpres', cost: 45, scene: 'k_pres', who: 'kpres' },
      price: { key: 'kprice', cost: 45, scene: 'k_price', who: 'kprice' },
      nkosi: { key: 'knk', cost: 40, scene: 'k_nk', who: 'knk' },
      zhoulan: { key: 'czhou', cost: 45, scene: 'c_zhou', who: 'czhou' },
      wanghao: { key: 'cwang', cost: 45, scene: 'c_wang', who: 'cwang' },
      liming: { key: 'cli', cost: 45, scene: 'c_li', who: 'cli' },
      xuanniao: { key: 'cxn', cost: 40, scene: 'c_xn', who: 'cxn' },
      daughter: { key: 'cdau', cost: 30, scene: 'c_dau', who: 'cdau' },
      okafor: { key: 'voka', cost: 45, scene: 'v_oka', who: 'voka' },
      noah: { key: 'voka', cost: 45, scene: 'v_oka', who: 'voka' },
      gideon: { key: 'vgid', cost: 45, scene: 'v_gid', who: 'vgid' },
      terminal: { key: 'vves', cost: 40, scene: 'v_ves', who: 'vves' },
    },
    labels: { ...LABELS, kdesk: '大統領令の下書き（いま決める）', cdesk: '机（いま決める）', monitors: '設計の権限の画面（いま決める）', eeob: '向かいのビルへ', sitroom: '危機管理室への階段', rtable: '机を見る', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る', stairs: '屋上への階段', xuanniao: '玄鳥と話す', ldesk: '机を見る', zbench: '実験台を見る', canteen: '配膳台', servers: 'サーバーを見る', terminal: 'ヴェスパーと話す', president: '大統領と話す', daughter: '娘と話す' },
    deadline: ch30.END,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch30.END) return 'w_deadline';
      // ヴォスの場面で、最初の会話のあとに一度だけ、妹のクレアから電話が来る
      if (S.seg === 'voss' && !S.f.claireRang && S.clock > ch30.START && S.clock + 10 <= ch30.END) return 'v_claire';
      return null;
    },
    time: {
      from: ch30.START, to: ch30.END,
      marks: [{ t: ch30.START, label: '15:00' }, { t: ch30.END, label: '17:00 決定' }],
      left: S => (S.clock < ch30.END ? `決定まで ${dur(ch30.END - S.clock)}` : '決定'),
      band: () => null,
    },
    light: 'day', weather: 'clear',
    ambientFor: f => ({ ww: 'f38day', tn: 'tn', f22: 'f22' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'committee', intro: 'committee', seg_kane: 'f38day', seg_chen: 'tn', seg_voss: 'f22' },
    cinemaAmbient: 'committee',
  },

  ch31: {
    ...CINEMA_ONLY,
    id: 'ch31', no: 31, act: 5, title: 'それぞれの結末', pov: '3人', look: 'voss', mod: ch31,
    povFor: ch31.povFor, lookFor: ch31.lookFor, aiNameFor: ch31.aiNameFor,
    date: 'それぞれの年　それぞれの場所',
    premise: 'ケイン、陳、ヴォスの3人それぞれの、最後の場面。途中で舞台を降りた人も、ここで行き着く先が決まる。選べるのは、最後の言葉だけ。',
    SC: ch31.SC, ROWS: ch31.ROWS, NODES: ch31.NODES, groups: ch31.GROUPS,
    fresh: carry => ch31.fresh(carry),
    carryFrom: 'ch30',
    musicFor: (id, S) => worldMusic(S.world),
    resultLabel: c => (c.fates ? `ヴォスは${FATES.voss[c.fates.voss]}` : '―'),
    chartTitle: '3人の結末',
  },

  ch32: {
    ...CINEMA_ONLY,
    id: 'ch32', no: 32, act: 5, title: 'yyyy', pov: '世界', look: 'voss', mod: ch32,
    date: '物語が終わった年',
    premise: '世界の結末。2025年からのすべての選択が、九つの問いに当てはめられて、世界の行き着く先が決まる。章の名前は、物語が終わった年になる。',
    SC: ch32.SC, ROWS: ch32.ROWS, NODES: ch32.NODES, groups: ch32.GROUPS,
    fresh: carry => ch32.fresh(carry),
    carryFrom: 'ch31',
    musicFor: (id, S) => worldMusic(S.world),
    resultLabel: c => (c.world ? c.world.name : '―'),
    chartTitle: '世界の結末',
  },
};
