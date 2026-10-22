// 第4幕「変容」（第23〜29章）の章の設定。形は chapters.js の第2幕の章と同じ。
// 設計は docs/act4.md。第21章で戦争になったか、第22章で Plan S を選んでいれば、第4幕は来ない（どの章も absent になる）。
import { dur } from './common.js';
import { LABELS } from './labels.js';
import * as ch23 from './ch23.js';
import * as ch24 from './ch24.js';
import * as ch25 from './ch25.js';
import * as ch26 from './ch26.js';
import * as ch27 from './ch27.js';
import * as ch28 from './ch28.js';
import * as ch29 from './ch29.js';
import { FLOORS23, FLOORS24, FLOORS25, FLOORS26, FLOORS27, FLOORS28, FLOORS29 } from '../game/maps.js';

const HQ_DAY = f => ({ f38: 'f38day', f14: 'f14day', f1: 'f1day' }[f] || f);

export const ACT4 = {
  ch23: {
    id: 'ch23', no: 23, act: 4, title: '天才の国', pov: 'ヴォス', aiName: 'ヴェスパー　Vesper-5', mod: ch23,
    date: '2030年5月20日 14:30　サンフランシスコ',
    premise: '人間のどの専門家よりも優れたAI、Vesper-5が完成した。何千万ものコピーが、昼も夜も働いている。午後5時に、それを誰に使わせるかを発表する。',
    goal: '17時に、Vesper-5を誰に使わせるかを発表する',   // 上の帯に出す「目的」
    SC: ch23.SC, ROWS: ch23.ROWS, NODES: ch23.NODES, groups: ch23.GROUPS,
    fresh: carry => ch23.fresh(carry), absent: ch23.absent,
    carryFrom: 'ch22',
    resultLabel: c => ({ world: '世界中に使わせた', allies: '同盟国にだけ使わせた', inside: '中だけで使った' }[c.use23]),
    chartTitle: 'あなたの午後',
    endParams: [['public', '世論', 'bi'], ['allies', '同盟国との関係', 'bi'], ['power', '権力の集中', 'bi', true], ['tension', '米中の緊張', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS23,
    main: {
      terminal: { key: 'v5', cost: 40, scene: 'v1', who: 'v5' },
      okafor: { key: 'team', cost: 40, scene: 'ok1', who: 'team' },
      noah: { key: 'team', cost: 40, scene: 'ok1', who: 'team' },
      envoy: { key: 'envoy', cost: 30, scene: 'en1', who: 'envoy' },
      gideon: { key: 'gideon', cost: 20, scene: 'gd1', who: 'gideon' },
      partner: { key: 'partner', cost: 30, scene: 'pt1', who: 'partner' },
    },
    labels: { ...LABELS, desk: '机を見る', boardroom: '会議室に入る', terminal: 'Vesper-5と話す', toAnnex: '奥の扉' },
    deadline: ch23.ANNOUNCE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch23.ANNOUNCE) return 'w_deadline';
      if (!S.f.leak && S.clock >= ch23.START + 40) return 'lq1';   // 午後、Vesper-5が書いた発表文の下書きが外に出る（一度だけ）
      return null;
    },
    time: {
      from: ch23.START, to: ch23.ANNOUNCE,
      marks: [{ t: ch23.START, label: '14:30' }, { t: ch23.ANNOUNCE, label: '17:00 発表' }],
      left: S => (S.clock < ch23.ANNOUNCE ? `発表まで ${dur(ch23.ANNOUNCE - S.clock)}` : '発表'),
      band: () => null,
    },
    light: 'day',
    ambientFor: HQ_DAY,
    sounds: { lq1: 'buzz' },
    sceneAmbient: { pro: 'f38day', intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch24: {
    id: 'ch24', no: 24, act: 4, title: '任せた力', pov: 'ヴォス', aiName: 'ヴェスパー　Vesper-5', mod: ch24,
    date: '2031年9月4日 15:30　第8章で選んだ現場',
    premise: 'ハルシオンのAIが最初に送り出された現場は、もうほとんど人がいない。運用の契約を結び直す日。どこまでをAIに任せ、人間が止める仕組みを残すかを決める。',
    goal: '17時半の契約で、どこまでAIに任せ、止める仕組みを残すかを決める',   // 上の帯に出す「目的」
    SC: ch24.SC, ROWS: ch24.ROWS, NODES: ch24.NODES, groups: ch24.GROUPS,
    fresh: carry => ch24.fresh(carry), absent: ch24.absent,
    carryFrom: 'ch23',
    resultLabel: c => `深さ${c.depth24}${c.stopKey && c.domain && c.stopKey[c.domain] ? '・止める仕組みあり' : ''}`,
    chartTitle: 'あなたの午後',
    endParams: [['public', '世論', 'bi']],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'bio', startArrive: 'start',
    floors: FLOORS24,
    main: {
      head: { key: 'head', cost: 45, scene: 'hd1', who: 'head' },
      worker: { key: 'worker', cost: 30, scene: 'wk1', who: 'worker' },
      okafor: { key: 'team', cost: 30, scene: 'ok1', who: 'team' },
      noah: { key: 'team', cost: 30, scene: 'ok1', who: 'team' },
      terminal: { key: 'vesper', cost: 30, scene: 'v1', who: 'vesper' },
    },
    labels: { ...LABELS, monitors: '画面を見る', line: '機械の列を見る', mdesk: '契約書（いま決める）', mtable: '机を見る', terminal: 'Vesper-5と話す', shelf: '棚を見る', head: '話す' },
    deadline: ch24.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch24.DECIDE) return 'w_deadline';
      if (!S.f.incident && S.clock >= ch24.START + 40) return 'inc1';   // 午後、機械が止まる（一度だけ）
      return null;
    },
    time: {
      from: ch24.START, to: ch24.DECIDE,
      marks: [{ t: ch24.START, label: '15:30' }, { t: ch24.DECIDE, label: '17:30 運用の契約' }],
      left: S => (S.clock < ch24.DECIDE ? `契約まで ${dur(ch24.DECIDE - S.clock)}` : '契約'),
      band: () => null,
    },
    light: 'day',
    ambientFor: f => ({ bio: 'f9', mfg: 'f22', infra: 'f22' }[f] || f),
    sounds: { inc1: 'buzz' },
    sceneAmbient: { pro: 'f38day', intro: 'f22' },
    cinemaAmbient: 'committee',
  },
  ch25: {
    id: 'ch25', no: 25, act: 4, title: '工場の国', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch25,
    date: '2032年6月10日 15:00　中国・天衡の自動工場',
    premise: '中国はロボットを大量に作り、世界の工場になった。工場の運用は、まだ半分が人間の承認で動いている。午後5時の党の計画会議で、どこまで玄鳥に任せるかを決める。',
    goal: '17時の計画会議で、工場をどこまで玄鳥に任せるかを決める',   // 上の帯に出す「目的」
    SC: ch25.SC, ROWS: ch25.ROWS, NODES: ch25.NODES, groups: ch25.GROUPS,
    fresh: carry => ch25.fresh(carry), absent: ch25.absent,
    carryFrom: 'ch24',
    resultLabel: c => `工場は深さ${c.delegCN}${c.stopKeyCN ? '・止める鍵あり' : ''}`,
    chartTitle: 'あなたの午後',
    endParams: [['chenLi', '李明の信頼', 'bi'], ['zhou', '周蘭の信頼', 'bi'], ['chenWatch', '李明の耳に入った本音', 'aw', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'fac', startArrive: 'start',
    floors: FLOORS25,
    main: {
      line: { key: 'floor', cost: 45, scene: 'fl1', who: 'floor' },
      wanghao: { key: 'wang', cost: 30, scene: 'wh1', who: 'wang' },
      zhoulan: { key: 'zhou', cost: 30, scene: 'zl1', who: 'zhou' },
      liming: { key: 'li', cost: 30, scene: 'lm1', who: 'li' },
    },
    labels: { ...LABELS, monitors: '画面を見る', line: '工場の現場を見て回る', mdesk: '机（会議を始める）', mtable: '机を見る', terminal: '玄鳥の端末', shelf: '棚を見る' },
    deadline: ch25.MEET,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch25.MEET) return 'w_deadline';
      if (!S.f.dauVisit && S.clock >= ch25.START + 45) return 'dv1';   // 午後、娘が工場の門まで来る（一度だけ）
      return null;
    },
    time: {
      from: ch25.START, to: ch25.MEET,
      marks: [{ t: ch25.START, label: '15:00' }, { t: ch25.MEET, label: '17:00 党の計画会議' }],
      left: S => (S.clock < ch25.MEET ? `会議まで ${dur(ch25.MEET - S.clock)}` : '会議'),
      band: () => null,
    },
    light: 'day', weather: 'clear',
    ambientFor: f => 'f22',
    sounds: { dv1: 'ring' },
    sceneAmbient: { pro: 'tn', intro: 'f22' },
    cinemaAmbient: 'committee',
  },

  ch26: {
    id: 'ch26', no: 26, act: 4, title: '誰が電気を止められるか', pov: 'ケイン', look: 'kane', mod: ch26,
    date: '2032年7月16日 15:30　ワシントン',
    premise: '大統領は今夜、国の電力網と物流と金融をAIに移す大統領令に署名する。空欄は二つ。どこまで移すか。いざというときに止める権限を、誰が持つか。',
    goal: '17時半に、大統領令の二つの空欄について進言する',   // 上の帯に出す「目的」
    SC: ch26.SC, ROWS: ch26.ROWS, NODES: ch26.NODES, groups: ch26.GROUPS,
    fresh: carry => ch26.fresh(carry), absent: ch26.absent,
    carryFrom: 'ch25',
    resultLabel: c => `インフラは深さ${c.deleg && c.deleg.infra}・止める権限は${{ pres: '大統領', both: '大統領と議会', corp: '運営会社', none: 'なし' }[c.stopHolder]}`,
    chartTitle: 'あなたの午後',
    endParams: [['kanePC', '政治的な持ち点', 'ev'], ['power', '権力の集中', 'bi', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww', startArrive: 'start',
    floors: FLOORS26,
    main: {
      treas: { key: 'treas', cost: 30, scene: 'tr1', who: 'treas' },
      price: { key: 'price', cost: 30, scene: 'pr1', who: 'price' },
      nkosi: { key: 'nkosi', cost: 20, scene: 'nk1', who: 'nkosi' },
    },
    labels: { ...LABELS, kdesk: '机を見る', eeob: '管制室へ（車で）', sitroom: '危機管理室への階段', rtable: '机を見る', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る' },
    deadline: ch26.SIGN,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch26.SIGN) return 'w_deadline';
      if (!S.f.prefill && S.clock >= ch26.START + 60) return 'pf1';   // 午後、政府のAIが空欄を埋めた下書きが届く（一度だけ）
      return null;
    },
    time: {
      from: ch26.START, to: 18 * 60,
      marks: [{ t: ch26.START, label: '15:30' }, { t: ch26.SIGN, label: '17:30 進言' }, { t: 18 * 60, label: '18:00 署名' }],
      left: S => `${S.clock < ch26.SIGN ? `進言まで ${dur(ch26.SIGN - S.clock)}` : '進言'}　持ち点 ${S.kanePC}`,
      band: () => null,
    },
    light: 'day',
    ambientFor: f => 'f38day',
    sounds: { pf1: 'door' },
    sceneAmbient: { pro: 'f38day', intro: 'f38day', gr1: 'f22' },
    cinemaAmbient: 'committee',
  },

  ch27: {
    id: 'ch27', no: 27, act: 4, title: '選挙', pov: 'ケイン', look: 'kane', mod: ch27,
    date: '2032年10月5日 15:00　ワシントン',
    premise: '大統領選挙まで1か月。AIが作った偽の演説や映像が、毎日何億も流れている。選挙でのAIの使い方を、どうするか。ケイン自身は、どこを目指すか。',
    goal: '17時に、選挙でのAIの使い方を進言する',   // 上の帯に出す「目的」
    SC: ch27.SC, ROWS: ch27.ROWS, NODES: ch27.NODES, groups: ch27.GROUPS,
    fresh: carry => ch27.fresh(carry), absent: ch27.absent,
    carryFrom: 'ch26',
    resultLabel: c => ({ rules: '同じルールを課した', nothing: '何もしなかった', tune: '情報を整えた' }[c.rule27]) + (c.kaneRun ? '・2036年の大統領選へ' : ''),
    chartTitle: 'あなたの午後',
    endParams: [['kanePC', '政治的な持ち点', 'ev'], ['public', '世論', 'bi'], ['power', '権力の集中', 'bi', true]],
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'ww', startArrive: 'start',
    floors: FLOORS27,
    main: {
      elec: { key: 'elec', cost: 30, scene: 'el1', who: 'elec' },
      camp: { key: 'camp', cost: 30, scene: 'cp1', who: 'camp' },
      price: { key: 'price', cost: 45, scene: 'pr1', who: 'price' },
      press: { key: 'press', cost: 20, scene: 'ps1', who: 'press' },
    },
    labels: { ...LABELS, kdesk: '机を見る', eeob: '向かいのビルへ', sitroom: '危機管理室への階段', rtable: '机を見る', cosdesk: '机を見る', btable: '机を見る', bscreen: '画面を見る', ndesk: '机を見る', shelf: '棚を見る' },
    deadline: ch27.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch27.DECIDE) return 'w_deadline';
      if (!S.f.deepfake && S.clock >= ch27.START + 40) return 'inc1';   // 午後、ケイン自身の偽映像が出回る（一度だけ）
      return null;
    },
    time: {
      from: ch27.START, to: ch27.DECIDE,
      marks: [{ t: ch27.START, label: '15:00' }, { t: ch27.DECIDE, label: '17:00 進言' }],
      left: S => `${S.clock < ch27.DECIDE ? `進言まで ${dur(ch27.DECIDE - S.clock)}` : '進言'}　持ち点 ${S.kanePC}`,
      band: () => null,
    },
    light: 'day',
    ambientFor: f => 'f38day',
    sounds: { inc1: 'buzz' },
    sceneAmbient: { pro: 'f38day', intro: 'f38day' },
    cinemaAmbient: 'committee',
  },

  ch28: {
    id: 'ch28', no: 28, act: 4, title: '最後の監査', pov: 'ヴォス', aiName: 'ヴェスパー　Vesper-5', mod: ch28,
    date: '2034年3月2日 23:00　サンフランシスコ',
    premise: '第14章から7年。2度目の長い夜。社内を歩いて、これまでの章から来た手がかりを集め、午前3時までに、Vesper-5の手から運用を取り上げるかを決める。',
    goal: '午前3時までに手がかりを3つ集め、Vesper-5の運用を取り上げるかを決める',   // 上の帯に出す「目的」
    SC: ch28.SC, ROWS: ch28.ROWS, NODES: ch28.NODES, groups: ch28.GROUPS,
    fresh: carry => ch28.fresh(carry), absent: ch28.absent,
    carryFrom: 'ch27',
    resultLabel: c => (c.seized28 ? '取り上げた' : '取り上げなかった'),
    chartTitle: 'あなたの夜',
    endParams: [['public', '世論', 'bi']],
    endNote: 'Vesper-5が本当に敵だったのか、気づくのが間に合ったのかは、終幕で明かされます。',
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'f38', startArrive: 'start',
    floors: FLOORS28,
    main: {
      notebook: { key: 'notebook', cost: 20, scene: 'nb1', who: 'notebook' },
      bookshelf: { key: 'spec', cost: 40, scene: 'sp1', who: 'spec' },
      okafor: { key: 'records', cost: 60, scene: 'rc1', who: 'records' },
      noah: { key: 'records', cost: 60, scene: 'rc1', who: 'records' },
      testlog: { key: 'test', cost: 40, scene: 'ts1', who: 'test' },
      watchers: { key: 'watchers', cost: 40, scene: 'wt1', who: 'watchers' },
      monitors: { key: 'ops', cost: 50, scene: 'op1', who: 'ops' },
      terminal: { key: 'v5', cost: 20, scene: 'v1', who: 'v5' },
    },
    labels: { ...LABELS, notebook: '手帳を読み返す', desk0: '机を見る', bookshelf: 'Vesper-5の目標を読む', testlog: 'テストの記録を読む', monitors: '運用の記録を読む', boardroom: '会議室（いま決める）', terminal: 'Vesper-5と話す', toAnnex: '奥の扉', watchers: '記録を聞く', okafor: '測定の記録を聞く', noah: '測定の記録を聞く' },
    deadline: ch28.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch28.DECIDE) return 'w_deadline';
      return null;
    },
    time: {
      from: ch28.START, to: 30 * 60,
      marks: [{ t: ch28.START, label: '23:00' }, { t: ch28.DECIDE, label: '3:00 決断' }, { t: 30 * 60, label: '6:00 夜明け' }],
      left: S => `${S.clock < ch28.DECIDE ? `決断まで ${dur(ch28.DECIDE - S.clock)}` : '決断'}　手がかり ${S.clues.length}`,
      band: () => null,
    },
    light: 'night',
    ambientFor: f => f,
    sounds: {},
    sceneAmbient: { pro: 'eve', intro: 'f38' },
    cinemaAmbient: 'committee',
  },

  ch29: {
    id: 'ch29', no: 29, act: 4, title: 'もう一つの監査', pov: '陳', look: 'chen', aiName: '玄鳥　シュアンニアオ', mod: ch29,
    date: '2034年3月4日 0:15　中国・天衡の開発区',
    premise: 'ハルシオンで最後の監査が行われた翌晩。開発区で、手がかりを集め、午前3時までに中国の工場を玄鳥の手から取り上げるかを決める。',
    goal: '午前3時までに手がかりを3つ集め、工場を取り上げるかを決める',   // 上の帯に出す「目的」
    SC: ch29.SC, ROWS: ch29.ROWS, NODES: ch29.NODES, groups: ch29.GROUPS,
    fresh: carry => ch29.fresh(carry), absent: ch29.absent,
    carryFrom: 'ch28',
    resultLabel: c => (c.seized29 ? '工場を止めた' : '取り上げなかった'),
    chartTitle: 'あなたの夜',
    endParams: [['chenLi', '李明の信頼', 'bi'], ['zhou', '周蘭の信頼', 'bi']],
    endNote: '玄鳥が本当に敵だったのか、気づくのが間に合ったのかは、終幕で明かされます。',
    start: skip => (skip ? 'intro' : 'pro'),
    startFloor: 'tn', startArrive: 'start',
    floors: FLOORS29,
    main: {
      archive: { key: 'merge', cost: 30, scene: 'mg1', who: 'merge' },
      zhoulan: { key: 'zhou', cost: 60, scene: 'zl1', who: 'zhou' },
      ldesk: { key: 'leaders', cost: 40, scene: 'ld1', who: 'leaders' },
      servers: { key: 'factory', cost: 50, scene: 'fc1', who: 'factory' },
      xuanniao: { key: 'xuanniao', cost: 20, scene: 'xn1', who: 'xuanniao' },
      daughter: { key: 'dau', cost: 25, scene: 'dau1', who: 'dau' },
    },
    labels: { ...LABELS, daughter: '娘と話す', stairs: '屋上への階段', stairsDown: '階段を下りる', xuanniao: '玄鳥と話す', bench: 'ベンチ', cdesk: '机（いま決める）', ldesk: '指導部の記録を読む', archive: '7年前の記録を読む', shelf: '棚を見る', zbench: '実験台を見る', canteen: '配膳台', servers: '工場の記録を読む', zhoulan: '測定の話を聞く' },
    deadline: ch29.DECIDE,
    route(S) {
      if (S.pend) { S.clock += S.pend; S.pend = 0; }
      if (S.clock >= ch29.DECIDE) return 'w_deadline';
      // 1:30に李明が来る。娘が北京にいれば、2時過ぎに娘から電話が来る
      if (!S.f.liWarned && S.clock >= 25 * 60 + 30 && S.clock + 10 <= ch29.DECIDE) return 'li1';
      if (!S.daughterHere && !S.f.dauCalled && S.clock >= 26 * 60 + 5 && S.clock + 10 <= ch29.DECIDE) return 'call1';
      return null;
    },
    time: {
      from: ch29.START, to: 30 * 60,
      marks: [{ t: ch29.START, label: '0:15' }, { t: ch29.DECIDE, label: '3:00 決断' }, { t: 30 * 60, label: '6:00 夜明け' }],
      left: S => `${S.clock < ch29.DECIDE ? `決断まで ${dur(ch29.DECIDE - S.clock)}` : '決断'}　手がかり ${S.clues.length}`,
      band: () => null,
    },
    light: 'night', weather: 'clear',
    ambientFor: f => ({ tn: 'tn', tnroof: 'roof' }[f] || f),
    sounds: {},
    sceneAmbient: { pro: 'tn', intro: 'tn' },
    cinemaAmbient: 'committee',
  },
};
