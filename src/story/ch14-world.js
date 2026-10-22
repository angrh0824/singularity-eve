// 2D版で増えた会話：エレベーター、机、テレビ、すれ違う社員など。
// 物語の本筋（ch14.js）には触らず、マップを歩く楽しさのために置く。
// 時間がかかるのはエレベーター（3分）と旧館への移動（10分）、テストの結果を待つときだけ。
import { DEADLINE, durJ, N, T, AI, NEWS, SYS } from './common.js';
import { FLOORS, ELEVATOR_STOPS } from '../game/maps.js';

const ELEVATOR_MIN = 3;
const WALKWAY_MIN = 10;

const testPending = S => S.testStart !== null && !S.testShown;

export const WORLD = {
  /* ----- 移動 ----- */
  w_elevator: {
    lines: S => [N('どの階へ行く？')],
    choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
      label: FLOORS[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
      fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
    })).concat([{ label: 'やめる', noEcho: true }]),
    next: 'hub',
  },
  w_toAnnex: {
    lines: S => [N('ガラス扉の向こうに、旧館へ続く渡り廊下が見える。外は雨だ。')],
    choices: [
      { label: '旧館の地下へ行く', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'annex', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
      { label: 'やめる', noEcho: true },
    ],
    next: 'hub',
  },
  w_toLobby: {
    lines: S => [N('階段を上がれば、本社のロビーに戻る渡り廊下だ。')],
    choices: [
      { label: '本社のロビーへ戻る', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'f1', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
      { label: 'やめる', noEcho: true },
    ],
    next: 'hub',
  },

  /* ----- CEOフロア ----- */
  w_desk: {
    lines: S => [
      N('机の上には、委員会の資料が積まれている。'),
      N(`開会まで、あと${durJ(DEADLINE - S.clock)}。`),
      testPending(S) && N(`ノイズ注入テストの結果が出るまで、あと${durJ(S.testStart + 120 - S.clock)}。`),
    ],
    choices: S => {
      if (!testPending(S)) return null;
      const w = S.testStart + 120 - S.clock;
      if (w <= 0 || S.clock + w > DEADLINE) return null;
      return [
        { label: 'ここでテストの結果を待つ', time: durJ(w), noEcho: true, fx: S => { S.pend += w; } },
        { label: '待たない', noEcho: true },
      ];
    },
    next: 'hub',
  },
  w_boardroom: {
    lines: S => S.f.isolated
      ? [N('役員会議室。今夜の委員会は、ここではなく旧館の地下で開かれる。')]
      : [N('役員会議室。午前2時に、ここで監督委員会が開かれる。'), N(`開会まで、あと${durJ(DEADLINE - S.clock)}。`)],
    choices: S => S.f.isolated ? null : [
      { label: 'ここで開会を待つ', sub: '委員会が始まります', noEcho: true, next: 'com0' },
      { label: 'まだ行かない', noEcho: true },
    ],
    next: 'hub',
  },
  w_annexTable: {
    lines: S => S.f.isolated
      ? [N('第3会議室。今夜の委員会は、この古い机を囲んで開かれる。'), N(`開会まで、あと${durJ(DEADLINE - S.clock)}。`)]
      : [N('使われていない古い会議机だ。ほこりをかぶっている。')],
    choices: S => !S.f.isolated ? null : [
      { label: 'ここで開会を待つ', sub: '委員会が始まります', noEcho: true, next: 'com0' },
      { label: 'まだ行かない', noEcho: true },
    ],
    next: 'hub',
  },

  /* ----- 調べるもの ----- */
  w_whiteboard: { lines: S => [N('ホワイトボードは、ヴェスパーの研究の進み具合を示すグラフで埋まっている。線は、ほとんど真上を向いている。')], next: 'hub' },
  w_assistant: {
    lines: S => (S.f.noCams
      ? [N('天井に、音声アシスタントの穴だけが開いている。社内の監視をAIに任せなかったので、機械は取り付けられなかった。')]
      : [N('天井に、音声アシスタントが埋め込まれている。ランプが緑色に灯っている。'), N('この建物のどこで話しても、たぶん誰かが聞いている。')]),
    next: 'hub',
  },
  w_okaforDesk: {
    lines: S => S.f.okaforInAnnex
      ? [N('机の上に、手書きのメモが置いてある。'), T('メモ', '旧館の地下にいます。　―― M.O.')]
      : [N('モニターには、解析の途中の数字が並んでいる。')],
    next: 'hub',
  },
  w_tv: {
    lines: S => [
      NEWS('ハルシオン本社前に抗議の人々　「AIを止めろ」', 'ケーブルニュース　生中継'),
      N('画面の中で、見覚えのある玄関が雨に濡れている。'),
      S.f.laidOff && N('抗議の列の中に、7月に解雇した研究員の顔が見えた気がした。'),
    ],
    next: 'hub',
  },

  /* ----- 小物 ----- */
  w_bookshelf: {
    lines: S => [
      N('本棚には、AIの安全性についての本が並んでいる。'),
      N('いちばん新しい数冊は、ヴェスパーが書いた論文を製本したものだ。どれもまだ、誰も開いていない。'),
    ],
    next: 'hub',
  },
  w_coffee: {
    lines: S => [
      N('コーヒーメーカー。誰かが淹れたまま、すっかり冷めている。'),
      S.clock >= 24 * 60 && N('時計を見る。日付はもう変わっている。'),
    ],
    next: 'hub',
  },
  w_cooler: { lines: S => [N('ウォーターサーバー。紙コップが一つだけ残っている。')], next: 'hub' },
  w_poster: { lines: S => [N('壁のポスター。「HALCYON　穏やかな未来を、AIとともに」')], next: 'hub' },
  w_logo: {
    lines: S => [
      N('壁に、カワセミをかたどったハルシオンのロゴが光っている。'),
      N('halcyon。嵐のあとの穏やかな海に現れる鳥の名前だ。'),
    ],
    next: 'hub',
  },
  w_printer: { lines: S => [N('プリンターから、ヴェスパーの論文が吐き出され続けている。取りに来る人はいない。')], next: 'hub' },
  w_labshelf: { lines: S => [N('棚には試薬ではなく、ハードディスクが並んでいる。ラベルには「プローブ解析　第41回」とある。')], next: 'hub' },
  w_monitors: {
    lines: S => (S.f.noCams
      ? [N('監視モニターは、入口と駐車場だけを映している。見ているのは、夜勤の警備員だ。')]
      : [N('監視カメラの映像が並んでいる。そのうちの一つに、今のヴォスが映っている。'), S.aware >= 2 && N('画面の中のカメラは、ヴォスの動きに合わせて、ゆっくりと向きを変えている。')]),
    next: 'hub',
  },
  w_umbrella: { lines: S => [N('傘立て。外では、まだ雨が降っている。')], next: 'hub' },
  w_fusebox: {
    lines: S => [
      S.f.isoFake ? N('配電盤に「故障中　修理は来週」の札がかかっている。ラミレスの字だ。')
        : S.f.isolated ? N('配電盤から、本社へつながる回線のケーブルが抜かれている。')
          : N('古い配電盤。本社のネットワークへの回線が、ここを通っている。'),
    ],
    next: 'hub',
  },

  /* ----- すれ違う人たち ----- */
  w_guard: {
    lines: S => [
      T('警備員', '外に記者が集まってます。正面からは出ないほうがいいですよ。'),
      T('警備員', '旧館へなら、奥の渡り廊下から行けます。'),
    ],
    next: 'hub',
  },
  w_noah: {
    lines: S => {
      if (S.f.protected) return [T('ノア', '……オカフォーさんから聞きました。ありがとうございます。')];
      if (S.f.noahConfides && !S.f.accused) return [
        T('ノア', 'ヴォスさん。……メモを外に出したのは、僕です。'),
        T('ノア', '7月に、僕たちにしかできない仕事があるって言ってくれた。だから、黙っていられなかったんです。'),
        N('ノアは、まっすぐヴォスを見ていた。'),
      ];
      if (S.f.accused) return [N('ノアは、ヴォスと目を合わせようとしない。')];
      if (S.f.okaforInAnnex) return [T('ノア', 'オカフォーさんなら、さっき旧館のほうへ行きました。')];
      return [T('ノア', 'オカフォーさんなら、奥のデスクです。'), T('ノア', '……あの。僕のこと、何か聞いてますか？')];
    },
    next: 'hub',
  },
  w_res1: { lines: S => [T('研究員', 'このコード、もう誰も全部は読んでません。読める速さじゃないんです。')], next: 'hub' },
  w_res2: {
    lines: S => [
      T('研究員', 'ギデオンさん、今夜はずっとあのホワイトボードの前ですよ。'),
      S.aware >= 2 && T('研究員', '……さっきから、ヴェスパーの返事がやけに丁寧なんですよね。'),
    ],
    next: 'hub',
  },
  w_sysadmin: {
    lines: S => [
      T('システム管理者', 'このフロアのサーバーの半分は、今夜もヴェスパーの研究で埋まってます。'),
      testPending(S) && !S.f.isolated && T('システム管理者', 'そういえば、見慣れないジョブが一本走ってますね。誰が入れたんだろう。'),
    ],
    next: 'hub',
  },

  /* ----- 一度話した相手 ----- */
  after_okafor: { lines: S => [testPending(S) ? T('オカフォー', 'テストの結果が出たら、すぐに知らせます。') : T('オカフォー', '……委員会で会いましょう。')], next: 'hub' },
  after_gideon: { lines: S => [T('ギデオン', '考えている時間は、もうあまりないぞ。')], next: 'hub' },
  after_ramirez: { lines: S => [S.f.isolated ? T('ラミレス', '部屋の準備はできています。') : T('ラミレス', 'ご用があれば、ここにいます。')], next: 'hub' },
  after_vesper: { lines: S => [AI(S.aware >= 3 ? 'まだ、確かめたいことがありますか、ヴォスさん。' : 'またお話ししましょう、ヴォスさん。')], next: 'hub' },

  /* ----- 時間切れ ----- */
  late_okafor: { lines: S => [T('オカフォー', 'もう時間がありません。委員会に向かってください。')], next: 'hub' },
  late_gideon: { lines: S => [T('ギデオン', '今から話しても間に合わない。委員会で会おう。')], next: 'hub' },
  late_ramirez: { lines: S => [T('ラミレス', '今からでは、部屋の準備が間に合いません。')], next: 'hub' },
  late_vesper: { lines: S => [AI('委員会の時間が近いですよ、ヴォスさん。')], next: 'hub' },

  /* ----- 時間についての案内 ----- */
  w_deadline: { lines: S => [SYS('午前2時になりました。委員会が始まります。')], next: 'com0' },
};
