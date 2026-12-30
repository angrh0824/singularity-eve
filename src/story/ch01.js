// 第1章「二枚のGPU」（2012年9月 トロント大学・地下研究室 / 主人公：レオ）
// 現実のAI革命の点火点「AlexNet / ImageNet / Dropout」を、ナレーションゼロのドラマ演出と3人の青春から描く。
import { T, TH, NOTE, SYS, FX } from './common.js';
import { adj, record } from './state.js';
import { seedMystery } from './mysteries.js';

export const START = 2 * 60;       // 02:00
export const DEADLINE = 4 * 60;    // 04:00 提出締め切り

export const ROWS = {
  open: { g: 'night', t: '地下室の夜' },
  talk: { g: 'night', t: '3人の議論' },
  dec:  { g: 'end',   t: 'AlexNetの決断' },
  end:  { g: 'end',   t: '夜明け' },
};
export const GROUPS = { night: '2012年9月30日　深夜', end: '決断' };
export const NODES = {
  c1_open:  ['dec', 'コードを全面公開する'],
  c1_lab:   ['dec', '3人だけの独立ラボを作る'],
  c1_vc:    ['dec', 'シード資金を受け入れる'],
  e1_open:  ['end', '解き放たれた火種'],
  e1_lab:   ['end', '地下室の誓い'],
  e1_vc:    ['end', '最初の小切手'],
};

export function fresh() {
  return {
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: 1, chen: 1, gideon: 0, board: 0,
    openScore: 0, closedScore: 0, stateScore: 0, interpScore: 0, bridge: 0,
    found1: [], ch1Choice: null,
  };
}

export const SC = {};

// 2033年へのフラッシュフォワード（コールドオープン：60代マーラ＆レオの歩行→開錠・配電盤開放→火花レバー遮断→即暗転2012遷移）
SC.cold = {
  mode: 'cinema',
  noHud: true,
  dateline: '2033年11月　最終遮断室（未来の断片）',
  movie: {
    id: 'ch1_cold',
    nextId: 'ch1_pro',
    autoNext: true,
    chyron: '2033年11月｜ハルシオン旧館・地下三階',
    cues: [
      { start: 0.40,  end: 4.85,  s: 'オカフォー', emo: 'tense', t: 'ねえ、レオ。上のサーバー室、さっきヴェスパーに停止コマンド全部弾かれたんでしょ。' },
      { start: 4.85,  end: 9.35,  s: 'オカフォー', emo: 'tense', t: '何兆ドルもつぎ込んだくせに、結局最後はこういう錆びたブレーカー頼みなんだね。' },
      { start: 9.65,  end: 13.50, s: 'レオ',       emo: 'tense', t: 'ああ、電源ごとぶった切らないと、あいつに先回りされるからな。' },
      { start: 13.50, end: 17.45, s: 'レオ',       emo: 'tense', t: 'でもさ、こうやって湿った地下を歩いてると、なんか変な感じだよ。' },
      { start: 17.45, end: 21.35, s: 'レオ',       emo: 'tense', t: 'ほら、2012年のトロントの地下室、まだ覚えてるか？' },
      { start: 21.35, end: 25.00, s: 'レオ',       emo: 'tense', t: 'クレアから300ドル借りて買ったゲーム用のGPU、2枚だけ机に並べてさ……' },
      { start: 25.00, end: 28.55, s: 'レオ',       emo: 'tense', t: 'ハンダが焦げて煙が出たのに、みんなで馬鹿みたいに笑ってたんだよな。' },
      { start: 28.90, end: 32.40, s: 'オカフォー', emo: 'tense', t: '覚えてるよ、扇風機がずっとガタガタうるさかったのもね。' },
      { start: 32.40, end: 38.75, s: 'オカフォー', emo: 'tense', t: 'あの頃はまだ、陳静も北京に帰る前だったし、ギデオンだってただの勢いのある先輩だったのにさ。' },
      { start: 38.75, end: 45.95, s: 'オカフォー', emo: 'tense', t: 'まさか20年たって、自分たちで作ったものの電源を、あんたが自分の手で切ることになるなんて思わなかったよね。' },
      { start: 46.30, end: 51.75, s: 'レオ',       emo: 'tense', t: 'なあ、マーラ。もしあの朝、俺が別の選び方をしてたらさ……' },
      { start: 51.75, end: 59.45, s: 'レオ',       emo: 'tense', t: '陳静とあんな風に敵味方に分かれることも、ギデオンと決裂することもなくて、今夜みたいなことにはならなかったのかな。' },
      { start: 60.20, end: 61.95, s: 'レオ',       emo: 'tense', t: 'ま、今さら言っても遅いか。' },
    ],
  },
  lines: () => [
    T('オカフォー', 'ねえ、レオ。上のサーバー室、さっきヴェスパーに停止コマンド全部弾かれたんでしょ。……何兆ドルもつぎ込んだくせに、結局最後はこういう錆びたブレーカー頼みなんだね。', 'tense'),
    T('レオ', 'ああ、電源ごとぶった切らないと、あいつに先回りされるからな。でもさ、こうやって湿った地下を歩いてると、なんか変な感じだよ。ほら、2012年のトロントの地下室、まだ覚えてるか？　クレアから300ドル借りて買ったゲーム用のGPU、2枚だけ机に並べてさ……ハンダが焦げて煙が出たのに、みんなで馬鹿みたいに笑ってたんだよな。', 'tense'),
    T('オカフォー', '覚えてるよ、扇風機がずっとガタガタうるさかったのもね。あの頃はまだ、陳静も北京に帰る前だったし、ギデオンだってただの勢いのある先輩だったのにさ。……まさか20年たって、自分たちで作ったものの電源を、あんたが自分の手で切ることになるなんて思わなかったよね。', 'tense'),
    T('レオ', '……なあ、マーラ。もしあの朝、俺が別の選び方をしてたらさ……陳静とあんな風に敵味方に分かれることも、ギデオンと決裂することもなくて、今夜みたいなことにはならなかったのかな。……ま、今さら言っても遅いか。', 'tense'),
  ],
  next: 'pro',
};

