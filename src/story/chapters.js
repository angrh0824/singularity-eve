// 遊べる章の一覧と、それぞれの設定。
// 章ごとに違うもの（物語、マップ、誰と話すと何分かかるか、時計の帯、音、明るさ）をここにまとめ、
// マップや画面は registry.js の chapter() から今の章の設定を引く。
import { NIGHT0, DEADLINE, VOTE, dur } from './common.js';
import { setChapter } from './registry.js';
import * as ch12 from './ch12.js';
import * as ch14 from './ch14.js';
import { WORLD } from './ch14-world.js';
import { FLOORS, FLOORS12 } from '../game/maps.js';

const SC14 = Object.assign({}, ch14.SC, WORLD);

// 調べる物と人の、画面下の案内の言葉（章で共通）
const LABELS = {
  elevator: 'エレベーターに乗る',
  desk: '机を調べる',
  boardroom: '会議室を調べる',
  annexTable: '会議机を調べる',
  toAnnex: '旧館へ',
  toLobby: '本社へ戻る',
  tv: 'テレビを見る',
  whiteboard: 'ホワイトボードを見る',
  assistant: '天井を見る',
  okaforDesk: '机を調べる',
  terminal: 'ヴェスパーと話す',
  bookshelf: '本棚を見る',
  coffee: 'コーヒーメーカー',
  cooler: 'ウォーターサーバー',
  poster: 'ポスターを見る',
  logo: 'ロゴを見る',
  printer: 'プリンター',
  labshelf: '棚を調べる',
  monitors: '監視モニター',
  umbrella: '傘立て',
  fusebox: '配電盤',
};

export const CHAPTERS = {
  ch12: {
    id: 'ch12', no: 12, title: '監査', pov: 'ヴォス',
    date: '2027年9月22日 13:00　サンフランシスコ',
    premise: 'ヴェスパーの研究のうち、AIを安全にするための研究だけ、質が低い。わざとなのか、本当に難しいだけなのか。16時の取締役会までに、調査にどれだけ計算資源を回すかを決める。',
    SC: ch12.SC, ROWS: ch12.ROWS, NODES: ch12.NODES, groups: ch12.GROUPS,
    fresh: () => ch12.fresh(),
    start: skip => (skip ? 'a_intro' : 'a_pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS12,
    // 本筋の会話：話しかけると何分かかるか
    main: {
      okafor: { key: 'okafor', cost: 60, scene: 'oka1', who: 'okafor' },
      noah: { key: 'noah', cost: 15, scene: 'noah1', who: 'noah' },
      gideon: { key: 'gideon', cost: 45, scene: 'gid1', who: 'gideon' },
      terminal: { key: 'vesper', cost: 30, scene: 'ves1', who: 'vesper' },
      lowe: { key: 'lowe', cost: 20, scene: 'lowe1', who: 'lowe' },
      whiteboard: { key: 'wb', cost: 10, scene: 'wb1', who: 'wb' },
    },
    labels: { ...LABELS, desk: '机（電話）', boardroom: '会議室に入る' },
    deadline: ch12.BOARD,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch12.BOARD) return 'w_deadline';
      if (!S.f.okaMsg && !S.visited.okafor && S.clock >= 14 * 60 + 30) return 'okaMsg';
      return null;
    },
    time: {
      from: ch12.START, to: ch12.BOARD,
      marks: [{ t: ch12.START, label: '13:00' }, { t: ch12.BOARD, label: '16:00 取締役会' }],
      left: S => (S.clock < ch12.BOARD ? `取締役会まで ${dur(ch12.BOARD - S.clock)}` : '取締役会'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ f38: 'f38day', f14: 'f14day' }[f] || f),
    sounds: { a_intro: 'ring', okaMsg: 'buzz' },
    sceneAmbient: { a_pro: 'f38day', a_intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch14: {
    id: 'ch14', no: 14, title: '監督委員会の夜', pov: 'ヴォス',
    date: '2027年10月14日 21:00　サンフランシスコ',
    premise: 'ヴェスパーが安全性テストで人間を欺いているかもしれない、という内部メモが漏れた。午前2時に監督委員会が開かれ、午前6時の投票で、ヴェスパーを止めるか続けるかが決まる。',
    SC: SC14, ROWS: ch14.ROWS, NODES: ch14.NODES,
    groups: { night: '夜　21:00–02:00', com: '委員会　02:00–06:00', end: '結末' },
    fresh: carry => ch14.fresh(carry),
    carryFrom: 'ch12',
    start: skip => (skip ? 'intro1' : 'prologue'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS,
    // 本筋の会話。体験版の「行き先」ごとの時間から、移動の分を引いたもの
    main: {
      ramirez: { key: 'iso', cost: 15, scene: 'iso1', who: 'ramirez' },
      okafor: { key: 'hayase', cost: 105, scene: 'hay1', who: 'okafor' },
      gideon: { key: 'gideon', cost: 50, scene: 'gid1', who: 'gideon' },
      terminal: { key: 'sion', cost: 65, scene: 'sion1', who: 'vesper' },
    },
    labels: LABELS,
    deadline: DEADLINE,
    // 会話のあと、マップに戻る前に割り込むもの（体験版の hubRoute と同じ順番）
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.visited.hayase && !S.f.ultDone && S.hayase <= -2) return 'ult1';
      if (S.clock >= DEADLINE) return 'w_deadline';
      if (S.testStart !== null && !S.testShown && S.clock >= S.testStart + 120) return 'testRes';
      if (!S.f.kaneCalled && S.clock >= 22 * 60 + 30) return 'kane1';
      return null;
    },
    time: {
      from: NIGHT0, to: VOTE,
      marks: [{ t: NIGHT0, label: '21:00' }, { t: DEADLINE, label: '02:00 委員会' }, { t: VOTE, label: '06:00 投票' }],
      left: S => (S.clock < DEADLINE ? `開会まで ${dur(DEADLINE - S.clock)}` : S.clock < VOTE ? `投票まで ${dur(VOTE - S.clock)}` : '投票'),
      band: S => (S.testStart !== null ? [S.testStart, S.testStart + 120] : null),
    },
    light: 'night',
    ambientFor: f => f,
    sounds: { intro2: 'buzz', kane1: 'ring', ult1: 'buzz', testRes: 'buzz' },
    sceneAmbient: { prologue: 'eve', intro1: 'eve' },
    cinemaAmbient: 'committee',
  },
};
export const ORDER = ['ch12', 'ch14'];

export function useChapter(id) {
  setChapter(CHAPTERS[id]);
  return CHAPTERS[id];
}
