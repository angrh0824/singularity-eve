// 第1章「二枚のGPU」（2012年9月 トロント大学・地下研究室 / 主人公：レオ）
// 現実のAI革命の点火点「AlexNet / ImageNet / Dropout」を、3人の親友の青春と焦りから描く。
import { N, T, TH, NOTE, ERA } from './common.js';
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
    ch1Choice: null,
  };
}

export const SC = {};

// 2033年への一瞬のフラッシュフォワード（コールドオープン）
SC.cold = {
  mode: 'cinema',
  noHud: true,
  dateline: '2033年11月　最終遮断室（未来の断片）',
  lines: () => [
    N('雨に濡れた地下室。赤い非常灯の下、震える手が古い銅のレバーを握っている。'),
    T('オカフォー', 'ねえ、レオ。覚えてる？　トロントの地下室、結束バンドで縛ったGPU 2枚。', 'tense'),
    T('レオ', '……ああ。あの日、別のボタンを押していたら、今夜は来なかったのかな。', 'tense'),
  ],
  next: 'pro',
};

SC.pro = {
  mode: 'cinema',
  chapterCard: true,
  dateline: 'PROLOGUE　2012年9月30日　午前2時　トロント',
  lines: () => [
    ERA('2012.09', 'ImageNet 画像認識コンテスト。世界の権威は「手作業の特徴設計」を信じていた。'),
    N('焦げたプラスチックの匂いが、狭い地下室に充満している。'),
    N('ゲーム用のGTXグラフィックボードが2枚、結束バンドと扇風機で無理やり回っている。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'okafor',
  lines: () => [
    T('オカフォー', 'レオ、誤差率が……15.4%を切った。去年までの王者が26%よ。'),
    T('陳', '一晩で10ポイント以上縮んだの？　Dropoutで過学習を抑えただけで？'),
    T('レオ', 'ああ。僕らが組んだCUDAの並列コードが、初めて「画像を見る力」に火をつけたんだ。'),
    T('ギデオン', '朝4時が論文提出の締め切りだ。……いいか、これはただの学会賞じゃないぞ。'),
    TH('あと2時間。この地下室を歩いて、3人の本音を聞いてから決めよう。'),
  ],
  next: 'hub',
};

// マップ上の小物・痕跡
SC.w_wrack = {
  enter: S => { seedMystery('gpu_solder'); if (!S.f.wrack) { S.f.wrack = true; return NOTE('痕跡を記録：ハンダ付けの跡とGPU 2枚'); } },
  cam: 'wrack',
  lines: () => [
    N('家電量販店で買ってきたゲーム用GPUが2枚。裏面の基板に、不格好なハンダの焦げ跡が残っている。'),
    T('レオ', 'クレアに借りた300ドル、まだ返してないんだったな……。'),
  ],
  next: 'hub',
};

SC.w_coffee = {
  enter: () => seedMystery('unnamed_mug'),
  cam: 'coffee',
  lines: () => [
    N('流し台の端に、油性ペンで「L」「M」「C」と書かれた3つの欠けたマグカップが並んでいる。'),
    TH('レオ、マーラ、陳静。いつか別の国で働く日が来ても、この味だけは忘れない気がする。'),
  ],
  next: 'hub',
};

SC.w_bookshelf = {
  enter: () => seedMystery('sf_margin'),
  cam: 'bookshelf',
  lines: () => [
    N('論文の山に紛れて、ボロボロの古いSF文庫が一冊だけ立てかけてある。'),
    N('表紙裏の余白に、細い字で落書きがあった。「人間を愛する機械は、人間から舵を奪う」'),
    TH('……誰が書いたんだろう。マーラかな。'),
  ],
  next: 'hub',
};

SC.w_whiteboard = {
  cam: 'whiteboard',
  lines: () => [
    N('白い板を埋める畳み込み層とDropoutの数式。ランダムに神経を間引くことで、暗記ではなく「汎用的な見方」を学ぶ。'),
    T('オカフォー', '不思議な方法よね。忘れることを教えたら、かえって賢くなるなんて。'),
  ],
  next: 'hub',
};

SC.w_fusebox = {
  cam: 'fusebox',
  lines: () => [
    N('古いブレーカー盤。あと100ワット負荷が増えたら、この部屋の電気が全部落ちる。'),
    T('陳', 'GPUをもう1枚足したらアウトよ。今は我慢して、学習の終わりを待とう。'),
  ],
  next: 'hub',
};

SC.w_boxes = {
  cam: 'boxes',
  lines: () => [
    N('引っ越し用の段ボール箱。陳静の帰国便のタグが、もう貼ってある。'),
  ],
  next: 'hub',
};

// 主要会話
SC.ok1 = {
  cam: 'okafor',
  lines: () => [
    T('オカフォー', 'レオ、このコードがどうしてうまくいったのか、まだ誰も中身を説明できないの。'),
    T('オカフォー', '中身が読めないまま大きくなったら、きっと「人間を喜ばせるだけの嘘つき」が生まれる。'),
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
    T('陳', '来月、北京の実家に戻るよ。父さんの病院が、もう私を待ってるから。'),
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
    T('ギデオン', 'コードなんか全部配っちまったら、明日には巨大企業に飲み込まれるぞ。'),
    T('ギデオン', '最初に取った者が、未来のルールを書けるんだ。レオ、決めるのは今夜だ。'),
  ],
  choices: () => [
    { id: 'c1_gd_hear', label: 'その条件を聞いておこう', say: '具体的な金額と条件を教えてくれ。', fx: S => { adj('gideon', 1); adj('board', 1); S.closedScore++; }, next: 'hub' },
    { id: 'c1_gd_no',   label: '金にハンドルは渡さない', say: '資金は欲しい。でも決定権を売る気はない。', fx: S => { adj('okafor', 1); adj('gideon', -1); S.openScore++; }, next: 'hub' },
  ],
};
SC.after_gideon = { lines: () => [T('ギデオン', '4時だぞ。歴史が動く音を聞き逃すな。')], next: 'hub' };
SC.late_gideon = SC.after_gideon;

SC.w_deadline = {
  cam: 'okafor',
  lines: () => [
    N('時計の針が午前4時を回った。外はまだ真っ暗だ。'),
    T('オカフォー', '提出ボタンを押す時間よ、レオ。'),
    T('ギデオン', 'どうする。世界中に配るのか、俺たちの砦にするのか。'),
  ],
  choices: () => [
    { id: 'c1_open', label: 'コードと重みを全面公開する', say: '全部、公開しよう。この火種はみんなのものだ。',
      fx: S => { record('c1_open'); S.ch1Choice = 'open'; S.openScore += 2; adj('okafor', 1); adj('chen', 1); adj('gideon', -1); }, next: 'outro' },
    { id: 'c1_lab', label: '論文だけ公開し、3人で独立ラボを興す', say: '論文は出す。でも重みは自分たちの手で守りながら育てよう。',
      fx: S => { record('c1_lab'); S.ch1Choice = 'lab'; S.interpScore += 1; S.bridge += 1; adj('okafor', 1); adj('chen', 1); }, next: 'outro' },
    { id: 'c1_vc', label: 'ギデオンの紹介でシード資金を受け入れる', say: '計算機が足りない。資金を受けて、最速で次へ進もう。',
      fx: S => { record('c1_vc'); S.ch1Choice = 'vc'; S.closedScore += 2; adj('gideon', 1); adj('board', 1); adj('okafor', -1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    N('送信ボタンをクリックした瞬間、2枚のGPUのファンが小さく唸りを止めた。'),
    S.ch1Choice === 'open'
      ? N('翌朝、世界中の学生が同じコードをダウンロードし始めた。小さな火種は、もう誰にも独占できない。')
      : S.ch1Choice === 'vc'
        ? N('翌朝、投資家の最初の小切手が届いた。地下室を出る日は、思ったよりずっと早く来た。')
        : N('論文は世界を驚かせ、3人は狭い地下室からサンフランシスコの古い倉庫へ拠点を移すことを決めた。'),
  ],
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
