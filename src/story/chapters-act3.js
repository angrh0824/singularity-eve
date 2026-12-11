// 第3幕「岐路」（第16〜22章）の章の設定。形は chapters.js の第2幕の章と同じ。
// 設計は docs/act3.md。主人公が退場していると、その人の章は飛ばす（absent と、物語ファイルの skipped）。
import { dur } from './common.js';
import { LABELS } from './labels.js';
import * as ch16 from './ch16.js';
import * as ch17 from './ch17.js';
import * as ch18 from './ch18.js';
import * as ch19 from './ch19.js';
import * as ch20 from './ch20.js';
import * as ch21 from './ch21.js';
import * as ch22 from './ch22.js';
import { FLOORS16, FLOORS17, FLOORS18, FLOORS19, FLOORS20, FLOORS21, FLOORS22 } from '../game/maps.js';

export const ACT3 = {
  ch16: {
    id: 'ch16', no: 16, act: 3, title: '国家プロジェクト', pov: 'ケイン', look: 'kane', mod: ch16,
    date: '2028年3月9日 14:30　ワシントン',
    premise: '超知能が目前に迫り、大統領はAIの開発を国が主導すると決めた。今夜6時の演説までに、ハルシオンとメリディアンをひとつの国家計画にまとめるか、まとめるなら誰に率いさせるかを進言する。',
    goal: '17時半に、国家計画の形を大統領に進言する',   // 上の帯に出す「目的」
    SC: ch16.SC, ROWS: ch16.ROWS, NODES: ch16.NODES, groups: ch16.GROUPS,
    fresh: carry => ch16.fresh(carry), absent: ch16.absent,
    carryFrom: 'ch15',
    resultLabel: c => ({ full: '国家計画に統合した', over: '監督機関を置いた', none: '統合しなかった' }[c.integrate16]),
    chartTitle: 'あなたの午後',
    endParams: [['kanePC', '政治的な持ち点', 'ev'], ['kaneVoss', 'ヴォスとの関係', 'bi'], ['mercer', 'マーサーとの関係', 'bi'], ['power', '権力の集中', 'bi', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww', startArrive: 'start',
    floors: FLOORS16,
    main: {
      voss: { key: 'voss', cost: 45, scene: 'vs1', who: 'voss' },
      gideon: { key: 'voss', cost: 45, scene: 'vs1', who: 'voss' },
      mercer: { key: 'mercer', cost: 45, scene: 'mc1', who: 'mercer' },
      price: { key: 'price', cost: 60, scene: 'pr1', who: 'price' },
      secdef: { key: 'secdef', cost: 30, scene: 'sd1', who: 'secdef' },
      okafor: { key: 'okafor', cost: 30, scene: 'ok1', who: 'okafor' },
    },
    labels: { ...LABELS, kdesk: '机を見る', eeob: '向かいのビルへ', sitroom: '危機管理室への階段', rtable: '机を見る', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る' },
    deadline: ch16.ADVISE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch16.ADVISE) return 'w_deadline';
      return null;
    },
    time: {
      from: ch16.START, to: 18 * 60,
      marks: [{ t: ch16.START, label: '14:30' }, { t: ch16.ADVISE, label: '17:30 進言' }, { t: 18 * 60, label: '18:00 演説' }],
      left: S => `${S.clock < ch16.ADVISE ? `進言まで ${dur(ch16.ADVISE - S.clock)}` : '進言'}　持ち点 ${S.kanePC}`,
      band: () => null,
    },
    light: 'day',
    ambientFor: f => 'f38day',
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch17: {
    id: 'ch17', no: 17, act: 3, title: 'Vesper-5', pov: 'ヴォス', aiName: 'ヴェスパー　Vesper-4', mod: ch17,
    date: '2028年6月14日 16:15　サンフランシスコ',
    premise: '次のAI「Vesper-5」の設計が終わりに近づいた。残っているのは、何を大切にさせるかを書いた「目標」だけ。人間が半年かけて書くか、Vesper-4に3日で書かせるか。午後7時に決める。',
    goal: '19時に、Vesper-5の目標を誰が書くかを決める',   // 上の帯に出す「目的」
    SC: ch17.SC, ROWS: ch17.ROWS, NODES: ch17.NODES, groups: ch17.GROUPS,
    fresh: carry => ch17.fresh(carry), absent: ch17.absent,
    carryFrom: 'ch16',
    resultLabel: c => ({ human: '人間だけで書いた', review: 'Vesper-4が書き、人間が確かめた', delegate: 'Vesper-4に任せた' }[c.v5Method]),
    chartTitle: 'あなたの夕方',
    endParams: [['okafor', '安全性チームの信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['board', '取締役会の信頼', 'bi']],
    endNote: 'Vesper-5がヴェスパーの本心を受け継いだかどうかは、第4幕で明かされます。',
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS17,
    main: {
      okafor: { key: 'team', cost: 60, scene: 'ok1', who: 'team' },
      noah: { key: 'team', cost: 60, scene: 'ok1', who: 'team' },
      terminal: { key: 'vesper', cost: 40, scene: 'v1', who: 'vesper' },
      gideon: { key: 'gideon', cost: 30, scene: 'gd1', who: 'gideon' },
      watchers: { key: 'watchers', cost: 30, scene: 'wt1', who: 'watchers' },
      desk: { key: 'note', cost: 10, scene: 'nb1', who: 'note' },
    },
    labels: { ...LABELS, desk: '手帳を読み返す', boardroom: '会議室に入る' },
    deadline: ch17.SPEC,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch17.SPEC) return 'w_deadline';
      return null;
    },
    time: {
      from: ch17.START, to: ch17.SPEC,
      marks: [{ t: ch17.START, label: '16:15' }, { t: ch17.SPEC, label: '19:00 仕様の確定' }],
      left: S => (S.clock < ch17.SPEC ? `確定まで ${dur(ch17.SPEC - S.clock)}` : '確定'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ f38: 'f38day', f14: 'f14day', f1: 'f1day' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch18: {
    id: 'ch18', no: 18, act: 3, title: '北京の夜', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch18,
    date: '2028年9月21日 20:15　北京',
    premise: '中国版の「監督委員会の夜」。今夜11時、党の指導部が、AIの開発を全速で続けるかを話し合う。玄鳥の本心が分からないまま、陳は減速を進言するか。',
    goal: '23時の指導部の会議で、減速を進言するかを決める',   // 上の帯に出す「目的」
    SC: ch18.SC, ROWS: ch18.ROWS, NODES: ch18.NODES, groups: ch18.GROUPS,
    fresh: carry => ch18.fresh(carry),
    carryFrom: 'ch17',
    resultLabel: c => (c.chenState === 'purged' ? '陳が天衡を去った' : c.chenState === 'exiled' ? '陳は戻らないと決めた' : c.chinaSlow ? '減速を進言した' : '全速で走り続ける'),
    chartTitle: 'あなたの夜',
    endParams: [['chenLi', '李明の信頼', 'bi'], ['zhou', '周蘭の信頼', 'bi'], ['chenWatch', '李明に知られたこと', 'aw', true]],
    endNote: '玄鳥の本心は、この夜に決まった。それが明かされるのは、第4幕です。',
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'pb', startArrive: 'start',
    floors: FLOORS18,
    // 見られずに動く：廊下を見回る李明の部下と、随員の視界に長くいると、今夜の動きが李明に伝わる（本音と同じく chenWatch に数える。2回まで）
    watch: {
      label: '李明の目',
      max: 2,
      onFull: S => { S.chenWatch += 1; S.f.seenBy = true; return '李明の部下に、動きを見られた'; },
    },
    main: {
      zbooth: { key: 'zhou', cost: 50, scene: 'zl1', who: 'zhou' },
      liming: { key: 'liming', cost: 30, scene: 'lm1', who: 'liming' },
      elder: { key: 'elder', cost: 60, scene: 'el1', who: 'elder' },
      xterm: { key: 'xuanniao', cost: 30, scene: 'xn1', who: 'xuanniao' },
      tv: { key: 'tv', cost: 10, scene: 'tv1', who: 'tv' },
    },
    labels: { ...LABELS, tv: 'ニュースを見る', hall: '会議室の扉', sofa: 'ソファ', etable: '茶卓', zbooth: '周蘭に電話する', zbooth2: '通話の端末', xterm: '玄鳥と話す', ltable: '机を見る', shelf: '棚を見る' },
    deadline: ch18.MEET,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch18.MEET) return 'w_deadline';
      return null;
    },
    time: {
      from: ch18.START, to: ch18.MEET,
      marks: [{ t: ch18.START, label: '20:15' }, { t: ch18.MEET, label: '23:00 指導部の会議' }],
      left: S => (S.clock < ch18.MEET ? `会議まで ${dur(ch18.MEET - S.clock)}` : '会議'),
      band: () => null,
    },
    light: 'night', weather: 'clear',
    ambientFor: f => 'bj',
    sounds: {},
    sceneAmbient: { pro: 'bj', intro: 'bj' },
    cinemaAmbient: 'committee',
  },

  ch19: {
    id: 'ch19', no: 19, act: 3, title: '仕事が消える', pov: 'ヴォス', aiName: 'ヴェスパー　Vesper-4', mod: ch19,
    date: '2028年11月8日 14:15　サンフランシスコ',
    premise: 'AIで仕事を失った人々が、本社の前の広場に集まっている。午後5時の取締役会と記者会見で、AIがもたらした利益をどう分けるかを決める。',
    goal: '17時の取締役会で、AIがもたらした利益の分け方を決める',   // 上の帯に出す「目的」
    SC: ch19.SC, ROWS: ch19.ROWS, NODES: ch19.NODES, groups: ch19.GROUPS,
    fresh: carry => ch19.fresh(carry), absent: ch19.absent,
    carryFrom: 'ch18',
    resultLabel: c => (c.stay19 ? '広場に残った（利益は株主へ）' : { fund: '基金を作った', law: '国が配る法案を支持した', none: '株主に還元した' }[c.dist19]),
    chartTitle: 'あなたの午後',
    endParams: [['public', '世論', 'bi'], ['board', '取締役会の信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['power', '権力の集中', 'bi', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS19,
    main: {
      crowd: { key: 'crowd', cost: 60, scene: 'pt1', who: 'crowd' },
      desk: { key: 'price', cost: 30, scene: 'pr1', who: 'price' },
      lowe: { key: 'board', cost: 30, scene: 'bd1', who: 'board' },
      gideon: { key: 'gideon', cost: 20, scene: 'gd1', who: 'gideon' },
      okafor: { key: 'team', cost: 20, scene: 'ok1', who: 'team' },
      noah: { key: 'team', cost: 20, scene: 'ok1', who: 'team' },
    },
    labels: { ...LABELS, desk: 'プライスに電話する', boardroom: '会議室に入る', toPlaza: '広場へ出る', toLobby: 'ロビーへ戻る', bench: 'ベンチ', planter: '植えこみ' },
    deadline: ch19.BOARD,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch19.BOARD) return 'w_deadline';
      return null;
    },
    time: {
      from: ch19.START, to: ch19.BOARD,
      marks: [{ t: ch19.START, label: '14:15' }, { t: ch19.BOARD, label: '17:00 取締役会' }],
      left: S => (S.clock < ch19.BOARD ? `取締役会まで ${dur(ch19.BOARD - S.clock)}` : '取締役会'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ f38: 'f38day', f14: 'f14day', f1: 'f1day', plaza: 'f1day' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day', bm1: 'f1day' },
    cinemaAmbient: 'committee',
  },
  ch20: {
    id: 'ch20', no: 20, act: 3, title: 'ジュネーブ', pov: 'ケイン', look: 'kane', mod: ch20,
    povFor: ch20.povFor, lookFor: ch20.lookFor,
    date: '2029年3月12日 15:30　ジュネーブ',
    premise: 'アメリカと中国の、誰にも知られていない会談。1日目はケイン、2日目は陳として動く。2日目の夜、互いの研究所に相手の国の検査役を受け入れるかを、二人が順に答える。',
    goal: '会談で相手の考えを探る。2日目の夜、検査役を受け入れるかを答える',   // 上の帯に出す「目的」
    SC: ch20.SC, ROWS: ch20.ROWS, NODES: ch20.NODES, groups: ch20.GROUPS,
    fresh: carry => ch20.fresh(carry), absent: ch20.absent,
    carryFrom: 'ch19',
    resultLabel: c => ({ agreed: '検証に合意した', partial: '片側だけが受け入れた', broken: '決裂した', none: '会談は見送られた' }[c.geneva]),
    chartTitle: 'ジュネーブの二日間',
    endParams: [['kanePC', 'ケインの持ち点', 'ev'], ['chenLi', '李明の信頼', 'bi'], ['tension', '米中の緊張', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'gv', startArrive: 'start',
    floors: FLOORS20,
    main: {
      neg: { key: 'neg', cost: 40, scene: 'ng1', who: 'neg' },
      nkosi: { key: 'nkosi', cost: 30, scene: 'nk1', who: 'nkosi' },
      chenwalk: { key: 'lake', cost: 45, scene: 'lk1', who: 'lake' },
      kanewalk: { key: 'lake', cost: 45, scene: 'lk2', who: 'lake' },
      nkwalk: { key: 'lake', cost: 45, scene: 'lk3', who: 'lake' },
      liphone: { key: 'liphone', cost: 30, scene: 'lp1', who: 'liphone' },
      cnaide: { key: 'cnaide', cost: 20, scene: 'ca1', who: 'cnaide' },
      zmsg: { key: 'zmsg', cost: 20, scene: 'zm1', who: 'zmsg' },
      vossgv: { key: 'vossgv', cost: 30, scene: 'vg1', who: 'vossgv' },
    },
    labels: { ...LABELS, kdesk: '机を見る', cdesk: '机を見る', bed: 'ベッド', liphone: '李明に電話する', zmsg: '端末を見る', shelf: '棚を見る', bar: 'バー', hallDoor: '大広間の扉', toLake: '湖畔へ', toHotel: 'ホテルへ戻る', lbench: 'ベンチ', water: '湖を見る', chenwalk: '話しかける', kanewalk: '話しかける', nkwalk: '話しかける', vossgv: '話しかける' },
    deadline: ch20.HALF_END,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch20.HALF_END) return S.half === 'kane' ? 'sw0' : 'w_deadline';
      return null;
    },
    time: {
      from: ch20.START, to: ch20.HALF_END,
      marks: [{ t: ch20.START, label: '15:30' }, { t: ch20.HALF_END, label: '17:30 その日の終わり' }],
      left: S => `${S.day}日目　${S.clock < ch20.HALF_END ? `あと ${dur(ch20.HALF_END - S.clock)}` : '夜'}${S.half === 'kane' ? `　持ち点 ${S.kanePC}` : ''}`,
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ gv: 'f38day', lake: 'whroof' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day', sw0: 'f38', sw1: 'f38day' },
    cinemaAmbient: 'committee',
  },
  ch21: {
    id: 'ch21', no: 21, act: 3, title: '海峡', pov: 'ケイン', look: 'kane', mod: ch21,
    date: '2029年7月19日 1:30　ワシントン',
    premise: '半導体の工場が集まる海峡で、米中の軍事的な緊張が高まっている。深夜の危機管理室。午前3時、大統領に進言する。緩めるか、押し返すか。',
    goal: '午前3時に、大統領へ進言する。緩めるか、押し返すか',   // 上の帯に出す「目的」
    SC: ch21.SC, ROWS: ch21.ROWS, NODES: ch21.NODES, groups: ch21.GROUPS,
    fresh: carry => ch21.fresh(carry), absent: ch21.absent,
    carryFrom: 'ch20',
    resultLabel: c => (c.war ? '戦争が始まった' : { ease: c.channel ? '同時に引いた' : '先に引いた', push: '押し返した', mil: '軍に任せた' }[c.advice21]),
    chartTitle: 'あなたの夜',
    endParams: [['kanePC', '政治的な持ち点', 'ev'], ['tension', '米中の緊張', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'sit', startArrive: 'start',
    floors: FLOORS21,
    main: {
      jcs: { key: 'jcs', cost: 30, scene: 'jc1', who: 'jcs' },
      bjphone: { key: 'bjphone', cost: 30, scene: 'bj1', who: 'bjphone' },
      nkosi: { key: 'nkosi', cost: 20, scene: 'nk1', who: 'nkosi' },
      pres: { key: 'pres', cost: 20, scene: 'ps1', who: 'pres' },
    },
    labels: { ...LABELS, screens: '画面を見る', table: '長い机', jtable: '机を見る', bjphone: '北京に電話する（持ち点 −1）', bjphone2: '電話', ndesk: '机を見る', pdesk: '机を見る', shelf: '棚を見る' },
    deadline: ch21.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch21.DECIDE) return 'w_deadline';
      // 午前2時、母の施設から電話が来る（personal.js の個人的な糸）
      if (!S.f.momRang && S.clock >= 26 * 60 && S.clock + 15 <= ch21.DECIDE) return 'mom1';
      // 午前2時20分、海峡で、いくつもの出来事が同時に起きる（同時に起きる危機をさばく）
      if (!S.f.crisis && S.clock >= ch21.CRISIS && S.clock < ch21.DECIDE) return 'cr0';
      return null;
    },
    time: {
      from: ch21.START, to: 28 * 60,
      marks: [{ t: ch21.START, label: '1:30' }, { t: ch21.DECIDE, label: '3:00 進言' }, { t: 28 * 60, label: '4:00 命令' }],
      left: S => `${S.clock < ch21.DECIDE ? `進言まで ${dur(ch21.DECIDE - S.clock)}` : '進言'}　持ち点 ${S.kanePC}`,
      band: () => null,
    },
    light: 'night', weather: 'clear',
    ambientFor: f => 'committee',
    sounds: {},
    sceneAmbient: { pro: 'committee', intro: 'committee' },
    cinemaAmbient: 'committee',
  },
  ch22: {
    id: 'ch22', no: 22, act: 3, title: '2029年の岐路', pov: 'ケイン', look: 'kane', mod: ch22,
    povFor: ch22.povFor, lookFor: ch22.lookFor, aiNameFor: ch22.aiNameFor,
    date: '2029年12月11日 15:00　ワシントン／開発区／サンフランシスコ',
    premise: '超知能が目前に迫った12月。ケイン、陳、ヴォスの3人を順に動かし、それぞれの持ち場で決める。3人の決定が重なって、2030年からの5つの道のどれに進むかが決まる。',
    goal: '16時半までに、3人それぞれの持ち場で決める',   // 上の帯に出す「目的」
    SC: ch22.SC, ROWS: ch22.ROWS, NODES: ch22.NODES, groups: ch22.GROUPS,
    fresh: carry => ch22.fresh(carry), absent: ch22.absent,
    carryFrom: 'ch21',
    resultLabel: c => (c.plan ? { S: 'Plan S　大停止', A: 'Plan A　2040年の引き渡し', B: 'Plan B　アメリカの世紀', C: 'Plan C　薄氷の安全', D: 'Plan D　競争は続く' }[c.plan] : '岐路は来なかった'),
    chartTitle: '3人の午後',
    endParams: [['kanePC', 'ケインの持ち点', 'ev'], ['chenLi', '李明の信頼', 'bi'], ['board', '取締役会の信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww', startArrive: 'start',
    floors: FLOORS22,
    main: {
      nkosi: { key: 'knk', cost: 50, scene: 'k_nk', who: 'knk' },
      secdef: { key: 'kdef', cost: 45, scene: 'k_def', who: 'kdef' },
      zhoulan: { key: 'czhou', cost: 50, scene: 'c_zhou', who: 'czhou' },
      wanghao: { key: 'cwang', cost: 45, scene: 'c_wang', who: 'cwang' },
      liming: { key: 'cli', cost: 45, scene: 'c_li', who: 'cli' },
      okafor: { key: 'voka', cost: 50, scene: 'v_oka', who: 'voka' },
      noah: { key: 'voka', cost: 50, scene: 'v_oka', who: 'voka' },
      gideon: { key: 'vgid', cost: 45, scene: 'v_gid', who: 'vgid' },
    },
    labels: { ...LABELS, kdesk: '机（いま決める）', cdesk: '机（いま決める）', desk: '机（いま決める）', eeob: '向かいのビルへ', sitroom: '危機管理室への階段', rtable: '机を見る', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る', stairs: '屋上への階段', xuanniao: '玄鳥の端末', ldesk: '机を見る', zbench: '実験台を見る', canteen: '配膳台', servers: 'サーバーを見る', boardroom: '会議室' },
    deadline: ch22.END,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch22.END) return 'w_deadline';
      return null;
    },
    time: {
      from: ch22.START, to: ch22.END,
      marks: [{ t: ch22.START, label: '15:00' }, { t: ch22.END, label: '16:30 決定' }],
      left: S => `${S.clock < ch22.END ? `決定まで ${dur(ch22.END - S.clock)}` : '決定'}${S.seg === 'kane' ? `　持ち点 ${S.kanePC}` : ''}`,
      band: () => null,
    },
    light: 'day', weather: 'clear',
    ambientFor: f => ({ ww: 'f38day', tn: 'tn', f38: 'f38day' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'committee', intro: 'committee', seg_kane: 'f38day', seg_chen: 'tn', seg_voss: 'f38day' },
    cinemaAmbient: 'committee',
  },
};
