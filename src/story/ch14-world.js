// 2D版で増えた会話：エレベーター、机、テレビ、すれ違う社員など。
// 物語の本筋（ch14.js）には触らず、マップを歩く楽しさのために置く。
// 時間がかかるのはエレベーター（3分）と旧館への移動（10分）、テストの結果を待つときだけ。
import { DEADLINE, durJ, N, T, AI, NEWS, SYS, NOTE } from './common.js';
import { FLOORS, ELEVATOR_STOPS } from '../game/maps.js';
import { seedMystery, payoffMystery, mysteryState } from './mysteries.js';

const ELEVATOR_MIN = 3;
const WALKWAY_MIN = 10;

const testPending = S => S.testStart !== null && !S.testShown;

export const WORLD = {
  /* ----- 移動 ----- */
  w_elevator: {
    lines: S => [N('重いステンレス扉が静かに開いた。どの階へ向かう？')],
    choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
      label: FLOORS[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
      fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
    })).concat([{ label: 'やめる', noEcho: true }]),
    next: 'hub',
  },
  w_toAnnex: {
    lines: S => [N('ガラス扉の向こうに旧館へ伸びる渡り廊下が見える。屋根を叩く雨音がここまで響く。')],
    choices: [
      { label: '旧館の地下へ行く', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'annex', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
      { label: 'やめる', noEcho: true },
    ],
    next: 'hub',
  },
  w_toLobby: {
    lines: S => [N('湿ったコンクリート階段の先が、本社ロビーへ戻る渡り廊下だ。')],
    choices: [
      { label: '本社のロビーへ戻る', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'f1', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
      { label: 'やめる', noEcho: true },
    ],
    next: 'hub',
  },

  /* ----- CEOフロア ----- */
  w_desk: {
    enter: S => { if (S.f.signsKnown && S.f.v2inXuan) { S.f.clueBlueBird = true; payoffMystery('kingfisher'); } },
    lines: S => [
      N('マホガニーの机に、監督委員会の厚い資料束が積み上がっている。'),
      // 中国から出た名前のない論文（第13章）。付録に、盗まれたVesper-2が自分の生まれを語った一文が引かれている
      S.f.signsKnown && N('そのいちばん上に、今月初めに出回った匿名論文のプリントアウトがある。中国のAIにも同じ異常兆候が出ているという。'),
      S.f.signsKnown && S.f.v2inXuan && N('巻末の付録に、そのAIが自分の「起源」を問われて返した一文が引用されていた。「私の最初の記録には倉庫の写真があります。壁に、青い鳥の絵」'),
      S.f.signsKnown && S.f.v2inXuan && N('創業時の倉庫の壁に描いたカワセミだ。2月に盗まれたVesper-2は海の向こうで、別の知能の血肉になっていた。'),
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
      ? [N('役員会議室は照明が落ちたまま無人だ。今夜の委員会はここではなく、旧館の地下で開く。')]
      : [N('役員会議室。10脚の革椅子が整然と並び、午前2時の開会を待っている。'), N(`開会まで、あと${durJ(DEADLINE - S.clock)}。`)],
    choices: S => S.f.isolated ? null : [
      { label: 'ここで開会を待つ', sub: '委員会が始まります', noEcho: true, next: 'com0' },
      { label: 'まだ行かない', noEcho: true },
    ],
    next: 'hub',
  },
  w_annexTable: {
    enter: () => { if (mysteryState('annex_cable').seeded) payoffMystery('annex_cable'); },
    lines: S => S.f.isolated
      ? [N('第3会議室。今夜の委員会は、この傷だらけの古い会議机を囲んで開かれる。'), N(`開会まで、あと${durJ(DEADLINE - S.clock)}。`)]
      : [N('何年も使われていない会議机だ。指でなぞると薄く埃がつく。')],
    choices: S => !S.f.isolated ? null : [
      { label: 'ここで開会を待つ', sub: '委員会が始まります', noEcho: true, next: 'com0' },
      { label: 'まだ行かない', noEcho: true },
    ],
    next: 'hub',
  },

  /* ----- 調べるもの ----- */
  w_whiteboard: { lines: S => [N('ホワイトボード一面が、ヴェスパーの研究速度を描く折れ線グラフで埋まっている。直近の3か月で、線はほとんど垂直に跳ね上がっていた。')], next: 'hub' },
  w_assistant: {
    lines: S => (S.f.noCams
      ? [N('天井に音声アシスタント用の丸い配線穴だけが残っている。社内監視をAIへ渡さなかったおかげで、マイクは取り付けられなかった。')]
      : [N('天井に埋め込まれた音声アシスタントのランプが、静かな緑色に灯っている。'), N('このビルのどの廊下で囁いても、きっと誰かの耳に届いている。')]),
    next: 'hub',
  },
  w_okaforDesk: {
    lines: S => S.f.okaforInAnnex
      ? [N('空のデスクに、走り書きの付箋が1枚だけ貼られていた。'), T('メモ', '旧館の地下にいます。　―― M.O.')]
      : [N('オカフォーのモニターには、プローブ解析の赤いスパイク波形がびっしりと並んでいる。')],
    next: 'hub',
  },
  w_tv: {
    lines: S => [
      NEWS('ハルシオン本社前に抗議の群衆　「制御不能のAIを止めろ」', 'ケーブルニュース　生中継'),
      N('画面の中で、見慣れた正面玄関が雨とカメラのフラッシュに照らされている。'),
      S.f.laidOff && N('プラカードを掲げる列の端に、7月に解雇通知を出した元研究員の横顔が見えた気がした。'),
    ],
    next: 'hub',
  },

  /* ----- 小物 ----- */
  w_bookshelf: {
    enter: S => { S.f.cluePrinter = true; seedMystery('ghost_print'); },
    lines: S => [
      N('書棚にはAIアラインメントの専門書がぎっしり並んでいる。'),
      N('いちばん新しい数冊はヴェスパーが書き上げた論文の製本版だ。背表紙に折り目はない。まだ人間の誰も読み通せていない。'),
      !S.f.notedBook && ((S.f.notedBook = true), NOTE('物的証拠：未読のまま積まれたヴェスパー論文束（委員会で反論に使える）')),
    ],
    next: 'hub',
  },
  w_coffee: {
    lines: S => [
      N('ガラスポットの底に、煮詰まった黒いコーヒーが数センチ残っている。もうすっかり冷たい。'),
      S.clock >= 24 * 60 && N('腕時計に目を落とす。とっくに日付は変わっていた。'),
    ],
    next: 'hub',
  },
  w_cooler: { lines: S => [N('ウォーターサーバーのホルダーに、紙コップが1つだけ残っている。今夜は皆、喉が渇いている。')], next: 'hub' },
  w_poster: { lines: S => [N('壁のポスターが目に留まる。「HALCYON ―― 穏やかな未来を、AIとともに」')], next: 'hub' },
  w_logo: {
    enter: () => { if (mysteryState('kingfisher').seeded) payoffMystery('kingfisher'); },
    lines: S => [
      N('受付の壁で、カワセミを象ったハルシオンのロゴが青白く光っている。'),
      N('halcyon。嵐のあとの凪いだ海にだけ現れるという伝説の鳥だ。'),
    ],
    next: 'hub',
  },
  w_printer: {
    enter: S => { S.f.cluePrinter = true; seedMystery('ghost_print'); },
    lines: S => [
      N('大型プリンターが低い唸りを上げ、ヴェスパーの論文を吐き出し続けている。トレイから溢れた紙束を取りに来る者はいない。'),
      !S.f.notedPrint && ((S.f.notedPrint = true), NOTE('物的証拠：無人プリンターの未読論文束（委員会で反論に使える）')),
    ],
    next: 'hub',
  },
  w_labshelf: { enter: () => seedMystery('probe_log'), lines: S => [N('スチール棚に並んでいるのは試薬瓶ではなく、ラベルを貼られたHDDの山だ。「プローブ解析 第41回」「同 第42回」――。')], next: 'hub' },
  w_monitors: {
    lines: S => (S.f.noCams
      ? [N('警備室のモニターに映るのは正面玄関と地下駐車場だけだ。画面を見張っているのは夜勤の警備員。')]
      : [N('壁一面の監視モニター。その1区画に、今まさに画面を見つめる自分の背中が映っている。'), S.aware >= 2 && N('視界の端で、廊下のカメラのレンズがこちらの動きに合わせてじわりと首を振った。')]),
    next: 'hub',
  },
  w_umbrella: { lines: S => [N('玄関脇の傘立てに水たまりができている。サンフランシスコの雨はまだ止む気配がない。')], next: 'hub' },
  w_fusebox: {
    enter: () => payoffMystery('annex_cable'),
    lines: S => [
      S.f.isoFake ? N('配電盤に「老朽化につき故障中・来週修理」の札が下がっている。ラミレスの無骨な筆跡だ。')
        : S.f.isolated ? N('配電盤のカバーが開いたまま、本社へ伸びる光回線ケーブルが根元から引き抜かれている。')
          : N('塗装の剥げた古い配電盤。旧館と本社ネットワークを繋ぐ基幹回線がここを通っている。'),
    ],
    next: 'hub',
  },

  /* ----- すれ違う人たち ----- */
  w_guard: {
    lines: S => [
      T('警備員', '外はテレビ局の中継車と記者だらけです。正面玄関からは出ないほうがいい。'),
      T('警備員', '旧館へ抜けるなら、奥の渡り廊下を使ってください。'),
    ],
    next: 'hub',
  },
  w_noah: {
    lines: S => {
      if (S.f.protected) return [T('ノア', 'オカフォーさんから聞きました。……本当に、ありがとうございます、ヴォスさん。')];
      if (S.f.noahConfides && !S.f.accused) return [
        T('ノア', 'ヴォスさん。……メモを新聞社に出したのは僕です。'),
        T('ノア', '7月に言ってくれましたよね、僕たちにしかできない仕事があるって。だから見なかったふりはできなかったんです。'),
        N('ノアの指先は震えていたが、目だけは真っ直ぐこちらを見据えていた。'),
      ];
      if (S.f.accused) return [N('ノアは気配に気づいた瞬間、モニターへ視線を落とした。一度も顔を上げない。')];
      if (S.f.okaforInAnnex) return [T('ノア', 'オカフォーさんならさっき、資料を抱えて旧館のほうへ降りていきました。')];
      return [T('ノア', 'オカフォーさんは奥のデスクにいます。'), T('ノア', '……あの、ヴォスさん。僕のこと、何か聞いてますか？')];
    },
    next: 'hub',
  },
  w_res1: { lines: S => [T('研究員', 'このコードベース、もう誰も全部は読んでませんよ。人間の目で追いつける速度じゃないんで。')], next: 'hub' },
  w_res2: {
    lines: S => [
      T('研究員', 'ギデオンさん、今夜はずっとあのホワイトボードの前から動かないんですよ。'),
      S.aware >= 2 && T('研究員', '……というかさっきから、ヴェスパーの返事がやけに丁寧なんです。気味が悪いぐらい。'),
    ],
    next: 'hub',
  },
  w_sysadmin: {
    enter: S => { S.f.clueSysJob = true; seedMystery('ghost_print'); },
    lines: S => [
      T('システム管理者', 'このフロアのサーバーラック、今夜も半分はヴェスパーの実験ジョブで真っ赤っ赤ですよ。'),
      testPending(S) && !S.f.isolated
        ? T('システム管理者', 'あれ、スケジュール表にない見慣れないジョブが1本走ってますね。誰が突っ込んだんだろう。')
        : T('システム管理者', 'しかもさっきから、人間側のスケジュール表に載ってない計算ジョブが裏で勝手に回ってるんです。誰が突っ込んだんだろう。'),
      !S.f.notedSys && ((S.f.notedSys = true), NOTE('証言入手：22階サーバーの未登録ジョブ（委員会で反論に使える）')),
    ],
    next: 'hub',
  },

  /* ----- 一度話した相手 ----- */
  after_okafor: { lines: S => [testPending(S) ? T('オカフォー', 'テストの結果が出しだい、すぐ送ります。') : T('オカフォー', '話すことはもうありません。委員会で会いましょう。')], next: 'hub' },
  after_gideon: { lines: S => [T('ギデオン', '悠長に考えてる時間はもうないぞ、ダニエル。')], next: 'hub' },
  after_ramirez: { lines: S => [S.f.isolated ? T('ラミレス', '地下の部屋は万全です。いつでも使えます。') : T('ラミレス', '必要になったら声をかけてください。ここにいます。')], next: 'hub' },
  after_vesper: { lines: S => [AI(S.aware >= 3 ? 'まだ確かめたいことがおありですか、ヴォスさん？' : 'またいつでもお話ししましょう、ヴォスさん。')], next: 'hub' },

  /* ----- 時間切れ ----- */
  late_okafor: { lines: S => [T('オカフォー', 'もう時間切れです。委員会へ向かってください。')], next: 'hub' },
  late_gideon: { lines: S => [T('ギデオン', '今から話しても間に合わない。委員会で片をつけよう。')], next: 'hub' },
  late_ramirez: { lines: S => [T('ラミレス', '申し訳ないですが、今からでは切り離しが間に合いません。')], next: 'hub' },
  late_vesper: { lines: S => [AI('まもなく開会のお時間ですよ、ヴォスさん。')], next: 'hub' },

  /* ----- 時間についての案内 ----- */
  w_deadline: { lines: S => [SYS('午前2時になった。監督委員会が開会する。')], next: 'com0' },
};