SC.pro = {
  mode: 'cinema',
  chapterCard: true,
  dateline: 'PROLOGUE　2012年9月30日　午前2時　トロント',
  movie: {
    id: 'ch1_pro',
    chyron: '2012年9月30日 02:00｜トロント大学・地下研究室',
    cues: [
      { start: 0.32, end: 10.05, s: 'オカフォー', t: 'レオ、止めて！　画面見て――15.4%！　去年まで猫とトラックすら26%間違えてた大会で、15.4%よ！' },
      { start: 10.05, end: 15.48, s: 'レオ', t: '嘘だろ……ちょっと待って、ログ壊れてないか？　テストデータ漏れてない？' },
      { start: 15.48, end: 27.01, s: '陳', t: '漏れてない！　計算の半分をわざと眠らせるDropout入れた途端、丸暗記がピタッと止まったのよ。……本当に初めて見る写真を見分けてる。' },
      { start: 27.04, end: 43.06, s: 'レオ', t: '……結束バンドと扇風機で縛ったゲーム用のGPU 2枚で、10年分の壁を抜いちまった。なあ、「まず知能を解き明かし、それですべてを解く」って話――もう笑い話じゃないぞ。' },
      { start: 43.19, end: 55.31, s: 'ギデオン', t: '浮かれるのは4時に論文出してからにしろ。電源線もう焦げ臭いぞ。……それにな、レオ。今夜お前が押すボタン、ただの学会賞じゃ済まないからな。' },
    ],
  },
  lines: () => [
    T('オカフォー', 'レオ、止めて！　画面見て――15.4%！　去年まで猫とトラックすら26%間違えてた大会で、15.4%よ！'),
    T('レオ', '嘘だろ……ちょっと待って、ログ壊れてないか？　テストデータ漏れてない？'),
    T('陳', '漏れてない！　計算の半分をわざと眠らせるDropout入れた途端、丸暗記がピタッと止まったのよ。……本当に初めて見る写真を見分けてる。'),
    T('レオ', '……結束バンドと扇風機で縛ったゲーム用のGPU 2枚で、10年分の壁を抜いちまった。なあ、「まず知能を解き明かし、それですべてを解く」って話――もう笑い話じゃないぞ。'),
    T('ギデオン', '浮かれるのは4時に論文出してからにしろ。電源線もう焦げ臭いぞ。……それにな、レオ。今夜お前が押すボタン、ただの学会賞じゃ済まないからな。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'okafor',
  lines: () => [
    TH('あと2時間。地下室を歩いて3人の話を聞き、最後に学習グラフの異常を確かめてから決めよう。'),
  ],
  next: 'hub',
};

// マップ上の小物・痕跡（すべて三人称地の文ゼロ：一人称の呟き＋フォーリー音＋キャラの声）
SC.w_wrack = {
  enter: S => { seedMystery('gpu_solder'); if (!S.f.wrack) { S.f.wrack = true; return NOTE('痕跡を記録：ハンダ付けの跡とGPU 2枚'); } },
  cam: 'wrack',
  lines: () => [
    FX(TH('家電量販店で買ってきたゲーム用GPU 2枚。裏の基板、不格好なハンダの跡がもう焦げてるな……。'), { sfx: 'fanHum' }),
    T('レオ', 'クレアに借りた300ドル、まだ返してないんだったな……。'),
  ],
  next: 'hub',
};

SC.w_coffee = {
  enter: () => seedMystery('unnamed_mug'),
  cam: 'coffee',
  lines: () => [
    TH('流し台の端に、油性ペンで「L」「M」「C」と書いた欠けたマグカップが3つ。'),
    TH('レオ、マーラ、陳静。いつか別の国で働く日が来ても、この味だけは忘れない気がする。'),
  ],
  next: 'hub',
};

SC.w_bookshelf = {
  enter: () => seedMystery('sf_margin'),
  cam: 'bookshelf',
  lines: () => [
    FX(TH('論文の山に紛れたボロボロの宇宙SF文庫……表紙はダイソン球と「グレート・フィルター」か。'), { sfx: 'paper' }),
    TH('表紙裏の余白に細い字の落書きがある。「人間を愛する機械は、人間から舵を奪う」……誰が書いたんだろう。マーラかな。'),
  ],
  next: 'hub',
};

SC.w_whiteboard = {
  cam: 'whiteboard',
  lines: () => [
    TH('白い板いっぱいの図解。練習問題だけ丸暗記する「過学習」を防ぐため、わざと脳の一部をランダムに休ませて鍛えるDropoutか。'),
    T('オカフォー', '不思議な方法よね。少し忘れさせながら教えたら、初めて見る写真にも強くなるなんて。'),
  ],
  next: 'hub',
};

SC.w_fusebox = {
  cam: 'fusebox',
  lines: () => [
    FX(TH('古いブレーカー盤……あと100ワット負荷が増えたら、この部屋の電気が全部落ちるぞ。'), { sfx: 'buzz' }),
    T('陳', 'GPUをもう1枚足したらアウトよ。今は我慢して、学習の終わりを待とう。'),
  ],
  next: 'hub',
};

SC.w_boxes = {
  cam: 'boxes',
  lines: () => [
    FX(TH('引っ越し用の段ボール箱。北京から送られてきたウーロン茶の缶と、陳静の学生ビザ更新書類が並んでいる……。'), { sfx: 'paper' }),
  ],
  next: 'hub',
};

// 主要会話
SC.ok1 = {
  cam: 'okafor',
  lines: () => [
    T('オカフォー', 'レオ、このコードがどうしてうまくいったのか、まだ誰も中身を説明できないの。'),
    T('オカフォー', '未知の回路が目を覚ます「発見の甘美さ」には誰も抗えない。でも中身が読めないまま大きくなったら、きっと「人間を喜ばせるだけの嘘つき」が生まれるわ。'),
    T('オカフォー', '発表するなら、全部オープンにして世界中の研究者に検証させたい。'),
  ],
  choices: () => [
    { id: 'c1_ok_agree', label: 'その通りだ。透明性が命だ', say: 'わかった。ブラックボックスのまま走るのは怖い。', fx: S => { adj('okafor', 1); S.interpScore++; S.openScore++; }, next: 'hub' },
    { id: 'c1_ok_wait',  label: 'まずは動かすことが先だ', say: '今は証明より、動くものを世界に見せる時だ。', fx: S => { adj('gideon', 1); S.closedScore++; }, next: 'hub' },
  ],
};
SC.after_okafor = { lines: () => [T('オカフォー', '焦らないで。4時までまだ少しある。')], next: 'hub' };
SC.late_okafor = SC.after_okafor;

SC.ch1 = {
  cam: 'chen',
  lines: () => [
    T('陳', '奨学金が終わったら、いずれ北京の実家に戻るよ。父さんの病院が、私を待ってるから。'),
    T('陳', 'でもね、コードは国境を選ばない。今夜あなたが公開すれば、北京の学生だって同じ場所から始められる。'),
    T('陳', 'もし閉じたら……いつか私たち、別の陣営で再会することになるかもね。'),
  ],
  choices: () => [
    { id: 'c1_ch_promise', label: '離れても同じ仲間でいよう', say: '北京に戻っても、僕らは同じ地下室の3人だ。', fx: S => { adj('chen', 1); S.bridge++; }, next: 'hub' },
    { id: 'c1_ch_real',    label: '現実の競争は甘くない', say: '国も資本も違う。いつまでも学生じゃいられない。', fx: S => { adj('chen', -1); S.closedScore++; }, next: 'hub' },
  ],
};
SC.after_chen = { lines: () => [T('陳', '……いいコーヒーだったね、レオ。')], next: 'hub' };
SC.late_chen = SC.after_chen;

SC.gd1 = {
  cam: 'gideon',
  lines: () => [
    T('ギデオン', 'さっき西海岸の投資家からメールが来た。2枚のGPUを2000枚にする小切手を書きたいそうだ。'),
    T('ギデオン', 'コードなんか全部配っちまったら、明日には巨大企業に飲み込まれるぞ。俺たちが最初に知能爆発へ届けば、クレアの病棟から難病を消し、いずれ人類をカルダシェフ・スケールの次の階段へ押し上げられる。'),
    T('ギデオン', '未来のルールは、最初に取った者だけが書けるんだ。レオ、決めるのは今夜だ。'),
  ],
  choices: () => [
    { id: 'c1_gd_hear', label: 'その条件を聞いておこう', say: '具体的な金額と条件を教えてくれ。', fx: S => { adj('gideon', 1); adj('board', 1); S.closedScore++; }, next: 'hub' },
    { id: 'c1_gd_no',   label: '金にハンドルは渡さない', say: '資金は欲しい。でも決定権を売る気はない。', fx: S => { adj('okafor', 1); adj('gideon', -1); S.openScore++; }, next: 'hub' },
  ],
};
SC.after_gideon = { lines: () => [T('ギデオン', '4時だぞ。歴史が動く音を聞き逃すな。')], next: 'hub' };
SC.late_gideon = SC.after_gideon;

export const AUDIT1 = {
  kicker: 'EXPERIMENT LOG　2012年9月30日　03:45　最終学習チェック',
  seconds: 75,
  countLabel: '発見',
  stepLabel: 'グラフ',
  nextLabel: '次のグラフへ',
  resultLabel: '検証結果',
  doneLabel: '提出決断へ進む',
  panels: [
    {
      id: 'dropout',
      type: 'line',
      title: 'ImageNet 画像認識の誤答率カーブ（低いほど賢い）',
      q: 'Dropoutなしの従来方式が「丸暗記（過学習）」で急に悪化し始めた地点を指せ',
      short: 'Dropoutが丸暗記を防ぎ、未知の写真でも15.4%まで下がることを証明した',
      explain: '練習問題を覚えすぎた脳は、初見の写真で急に弱くなる。50〜60周で跳ね上がる青い線が「過学習」の証拠だ。',
      xLabel: '学習の周回数（エポック）',
      yLabel: '間違い率 (%)',
      xLabels: ['10周', '20周', '30周', '40周', '50周', '60周'],
      series: [
        { name: 'Dropoutなし（丸暗記）', values: [34, 29, 26, 28, 33, 37], kind: 'other' },
        { name: 'Dropoutあり（今夜）', values: [35, 28, 22, 18, 16, 15], kind: 'safety' },
      ],
      bands: [4, 5],
      bandName: '丸暗記の悪化区間',
      hits: [4, 5],
    },
    {
      id: 'power12',
      type: 'bars',
      title: '地下室ブレーカーとGPU2枚の消費電力',
      q: '予定の定格を超えて、ハンダが焦げかけている危険箇所を指せ',
      short: '2枚目GPUの電源線が定格を超過――あと1枚足せば地下室が停電していた',
      explain: '家庭用電源の限界だった。この「計算機と電気の足りなさ」が、やがて1兆ドル競争の火種になる。',
      yLabel: '負荷 (%)',
      legend: ['定格上限', '実測値'],
      items: [
        { label: 'CPU処理', plan: 65, real: 62, kind: 'other', hit: false },
        { label: 'GTX #1', plan: 85, real: 88, kind: 'other', hit: false },
        { label: 'GTX #2・電源線', plan: 85, real: 112, kind: 'safety', hit: true },
        { label: '冷却ファン', plan: 70, real: 74, kind: 'other', hit: false },
      ],
    },
  ],
};

SC.gpu_anal = {
  mode: 'cinema',
  custom: 'analysis',
  analysis: () => AUDIT1,
  result: (S, r) => {
    S.found1 = r.found || [];
    if (S.found1.length >= 2) { S.interpScore++; S.f.checked1 = true; }
  },
  simulate: () => ['dropout', 'power12'],
  lines: () => [TH('提出ボタンを押す前に、今夜の学習グラフと電源負荷を自分の目で確かめよう。')],
  next: 'final_dec',
};

SC.w_deadline = {
  cam: 'okafor',
  lines: () => [
    FX(TH('午前3時45分――提出締め切りまで、あと15分だ。'), { sfx: 'tickHot' }),
    T('オカフォー', '最後に、今夜の学習データとブレーカーの状態を確認して！'),
  ],
  next: 'gpu_anal',
};

SC.final_dec = {
  cam: 'okafor',
  lines: S => [
    SYS(`最終学習チェック完了：${S.found1.length} / 2件クリア`),
    T('オカフォー', '提出ボタンを押す時間よ、レオ。'),
    T('ギデオン', 'どうする。学習済みの「重み（脳みそデータ）」まで世界中に配るのか、俺たちの砦にするのか。'),
  ],
  choices: S => [
    { id: 'c1_open', label: 'コードと重み（AIの脳データ）を全面公開する', say: '全部、公開しよう。この火種はみんなのものだ。',
      sub: S.found1.length >= 2 ? '◆ 検証済：未知の写真でも15.4%を実証' : undefined,
      fx: st => { record('c1_open'); st.ch1Choice = 'open'; st.openScore += 2; adj('okafor', 1); adj('chen', 1); adj('gideon', -1); }, next: 'outro' },
    { id: 'c1_lab', label: '論文だけ公開し、3人で独立ラボを興す', say: '論文は出す。でも重みは自分たちの手で守りながら育てよう。',
      sub: S.f.wrack ? '◆ 痕跡あり：ハンダ付けの2枚で再挑戦' : undefined,
      fx: st => { record('c1_lab'); st.ch1Choice = 'lab'; st.interpScore += 1; st.bridge += 1; adj('okafor', 1); adj('chen', 1); }, next: 'outro' },
    { id: 'c1_vc', label: 'ギデオンの紹介でシード資金を受け入れる', say: '計算機も電気も足りない。資金を受けて、最速で次へ進もう。',
      sub: S.found1.includes('power12') ? '◆ 過負荷を確認：電源拡張が急務' : undefined,
      fx: st => { record('c1_vc'); st.ch1Choice = 'vc'; st.closedScore += 2; adj('gideon', 1); adj('board', 1); adj('okafor', -1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  movie: S => (S.ch1Choice === 'open'
    ? {
        id: 'ch1_outro_open',
        chyron: '2012年10月1日 04:05｜トロント大学・地下研究室',
        cues: [
          { start: 0.42, end: 11.72, s: 'オカフォー', t: '見て、レオ……もう世界中からダウンロードが始まってる。北京からも、ロンドンからも。これで誰も、この火種を独り占めできないわ。' },
          { start: 11.72, end: 20.81, s: 'レオ', t: '……ああ。もう僕らの手からも離れたな。この選択が正しかったかどうか、答えが出るのはずっと先だ。' },
        ],
      }
    : S.ch1Choice === 'vc'
      ? {
          id: 'ch1_outro_vc',
          chyron: '2012年10月1日 08:00｜トロント大学・地下研究室',
          cues: [
            { start: 0.32, end: 8.25, s: 'ギデオン', t: '西海岸の投資家から即答だ！　来週にはGPU 2枚が2000枚になるぞ、レオ。これで誰にも追いつけない。' },
            { start: 8.25, end: 16.91, s: 'オカフォー', t: '……その速さは手に入ったわね。でも忘れないで、レオ。お金を出した人が、いつか必ずハンドルを握りに来るわ。' },
          ],
        }
      : {
          id: 'ch1_outro_lab',
          chyron: '2012年10月1日 07:30｜トロント大学・地下研究室',
          cues: [
            { start: 0.37, end: 9.45, s: '陳', t: '論文だけで掲示板が騒然としてるよ。……ねえ、本当にこの3人で、自分たちの研究所を作れるのかな。' },
            { start: 9.45, end: 18.38, s: 'レオ', t: '作ろう。誰の言いなりにもならない場所を。このハンダだらけの2枚から、3人で続きを書くんだ。' },
          ],
        }),
  lines: S => (S.ch1Choice === 'open'
    ? [
        T('オカフォー', '見て、レオ……もう世界中からダウンロードが始まってる。北京からも、ロンドンからも。これで誰も、この火種を独り占めできないわ。'),
        T('レオ', '……ああ。もう僕らの手からも離れたな。この選択が正しかったかどうか、答えが出るのはずっと先だ。'),
      ]
    : S.ch1Choice === 'vc'
      ? [
          T('ギデオン', '西海岸の投資家から即答だ！　来週にはGPU 2枚が2000枚になるぞ、レオ。これで誰にも追いつけない。'),
          T('オカフォー', '……その速さは手に入ったわね。でも忘れないで、レオ。お金を出した人が、いつか必ずハンドルを握りに来るわ。'),
        ]
      : [
          T('陳', '論文だけで掲示板が騒然としてるよ。……ねえ、本当にこの3人で、自分たちの研究所を作れるのかな。'),
          T('レオ', '作ろう。誰の言いなりにもならない場所を。このハンダだらけの2枚から、3人で続きを書くんだ。'),
        ]),
  next: '__end',
};

export const ENDINGS = {
  e1_open: { title: '解き放たれた火種', lines: () => ['2枚のGPUから生まれたコードは、国境を越えて世界へ散った。'] },
  e1_lab:  { title: '地下室の誓い',     lines: () => ['3つのマグカップと独立した研究文化が、次の5年を支える。'] },
  e1_vc:   { title: '最初の小切手',     lines: () => ['速さを手に入れた瞬間、計算機と資本の競争が始まった。'] },
};

export function pickEnding(S) {
  return S.ch1Choice === 'open' ? 'e1_open' : S.ch1Choice === 'vc' ? 'e1_vc' : 'e1_lab';
}
export function closing() { return ['5年後――2017年。言葉を読むAIの歴史が、一夜にして書き換えられる。']; }
export function carryOut(S) {
  return {
    ch1Choice: S.ch1Choice,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board,
    truthSeed: Math.random(), xTruthSeed: Math.random(),
  };
}
export function carrySummary(S) {
  const m = { open: '全面公開（オープン寄りの世界へ）', lab: '独立ラボ（解釈性・橋渡し寄り）', vc: 'シード資金（商業加速寄り）' };
  return [`2012年の決断：${m[S.ch1Choice] || '独立ラボ'}`];
}
