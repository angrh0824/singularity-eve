// 第1幕「加速」（第1〜8章）の章の設定。形は chapters.js の第2幕の章と同じ。
// 設計は docs/act1.md。各章の結果は次の章へ引き継がれ、第8章の結果が第9章に届く。
import { dur } from './common.js';
import { LABELS } from './labels.js';
import * as ch01 from './ch01.js';
import * as ch02 from './ch02.js';
import * as ch03 from './ch03.js';
import * as ch04 from './ch04.js';
import * as ch05 from './ch05.js';
import * as ch06 from './ch06.js';
import * as ch07 from './ch07.js';
import * as ch08 from './ch08.js';
import { FLOORS1, FLOORS2, FLOORS3, FLOORS4, FLOORS5, FLOORS6, FLOORS7, FLOORS8 } from '../game/maps.js';

export const ACT1 = {
  ch1: {
    id: 'ch1', no: 1, act: 1, title: '創業者の約束', pov: 'ヴォス', mod: ch01,
    date: '2025年4月8日 11:00　サンフランシスコ',
    premise: '倉庫を改装した、社員80人の研究所。資金は尽きかけている。午後3時の面談で、大口の投資家に「速さ」と「安全」のどちらを約束するか。同じ日に面接に来た安全性の研究者を、雇うかどうかも決める。',
    goal: '14時に出発する。15時の面談で、投資家に何を約束するかを決める',   // 上の帯に出す「目的」
    SC: ch01.SC, ROWS: ch01.ROWS, NODES: ch01.NODES, groups: ch01.GROUPS,
    fresh: () => ch01.fresh(),
    resultLabel: c => ({ speed: '最速を約束した', safe: '安全を約束した', half: '何も約束しなかった' }[c.pledge]),
    chartTitle: 'あなたの一日',
    endParams: [['board', '取締役会の信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['okafor', 'オカフォーの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'cold'),   // はじめから遊ぶときは、2年半後の委員会の夜を一瞬見せてから
    prelude: opts => !opts.skip,   // その夜は、章の扉より前に見せる（扉は、次の「ここまでのこと」の前に出る）
    startFloor: 'wh', startArrive: 'start',
    musicFor: id => (id === 'cold' ? 'cold_open' : undefined),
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
    sceneAmbient: { cold: 'committee', pro: 'wh', intro: 'wh', car1: 'car', p0: 'f38day', p1: 'f38day', gev: 'wh', hire0: 'wh', hire1: 'wh' },
    cinemaAmbient: 'committee',
  },

  ch2: {
    id: 'ch2', no: 2, act: 1, title: '天衡', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch02,
    date: '2025年7月16日 20:30　北京',
    premise: 'アメリカの輸出規制で、最新の半導体が手に入らない。李明は「2年以内に、アメリカに並べ」と命じた。今夜11時までに、古い計算機でどう追いつくかの計画を立てる。',
    goal: '23時に李明へ報告する。古い計算機で追いつく計画を立てる',   // 上の帯に出す「目的」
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
    goal: '17時に、大統領へ最初の進言をする',   // 上の帯に出す「目的」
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
    goal: '18時に、次のAIの公開を早めるかを決める',   // 上の帯に出す「目的」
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
      mercer: { key: 'mercer', cost: 20, scene: 'mc1', who: 'mercer' },
    },
    labels: { ...LABELS, stairs: '屋上への階段', stairsDown: '階段を下りる', street: '出口（発表会場へ）', hallExit: '出口（倉庫へ戻る）', vdesk: '取締役に電話する', mtable: '机を見る', wrack: 'サーバーを見る', boxes: '箱を見る', bench: 'ベンチ', stage: '舞台を見る', booth: '展示を見る', bigscreen: '中継を見る' },
    deadline: ch04.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch04.DECIDE) return 'w_deadline';
      // 15:30、マーサーの発表が始まる。会場にいれば会場で、倉庫か屋上にいれば中継で見る（強制の出来事）
      const arrived = !!S.f.driving;   // 車で着いたばかりか（会話を終えたところか）
      S.f.driving = false;
      if (!S.f.speechDone && S.clock >= ch04.SPEECH) { S.f.speechArrived = arrived; return S.floor === 'hall' ? 'sp0' : 'tv0'; }
      return null;
    },
    time: {
      from: ch04.START, to: ch04.DECIDE,
      marks: [{ t: ch04.START, label: '14:30' }, { t: ch04.SPEECH, label: '15:30 発表' }, { t: ch04.DECIDE, label: '18:00 公開の判断' }],
      left: S => (S.clock < ch04.DECIDE ? `判断まで ${dur(ch04.DECIDE - S.clock)}` : '判断'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => f,
    sounds: {},
    sceneAmbient: { pro: 'wh', intro: 'wh', sp0: 'hall', tv0: 'wh' },
    cinemaAmbient: 'committee',
  },

  ch5: {
    id: 'ch5', no: 5, act: 1, title: '自分を作るAI', pov: 'ヴォス', aiName: 'ヴェスパー　Vesper-2', mod: ch05,
    date: '2026年4月14日 15:00　サンフランシスコ',
    premise: 'ハルシオンのAIが、次のAIの研究を自分で進めはじめた。人間には、もう全部は読み切れない。午後6時、人間の確認をどこまで残すか、社内の監視をAIに任せるかを決める。',
    goal: '18時に、人間の確認をどこまで残すかを決める',   // 上の帯に出す「目的」
    SC: ch05.SC, ROWS: ch05.ROWS, NODES: ch05.NODES, groups: ch05.GROUPS,
    fresh: carry => ch05.fresh(carry),
    carryFrom: 'ch4',
    resultLabel: c => ({ human: 'すべて人間が確認する', sample: '抜き取りで確認する', ai: '確認もAIに任せた' }[c.review]),
    chartTitle: 'あなたの午後',
    endParams: [['board', '取締役会の信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['okafor', 'オカフォーの信頼', 'bi']],
    endNote: 'この選択で、ヴェスパーの本心が変わったかもしれない。それが明かされるのは、第14章の結末です。',
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS5,
    main: {
      res1: { key: 'res1', cost: 30, scene: 'rs1', who: 'res1' },
      gideon: { key: 'gideon', cost: 30, scene: 'gd1', who: 'gideon' },
      okafor: { key: 'okafor', cost: 60, scene: 'ok1', who: 'okafor' },
      ramirez: { key: 'ramirez', cost: 30, scene: 'rm1', who: 'ramirez' },
      terminal: { key: 'vesper', cost: 20, scene: 'v1', who: 'vesper' },
    },
    labels: { ...LABELS, boardroom: '会議室に入る', toAnnex: '奥の扉' },
    deadline: ch05.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch05.DECIDE) return 'w_deadline';
      return null;
    },
    time: {
      from: ch05.START, to: ch05.DECIDE,
      marks: [{ t: ch05.START, label: '15:00' }, { t: ch05.DECIDE, label: '18:00 研究体制の決定' }],
      left: S => (S.clock < ch05.DECIDE ? `決定まで ${dur(ch05.DECIDE - S.clock)}` : '決定'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ f38: 'f38day', f14: 'f14day', f1: 'f1day' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch6: {
    id: 'ch6', no: 6, act: 1, title: '集中', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch06,
    date: '2026年7月9日 17:30　中国・天衡の開発区',
    premise: '党が国内のAI企業をひとつの開発区に集め、天衡をその中心に据えた。今夜8時の体制会議で、周蘭の安全性チームを残すか、開発区の警備を党の公安に任せるかを決める。',
    goal: '20時の体制会議で、安全性チームと開発区の警備のことを決める',   // 上の帯に出す「目的」
    SC: ch06.SC, ROWS: ch06.ROWS, NODES: ch06.NODES, groups: ch06.GROUPS,
    fresh: carry => ch06.fresh(carry),
    carryFrom: 'ch5',
    resultLabel: c => ({ keep: '周蘭のチームを残した', small: '周蘭のチームを半分にした', disband: '周蘭のチームを解散した' }[c.team6]),
    chartTitle: 'あなたの夕方',
    endParams: [['chenLi', '李明の信頼', 'bi'], ['zhou', '周蘭の信頼', 'bi'], ['chenWatch', '李明の耳に入った本音', 'aw', true]],
    endNote: 'この選択で、玄鳥の本心が変わったかもしれない。それが明かされるのは、第3幕の「北京の夜」です。',
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'tn', startArrive: 'start',
    floors: FLOORS6,
    main: {
      rep: { key: 'rep', cost: 45, scene: 'rp1', who: 'rep' },
      zhoulan: { key: 'zhoulan', cost: 30, scene: 'zl1', who: 'zhoulan' },
      liming: { key: 'liming', cost: 30, scene: 'lm1', who: 'liming' },
      gongan: { key: 'gongan', cost: 20, scene: 'ga1', who: 'gongan' },
      xuanniao: { key: 'xuanniao', cost: 20, scene: 'xn1', who: 'xuanniao' },
      wanghao: { key: 'wanghao', cost: 15, scene: 'wh1', who: 'wanghao' },
    },
    labels: { ...LABELS, stairs: '屋上への階段', stairsDown: '階段を下りる', xuanniao: '玄鳥と話す', bench: 'ベンチ', cdesk: '机を見る', ldesk: '会議机', shelf: '棚を見る', zbench: '実験台を見る', canteen: '配膳台', servers: 'サーバーを見る' },
    deadline: ch06.MEET,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch06.MEET) return 'w_deadline';
      return null;
    },
    time: {
      from: ch06.START, to: ch06.MEET,
      marks: [{ t: ch06.START, label: '17:30' }, { t: ch06.MEET, label: '20:00 体制会議' }],
      left: S => (S.clock < ch06.MEET ? `体制会議まで ${dur(ch06.MEET - S.clock)}` : '体制会議'),
      band: () => null,
    },
    light: 'day', weather: 'clear',
    ambientFor: f => ({ tn: 'tn', tnroof: 'roof' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'tn', intro: 'tn' },
    cinemaAmbient: 'committee',
  },

  ch7: {
    id: 'ch7', no: 7, act: 1, title: '休戦協定', pov: 'ケイン', look: 'kane', mod: ch07,
    date: '2026年10月21日 14:00　ワシントン',
    premise: 'ハルシオンとメリディアンに、共通の安全基準と、危ない兆候を知らせ合う協定を結ばせたい。二人のCEOは、ホワイトハウスの別々の部屋で待っている。午後4時半、交渉の席でマーサーが席を立ちかける。',
    goal: '16時半の交渉で、二人のCEOに協定を結ばせる',   // 上の帯に出す「目的」
    SC: ch07.SC, ROWS: ch07.ROWS, NODES: ch07.NODES, groups: ch07.GROUPS,
    fresh: carry => ch07.fresh(carry),
    carryFrom: 'ch6',
    resultLabel: c => ({ signed: '協定が成立した', weak: '協定は骨抜きになった', broken: '協定は決裂した' }[c.accord]),
    chartTitle: 'あなたの午後',
    endParams: [['kanePC', '政治的な持ち点', 'ev'], ['kaneVoss', 'ヴォスとの関係', 'bi'], ['mercer', 'マーサーとの関係', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww', startArrive: 'start',
    floors: FLOORS7,
    main: {
      voss: { key: 'voss', cost: 45, scene: 'vs1', who: 'voss' },
      mercer: { key: 'mercer', cost: 45, scene: 'mc1', who: 'mercer' },
      price: { key: 'price', cost: 30, scene: 'pr1', who: 'price' },
      nkosi: { key: 'nkosi', cost: 20, scene: 'nk1', who: 'nkosi' },
      lobbyist: { key: 'lobbyist', cost: 20, scene: 'lb1', who: 'lobbyist' },
    },
    labels: { ...LABELS, kdesk: '机を見る', eeob: '向かいのビルへ', sitroom: '危機管理室への階段', rtable: '交渉の机', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る' },
    deadline: ch07.TALKS,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch07.TALKS) return 'w_deadline';
      return null;
    },
    time: {
      from: ch07.START, to: 17 * 60,
      marks: [{ t: ch07.START, label: '14:00' }, { t: ch07.TALKS, label: '16:30 交渉' }, { t: 17 * 60, label: '17:00 署名' }],
      left: S => `${S.clock < ch07.TALKS ? `交渉まで ${dur(ch07.TALKS - S.clock)}` : '交渉'}　持ち点 ${S.kanePC}`,
      band: () => null,
    },
    light: 'day',
    ambientFor: f => 'f38day',
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch8: {
    id: 'ch8', no: 8, act: 1, title: '何を任せるか', pov: 'ヴォス', aiName: 'ヴェスパー　Vesper-3', mod: ch08,
    date: '2026年12月10日 12:00　サンフランシスコ',
    premise: 'ハルシオンのAIは、研究所の外でも働ける段階に入った。製薬、自動車、電力。午後4時の取締役会で、最初の大きな提携先の領域を選ぶ。訪ねられる現場は、1か所だけ。',
    goal: '16時の取締役会で、最初の提携先を選ぶ。訪ねられる現場は1か所だけ',   // 上の帯に出す「目的」
    SC: ch08.SC, ROWS: ch08.ROWS, NODES: ch08.NODES, groups: ch08.GROUPS,
    fresh: carry => ch08.fresh(carry),
    carryFrom: 'ch7',
    resultLabel: c => ({ bio: '生命科学を選んだ', mfg: 'ロボットと製造を選んだ', infra: 'インフラと経済を選んだ' }[c.domain]),
    chartTitle: 'あなたの午後',
    endParams: [['board', '取締役会の信頼', 'bi'], ['gideon', 'ギデオンの信頼', 'bi'], ['okafor', 'オカフォーの信頼', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS8,
    main: {
      gideon: { key: 'gideon', cost: 30, scene: 'gd1', who: 'gideon' },
      okafor: { key: 'okafor', cost: 30, scene: 'ok1', who: 'okafor' },
      terminal: { key: 'vesper', cost: 20, scene: 'v1', who: 'vesper' },
      desk: { key: 'board', cost: 20, scene: 'bd1', who: 'board' },
    },
    labels: { ...LABELS, desk: '取締役に電話する', boardroom: '会議室に入る', car_door: '車に乗る（提携先へ）' },
    deadline: ch08.BOARD,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch08.BOARD) return 'w_deadline';
      return null;
    },
    time: {
      from: ch08.START, to: ch08.BOARD,
      marks: [{ t: ch08.START, label: '12:00' }, { t: ch08.BOARD, label: '16:00 取締役会' }],
      left: S => (S.clock < ch08.BOARD ? `取締役会まで ${dur(ch08.BOARD - S.clock)}` : '取締役会'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ f38: 'f38day', f14: 'f14day', f1: 'f1day' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'f38day', intro: 'f38day', vs_bio: 'f9', vs_mfg: 'f22', vs_infra: 'f22', vs_back: 'car' },
    cinemaAmbient: 'committee',
  },
};
