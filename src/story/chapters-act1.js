// 第1幕「加速」（第1〜8章）の章の設定。形は chapters.js の第2幕の章と同じ。
// 設計は docs/act1.md。各章の結果は次の章へ引き継がれ、第8章の結果が第9章に届く。
import { dur } from './common.js';
import { LABELS } from './labels.js';
import * as ch01 from './ch01.js';
import * as ch02 from './ch02.js';
import * as ch03 from './ch03.js';
import * as ch04 from './ch04.js';
import { FLOORS1, FLOORS2, FLOORS3, FLOORS4 } from '../game/maps.js';

export const ACT1 = {
  ch1: {
    id: 'ch1', no: 1, act: 1, title: '創業者の約束', pov: 'ヴォス', mod: ch01,
    date: '2025年4月8日 11:00　サンフランシスコ',
    premise: '倉庫を改装した、社員80人の研究所。資金は尽きかけている。午後3時の面談で、大口の投資家に「速さ」と「安全」のどちらを約束するか。同じ日に面接に来た安全性の研究者を、雇うかどうかも決める。',
    SC: ch01.SC, ROWS: ch01.ROWS, NODES: ch01.NODES, groups: ch01.GROUPS,
    fresh: () => ch01.fresh(),
    resultLabel: c => ({ speed: '最速を約束した', safe: '安全を約束した', half: '何も約束しなかった' }[c.pledge]),
    chartTitle: 'あなたの一日',
    endParams: [['board', '取締役会の信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['okafor', 'オカフォーの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'wh', startArrive: 'start',
    floors: FLOORS1,
    main: {
      okafor: { key: 'okafor', cost: 75, scene: 'ok1', who: 'okafor' },
      gideon: { key: 'gideon', cost: 45, scene: 'gd1', who: 'gideon' },
      ramirez: { key: 'ramirez', cost: 20, scene: 'rm1', who: 'ramirez' },
      acct: { key: 'acct', cost: 30, scene: 'ac1', who: 'acct' },
      bench: { key: 'roof', cost: 15, scene: 'rf1', who: 'roof' },
    },
    labels: { ...LABELS, stairs: '屋上への階段', stairsDown: '階段を下りる', street: '出口', vdesk: '机を見る', mtable: '机を見る', wrack: 'サーバーを見る', boxes: '箱を見る', bench: 'ひとりで考える', okafor: '面接をする' },
    deadline: ch01.LEAVE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch01.LEAVE) return 'w_deadline';
      return null;
    },
    time: {
      from: ch01.START, to: ch01.PITCH,
      marks: [{ t: ch01.START, label: '11:00' }, { t: ch01.LEAVE, label: '14:00 出発' }, { t: ch01.PITCH, label: '15:00 面談' }],
      left: S => (S.clock < ch01.LEAVE ? `出発まで ${dur(ch01.LEAVE - S.clock)}` : '面談'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => f,
    sounds: {},
    sceneAmbient: { pro: 'wh', intro: 'wh', car1: 'car', p0: 'f38day', p1: 'f38day', hire0: 'wh', hire1: 'wh' },
    cinemaAmbient: 'committee',
  },

  ch2: {
    id: 'ch2', no: 2, act: 1, title: '天衡', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch02,
    date: '2025年7月16日 20:30　北京',
    premise: 'アメリカの輸出規制で、最新の半導体が手に入らない。李明は「2年以内に、アメリカに並べ」と命じた。今夜11時までに、古い計算機でどう追いつくかの計画を立てる。',
    SC: ch02.SC, ROWS: ch02.ROWS, NODES: ch02.NODES, groups: ch02.GROUPS,
    fresh: carry => ch02.fresh(carry),
    carryFrom: 'ch1',
    resultLabel: c => ({ loophole: '抜け道に乗った', domestic: '国産の道を選んだ' }[c.route2]),
    chartTitle: 'あなたの夜',
    endParams: [['chenLi', '李明の信頼', 'bi'], ['zhou', '周蘭の信頼', 'bi'], ['chenWatch', '李明の耳に入った本音', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'bj', startArrive: 'start',
    floors: FLOORS2,
    main: {
      zhoulan: { key: 'zhoulan', cost: 60, scene: 'zl1', who: 'zhoulan' },
      wanghao: { key: 'wanghao', cost: 45, scene: 'wh1', who: 'wanghao' },
      aide: { key: 'aide', cost: 20, scene: 'ad1', who: 'aide' },
      servers: { key: 'servers', cost: 20, scene: 'sv1', who: 'servers' },
    },
    labels: { ...LABELS, elevator: 'エレベーター', cdesk: '机を見る', xterm: '玄鳥の端末', ldesk: '机を見る', shelf: '棚を見る', zdesk: '机を見る', servers: '計算機を見る', wbench: '作業台を見る', liming: '計画を伝える' },
    deadline: ch02.REPORT,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch02.REPORT) return 'w_deadline';
      if (!S.f.called && S.clock >= ch02.CALL) return 'call1';
      return null;
    },
    time: {
      from: ch02.START, to: ch02.REPORT,
      marks: [{ t: ch02.START, label: '20:30' }, { t: ch02.REPORT, label: '23:00 李明に報告' }],
      left: S => (S.clock < ch02.REPORT ? `報告まで ${dur(ch02.REPORT - S.clock)}` : '報告'),
      band: () => null,
    },
    light: 'night', weather: 'clear',
    ambientFor: f => f,
    sounds: { call1: 'ring' },
    sceneAmbient: { pro: 'bj', intro: 'bj' },
    cinemaAmbient: 'committee',
  },

  ch3: {
    id: 'ch3', no: 3, act: 1, title: '着任', pov: 'ケイン', look: 'kane', mod: ch03,
    date: '2025年10月6日 14:00　ワシントン',
    premise: 'ケインが、大統領の国家安全保障担当補佐官に着任した日。最初に届いたのは、中国の国家AI計画が規制をくぐっているという報告だった。午後5時、大統領に最初の進言をする。',
    SC: ch03.SC, ROWS: ch03.ROWS, NODES: ch03.NODES, groups: ch03.GROUPS,
    fresh: carry => ch03.fresh(carry),
    carryFrom: 'ch2',
    resultLabel: c => ({ strong: '規制を大幅に強めた', allies: '同盟国と段階的に強めた', forum: '対話の場をつくった' }[c.policy3]),
    chartTitle: 'あなたの午後',
    endParams: [['kanePC', '政治的な持ち点', 'ev'], ['kaneVoss', 'ヴォスとの関係', 'bi'], ['mercer', 'マーサーとの関係', 'bi'], ['tension', '米中の緊張', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww', startArrive: 'start',
    floors: FLOORS3,
    main: {
      kdesk: { key: 'pred', cost: 20, scene: 'pd1', who: 'pred' },
      cos: { key: 'cos', cost: 10, scene: 'cs1', who: 'cos' },
      commerce: { key: 'commerce', cost: 30, scene: 'cm1', who: 'commerce' },
      officer: { key: 'officer', cost: 30, scene: 'of1', who: 'officer' },
      voss: { key: 'voss', cost: 60, scene: 'vs1', who: 'voss' },
      mercer: { key: 'mercer', cost: 60, scene: 'mc1', who: 'mercer' },
    },
    labels: { ...LABELS, kdesk: '前任に電話する', eeob: '向かいのビルへ', sitroom: '危機管理室への階段', rtable: '机を見る', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る' },
    deadline: ch03.ADVISE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch03.ADVISE) return 'w_deadline';
      return null;
    },
    time: {
      from: ch03.START, to: ch03.ADVISE,
      marks: [{ t: ch03.START, label: '14:00' }, { t: ch03.ADVISE, label: '17:00 進言' }],
      left: S => `${S.clock < ch03.ADVISE ? `進言まで ${dur(ch03.ADVISE - S.clock)}` : '進言'}　持ち点 ${S.kanePC}`,
      band: () => null,
    },
    light: 'day',
    ambientFor: f => 'f38day',
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch4: {
    id: 'ch4', no: 4, act: 1, title: '二つの研究所', pov: 'ヴォス', mod: ch04,
    date: '2025年12月3日 14:30　サンフランシスコ',
    premise: 'ライバルのメリディアンが、ハルシオンを上回るAIを発表する日。ギデオンは、安全性テストを縮めて今月中に出せと言う。午後6時、自社の次のAIの公開を早めるかを決める。',
    SC: ch04.SC, ROWS: ch04.ROWS, NODES: ch04.NODES, groups: ch04.GROUPS,
    fresh: carry => ch04.fresh(carry),
    carryFrom: 'ch3',
    resultLabel: c => ({ rushed: '公開を早めた', vetoed: 'オカフォーが公開を止めた', sched: c.pact ? 'マーサーと約束した' : '予定どおり公開した' }[c.release4]),
    chartTitle: 'あなたの午後',
    endParams: [['board', '取締役会の信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['okafor', 'オカフォーの信頼', 'bi'], ['mercer', 'マーサーとの関係', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'wh', startArrive: 'start',
    floors: FLOORS4,
    main: {
      okafor: { key: 'okafor', cost: 45, scene: 'ok1', who: 'okafor' },
      okaforMd: { key: 'okafor', cost: 30, scene: 'okm1', who: 'okaforMd' },
      gideon: { key: 'gideon', cost: 30, scene: 'gd1', who: 'gideon' },
      vdesk: { key: 'board', cost: 15, scene: 'bd1', who: 'board' },
      stage: { key: 'speech', cost: 60, scene: 'sp1', who: 'speech' },
      mercer: { key: 'mercer', cost: 20, scene: 'mc1', who: 'mercer' },
    },
    labels: { ...LABELS, stairs: '屋上への階段', stairsDown: '階段を下りる', street: '出口（発表会場へ）', hallExit: '出口（倉庫へ戻る）', vdesk: '取締役に電話する', mtable: '机を見る', wrack: 'サーバーを見る', boxes: '箱を見る', bench: 'ベンチ', stage: '演説を聞く', screen: '画面を見る', booth: '展示を見る' },
    deadline: ch04.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch04.DECIDE) return 'w_deadline';
      return null;
    },
    time: {
      from: ch04.START, to: ch04.DECIDE,
      marks: [{ t: ch04.START, label: '14:30' }, { t: ch04.DECIDE, label: '18:00 公開の判断' }],
      left: S => (S.clock < ch04.DECIDE ? `判断まで ${dur(ch04.DECIDE - S.clock)}` : '判断'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => f,
    sounds: {},
    sceneAmbient: { pro: 'wh', intro: 'wh', sp1: 'hall' },
    cinemaAmbient: 'committee',
  },
};
