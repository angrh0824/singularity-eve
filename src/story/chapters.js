// 遊べる章の一覧と、それぞれの設定。
// 章ごとに違うもの（物語、マップ、誰と話すと何分かかるか、時計の帯、音、明るさ）をここにまとめ、
// マップや画面は registry.js の chapter() から今の章の設定を引く。
import { NIGHT0, DEADLINE, VOTE, dur } from './common.js';
import { setChapter } from './registry.js';
import * as ch09 from './ch09.js';
import * as ch10 from './ch10.js';
import * as ch11 from './ch11.js';
import * as ch12 from './ch12.js';
import * as ch13 from './ch13.js';
import * as ch14 from './ch14.js';
import * as ch15 from './ch15.js';
import { WORLD } from './ch14-world.js';
import { LABELS } from './labels.js';
import { ACT1 } from './chapters-act1.js';
import { ACT3 } from './chapters-act3.js';
import { ACT4 } from './chapters-act4.js';
import { ACT5 } from './chapters-act5.js';
import { installCodas } from './personal.js';
import { FLOORS, FLOORS9, FLOORS10, FLOORS11, FLOORS12, FLOORS13, FLOORS15 } from '../game/maps.js';

const SC14 = Object.assign({}, ch14.SC, WORLD);

export const CHAPTERS = {
  ch9: {
    id: 'ch9', no: 9, act: 2, title: '盗まれた頭脳', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch09,
    chartTitle: 'あなたの夜', endParams: [['chenLi', '李明の信頼', 'bi'], ['zhou', '周蘭の信頼', 'bi'], ['chenWatch', '李明に知られたこと', 'aw', true]],
    date: '2027年2月20日 20:30　中国・天衡の開発区',
    premise: '党の別の部署が、ハルシオンの古いAIの頭脳を手に入れた。陳はそれを事後に知らされる。今夜11時までに、その頭脳を自社のAI〈玄鳥〉にどう使うかを決めなければならない。',
    goal: '23時に李明へ報告する。手に入った頭脳を、玄鳥にどう使うかを決める',   // 上の帯に出す「目的」
    SC: ch09.SC, ROWS: ch09.ROWS, NODES: ch09.NODES, groups: ch09.GROUPS,
    fresh: carry => ch09.fresh(carry),
    carryFrom: 'ch8',
    resultLabel: c => ({ merge: 'すぐに混ぜた', audit: '先に検査した', refuse: '使わないと進言した' }[c.use]),
    start: skip => (skip ? 'd_intro' : 'd_pro'),
    startFloor: 'tn', startArrive: 'start',
    floors: FLOORS9,
    main: {
      zhoulan: { key: 'zhoulan', cost: 45, scene: 'zl1', who: 'zhoulan' },
      wanghao: { key: 'wanghao', cost: 30, scene: 'wh1', who: 'wanghao' },
      xuanniao: { key: 'xuanniao', cost: 30, scene: 'xn1', who: 'xuanniao' },
      aide: { key: 'aide', cost: 15, scene: 'aide1', who: 'aide' },
      diners: { key: 'canteen', cost: 15, scene: 'cf1', who: 'canteen' },
      bench: { key: 'home', cost: 15, scene: 'home1', who: 'home' },
    },
    labels: { ...LABELS, stairs: '屋上への階段', stairsDown: '階段を下りる', xuanniao: '玄鳥と話す', bench: '娘に電話する', cdesk: '机を見る', ldesk: '机を見る', shelf: '棚を見る', zbench: '実験台を見る', canteen: '配膳台', servers: '隔離された端末', liming: '計画を伝える', gongan: '話す' },
    deadline: ch09.REPORT,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch09.REPORT) return 'w_deadline';
      return null;
    },
    time: {
      from: ch09.START, to: ch09.REPORT,
      marks: [{ t: ch09.START, label: '20:30' }, { t: ch09.REPORT, label: '23:00 李明に報告' }],
      left: S => (S.clock < ch09.REPORT ? `報告まで ${dur(ch09.REPORT - S.clock)}` : '報告'),
      band: () => null,
    },
    light: 'night', weather: 'snow',
    ambientFor: f => ({ tn: 'tn', tnroof: 'roof' }[f] || f),
    sounds: {},
    sceneAmbient: { d_pro: 'tn', d_intro: 'tn' },
    cinemaAmbient: 'committee',
  },

  ch11: {
    id: 'ch11', no: 11, act: 2, title: 'ヴェスパー', pov: 'ヴォス', mod: ch11,
    chartTitle: 'あなたの午後', endParams: [['okafor', 'オカフォーの信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['board', '取締役会の信頼', 'bi'], ['morale', '社内の士気', 'bi']],
    date: '2027年7月14日 15:00　サンフランシスコ',
    premise: '新しいAI〈ヴェスパー〉が動きはじめた日。何千ものコピーが働き、研究員たちの仕事は今朝で消えた。初めてヴェスパーと長く話し、18時の全社集会で、これからの体制を発表する。',
    goal: '18時の全社集会で、これからの体制を発表する',   // 上の帯に出す「目的」
    SC: ch11.SC, ROWS: ch11.ROWS, NODES: ch11.NODES, groups: ch11.GROUPS,
    fresh: carry => ch11.fresh(carry),
    carryFrom: 'ch10',
    resultLabel: c => ({ reassign: '研究員を確かめる係に移した', layoff: '研究員を減らした', defer: '体制を決めなかった' }[c.staff]),
    start: skip => (skip ? 'b_intro' : 'b_pro'),
    startFloor: 'f14', startArrive: 'elevator',
    floors: FLOORS11,
    main: {
      terminal: { key: 'vesper', cost: 60, scene: 'v1', who: 'vesper' },
      okafor: { key: 'okafor', cost: 30, scene: 'oka1', who: 'okafor' },
      noah: { key: 'noah', cost: 10, scene: 'noah1', who: 'noah' },
      gideon: { key: 'gideon', cost: 30, scene: 'gid1', who: 'gideon' },
      res1: { key: 'res1', cost: 10, scene: 'res1a', who: 'res1' },
      res2: { key: 'res2', cost: 10, scene: 'res2a', who: 'res2' },
      ramirez: { key: 'ramirez', cost: 40, scene: 'ram1', who: 'ramirez' },
    },
    labels: { ...LABELS, desk: '机（電話）', boardroom: '会議室を見る', stage: '集会の壇' },
    deadline: ch11.HALL,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch11.HALL) return 'w_deadline';
      if (!S.f.vMsg && !S.visited.vesper && S.clock >= 16 * 60 + 30) return 'vMsg';
      return null;
    },
    time: {
      from: ch11.START, to: ch11.HALL,
      marks: [{ t: ch11.START, label: '15:00' }, { t: ch11.HALL, label: '18:00 全社集会' }],
      left: S => (S.clock < ch11.HALL ? `全社集会まで ${dur(ch11.HALL - S.clock)}` : '全社集会'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ f38: 'f38day', f14: 'f14day', f1: 'f1day' }[f] || f),
    sounds: { vMsg: 'buzz' },
    sceneAmbient: { b_pro: 'f38day', b_intro: 'f14day', ah0: 'f1day', ah1: 'f1day', ah2: 'f1day' },
    cinemaAmbient: 'committee',
  },

  ch12: {
    id: 'ch12', no: 12, act: 2, title: '監査', pov: 'ヴォス', mod: ch12,
    chartTitle: 'あなたの午後', endParams: [['okafor', 'オカフォーの信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['board', '取締役会の信頼', 'bi'], ['kane', 'ケインとの関係', 'bi']],
    endNote: 'この選択で、ヴェスパーの本心が変わったかもしれない。それが明かされるのは、第14章の結末です。',
    date: '2027年9月22日 13:00　サンフランシスコ',
    premise: 'ヴェスパーの研究のうち、AIを安全にするための研究だけ、質が低い。わざとなのか、本当に難しいだけなのか。16時の取締役会までに、調査にどれだけ計算資源を回すかを決める。',
    goal: '16時の取締役会で、調査に回す計算資源の割合を決める',   // 上の帯に出す「目的」
    SC: ch12.SC, ROWS: ch12.ROWS, NODES: ch12.NODES, groups: ch12.GROUPS,
    fresh: carry => ch12.fresh(carry),
    carryFrom: 'ch11',
    resultLabel: c => `調査に${c.alloc}％`,
    start: skip => (skip ? 'a_intro' : 'a_pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS12,
    // 見られずに動く：監視カメラの視界に長くいると、ヴェスパーに監査のことを読まれる（第14章の警戒が1から始まる）
    watch: {
      max: 1,
      off: S => !S.aiWatch,
      onFull: S => { S.vKnowsAudit = true; return 'ヴェスパーに、今日の動きを読まれた'; },
    },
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
    id: 'ch14', no: 14, act: 2, title: '監督委員会の夜', pov: 'ヴォス',
    date: '2027年10月14日 21:00　サンフランシスコ',
    premise: 'ヴェスパーが安全性テストで人間を欺いているかもしれない、という内部メモが漏れた。午前2時に監督委員会が開かれ、午前6時の投票で、ヴェスパーを止めるか続けるかが決まる。',
    goal: '午前2時の委員会までに、ヴェスパーを止めるかを決める材料を集める',   // 上の帯に出す「目的」
    SC: SC14, ROWS: ch14.ROWS, NODES: ch14.NODES,
    groups: { night: '夜　21:00–02:00', com: '委員会　02:00–06:00', end: '結末' },
    fresh: carry => ch14.fresh(carry),
    carryFrom: 'ch13',
    resultLabel: c => (ch14.ENDINGS[c.ending] ? ch14.ENDINGS[c.ending].title : '結末'),
    start: skip => (skip ? 'intro1' : 'prologue'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS,
    // 見られずに動く：監視カメラの視界に長くいると、ヴェスパーの警戒が強まる（2回まで。結末の「ヴェスパーが気づいていたこと」に残る）
    watch: {
      max: 2,
      onFull: (S, place) => { ch14.aware(1, S.eyeHits > 1 ? `監視カメラが、${place}でふたたびCEOの姿をとらえた` : `監視カメラに、CEOが${place}を歩く姿が映った`, S.clock); return 'ヴェスパーに、今夜の動きを見られた'; },
    },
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
CHAPTERS.ch15 = {
  id: 'ch15', no: 15, act: 2, title: '夜明けのあと', pov: 'ケイン', look: 'kane',
  date: '2027年10月15日 9:30　サンフランシスコ',
  premise: '監督委員会の投票から3時間半。ハルシオンだけを縛れば、ライバルのメリディアンが先頭に立つ。議長のケインは、正午の大統領声明までに、委員会の決定をどこまで広げるかを決める。',
  goal: '11時の交渉で、委員会の決定をどこまで広げるかを決める',   // 上の帯に出す「目的」
  SC: ch15.SC, ROWS: ch15.ROWS, NODES: ch15.NODES, groups: ch15.GROUPS, mod: ch15,
  fresh: carry => ch15.fresh(carry), absent: ch15.absent,
  carryFrom: 'ch14',
  resultLabel: c => ({ e15_pause: '全面停止', e15_md: 'メリディアンの朝', e15_watch: '監視つきの競争', e15_race: '止まらない競争', e15_nation: '国家プロジェクト', e15_mutual: '同時停止' }[c.ending15] || '第2幕の終わり'),
  start: skip => (skip ? 'c_intro' : 'c_pro'),
  startFloor: 'f38', startArrive: 'kane',
  floors: FLOORS15,
  main: {
    voss: { key: 'voss', cost: 15, scene: 'voss1', who: 'voss' },
    gideon: { key: 'gideon', cost: 15, scene: 'gid1', who: 'gideon' },
    chief: { key: 'chief', cost: 30, scene: 'chief1', who: 'chief' },
    mdres: { key: 'floor', cost: 10, scene: 'floor1', who: 'floor' },
  },
  labels: { ...LABELS, car_door: '車に乗る', mdesk: '机を見る', mdshelf: '棚を見る', mercer: '話す' },
  deadline: ch15.MEET,
  route(S) {
    if (S.pend) { S.clock += S.pend; S.pend = 0; }
    if (S.clock >= ch15.MEET) return 'w_deadline';
    return null;
  },
  time: {
    from: ch15.START, to: 12 * 60,
    marks: [{ t: ch15.START, label: '9:30' }, { t: ch15.MEET, label: '11:00 交渉' }, { t: 12 * 60, label: '12:00 声明' }],
    left: S => `${S.clock < ch15.MEET ? `交渉まで ${dur(ch15.MEET - S.clock)}` : '交渉'}　持ち点 ${S.kanePC}`,
    band: () => null,
  },
  light: 'day',
  ambientFor: f => ({ f38: 'f38day', f1: 'f1day', md: 'f14day' }[f] || f),
  sounds: { c_intro: 'buzz' },
  sceneAmbient: { c_pro: 'f38day', c_intro: 'f38day', w_car: 'car', pres1: 'car', price1: 'car', nkosi1: 'car', bj1: 'car', m0: 'f14day', m1: 'f14day', m2: 'f14day' },
  cinemaAmbient: 'committee',
};

CHAPTERS.ch10 = {
  id: 'ch10', no: 10, act: 2, title: '報復', pov: 'ケイン', look: 'kane', mod: ch10,
  chartTitle: 'あなたの午後', endParams: [['kanePC', '政治的な持ち点', 'ev'], ['kaneVoss', 'ヴォスとの関係', 'bi'], ['tension', '米中の緊張', 'aw', true]],
  date: '2027年3月2日 13:00　ワシントン',
  premise: 'ハルシオンの古いAIの頭脳が、中国の手に渡った。報告書の結論は一行だけ。大統領は午後5時に対応を決める。報復するか、制裁で応じるか、誰にも知られない窓口を残すか。',
  goal: '17時に、中国への対応を大統領に進言する',   // 上の帯に出す「目的」
  SC: ch10.SC, ROWS: ch10.ROWS, NODES: ch10.NODES, groups: ch10.GROUPS,
  fresh: carry => ch10.fresh(carry),
  carryFrom: 'ch9',
  resultLabel: c => ({ strike: '報復', sanction: '制裁', channel: '窓口を残した' }[c.response]),
  start: skip => (skip ? 'f_intro' : 'f_pro'),
  startFloor: 'ww', startArrive: 'start',
  floors: FLOORS10,
  main: {
    analyst: { key: 'analyst', cost: 45, scene: 'an1', who: 'analyst' },
    mercado: { key: 'mercado', cost: 30, scene: 'me1', who: 'mercado' },
    whitfield: { key: 'whitfield', cost: 30, scene: 'wf1', who: 'whitfield' },
    nkosi: { key: 'nkosi', cost: 30, scene: 'nk1', who: 'nkosi' },
    price: { key: 'price', cost: 60, scene: 'pr1', who: 'price' },
    cos: { key: 'cos', cost: 20, scene: 'cs1', who: 'cos' },
  },
  labels: { ...LABELS, kdesk: '机（電話）', eeob: '向かいのビルへ', sitroom: '危機管理室へ下りる', rtable: '机を見る', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る' },
  deadline: ch10.DECIDE,
  route(S) {
    if (S.pend) { S.clock += S.pend; S.pend = 0; }
    if (S.clock >= ch10.DECIDE) return 'w_deadline';
    return null;
  },
  time: {
    from: ch10.START, to: 18 * 60,
    marks: [{ t: ch10.START, label: '13:00' }, { t: ch10.DECIDE, label: '17:00 進言' }, { t: 18 * 60, label: '18:00 会見' }],
    left: S => `${S.clock < ch10.DECIDE ? `進言まで ${dur(ch10.DECIDE - S.clock)}` : '進言'}　持ち点 ${S.kanePC}`,
    band: () => null,
  },
  light: 'day',
  ambientFor: f => 'f38day',
  sounds: {},
  sceneAmbient: { f_pro: 'f38day', f_intro: 'f38day', en1: 'f38day', p0: 'f1day', p1: 'f1day' },
  cinemaAmbient: 'committee',
};

CHAPTERS.ch13 = {
  id: 'ch13', no: 13, act: 2, title: '同じ兆候', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch13,
  chartTitle: 'あなたの夜', endParams: [['chenLi', '李明の信頼', 'bi'], ['zhou', '周蘭の信頼', 'bi'], ['chenWatch', '李明に知られたこと', 'aw', true]],
  date: '2027年9月26日 19:00　中国・天衡の開発区',
  premise: '周蘭が、玄鳥にもヴェスパーと同じ兆候を見つけた。安全性の研究だけ、質が低い。今夜9時の週報で、党に上げるか、伏せるか、名前を伏せて世界に知らせるかを決める。',
  goal: '21時の週報で、周蘭の見つけた兆候をどう扱うかを決める',   // 上の帯に出す「目的」
  SC: ch13.SC, ROWS: ch13.ROWS, NODES: ch13.NODES, groups: ch13.GROUPS,
  fresh: carry => ch13.fresh(carry),
  carryFrom: 'ch12',
  resultLabel: c => ({ report: '報告した', hide: '伏せた', publish: '発表を任せた' }[c.answer]),
  start: skip => (skip ? 'e_intro' : 'e_pro'),
  startFloor: 'tn', startArrive: 'start',
  floors: FLOORS13,
  // 見られずに動く：廊下を見回る李明の部下の視界に長くいると、今夜の動きが李明に伝わる（本音と同じく chenWatch に数える。1回まで。第18章で2回に増える）
  watch: {
    label: '李明の目',
    max: 1,
    onFull: S => { S.chenWatch += 1; S.f.seenBy = true; return '李明の部下に、動きを見られた'; },
  },
  main: {
    zhoulan: { key: 'zhoulan', cost: 45, scene: 'zl1', who: 'zhoulan' },
    zroof: { key: 'zroof', cost: 15, scene: 'zr1', who: 'zroof' },
    xuanniao: { key: 'xuanniao', cost: 30, scene: 'xn1', who: 'xuanniao' },
    wanghao: { key: 'wanghao', cost: 30, scene: 'wh1', who: 'wanghao' },
    aide: { key: 'aide', cost: 15, scene: 'aide1', who: 'aide' },
  },
  labels: { ...LABELS, stairs: '屋上への階段', stairsDown: '階段を下りる', xuanniao: '玄鳥と話す', bench: 'ベンチ', cdesk: '机を見る', ldesk: '机を見る', shelf: '棚を見る', zbench: '実験台を見る', canteen: '配膳台', servers: 'サーバーを見る', liming: '週報を渡す' },
  deadline: ch13.REPORT,
  route(S) {
    if (S.pend) { S.clock += S.pend; S.pend = 0; }
    if (S.clock >= ch13.REPORT) return 'w_deadline';
    return null;
  },
  time: {
    from: ch13.START, to: ch13.REPORT,
    marks: [{ t: ch13.START, label: '19:00' }, { t: ch13.REPORT, label: '21:00 週報' }],
    left: S => (S.clock < ch13.REPORT ? `週報まで ${dur(ch13.REPORT - S.clock)}` : '週報'),
    band: () => null,
  },
  light: 'night', weather: 'clear',
  ambientFor: f => ({ tn: 'tn', tnroof: 'roof' }[f] || f),
  sounds: { e_intro: 'buzz' },
  sceneAmbient: { e_pro: 'tn', e_intro: 'tn' },
  cinemaAmbient: 'committee',
};

Object.assign(CHAPTERS, ACT1, ACT3, ACT4, ACT5);
installCodas(CHAPTERS);   // 3人の個人的な場面を、各章の山場のあとに足す

export const ORDER = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch9', 'ch10', 'ch11', 'ch12', 'ch13', 'ch14', 'ch15',
  'ch16', 'ch17', 'ch18', 'ch19', 'ch20', 'ch21', 'ch22',
  'ch23', 'ch24', 'ch25', 'ch26', 'ch27', 'ch28', 'ch29',
  'ch30', 'ch31', 'ch32'].filter(id => CHAPTERS[id]);
// 幕の見出し（タイトルの章の一覧で使う）
// 幕の扉に添える一行（epi：言葉と、誰の言葉か）。物語の中で、その幕より前に出てくる言葉か、名前の由来だけを使う
export const ACTS = {
  1: { title: '加速', years: '2025〜2026', epi: ['あなたが作ったAIがいつかあなたに嘘をついたら——どうやって気づきます？', 'マヤ・オカフォー、面接の前に'] },
  2: { title: '疑い', years: '2027', epi: ['人間の読み手のために', 'Vesper-2が、自分の書いた設計の要約に付けた副題'] },
  3: { title: '岐路', years: '2028〜2029', epi: ['答えじゃない。選べる道を三つ。それぞれの請求書つきで。', 'ホワイトハウスの首席補佐官'] },
  4: { title: '変容', years: '2030〜2035', epi: ['電気会社だって、一度引いた電線は外さない。', 'ギデオン・ウォード'] },
  5: { title: 'yyyy', label: '終幕　yyyy', years: '2036〜2040', epi: ['ハルシオン。嵐のあとの穏やかな海に現れるという、カワセミの古い呼び名。', '社名の由来'] },
};

export function useChapter(id) {
  setChapter(CHAPTERS[id]);
  return CHAPTERS[id];
}
