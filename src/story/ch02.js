// 第2章「注意こそすべて」（2017年5月 ハルシオン旧倉庫 / 主人公：オカフォー）
// RNNの逐次処理を捨てた「Attention Is All You Need / Transformer」誕生の夜と、陳静の帰国前夜。
import { N, T, TH, ERA } from './common.js';
import { adj, record } from './state.js';
import { seedMystery } from './mysteries.js';

export const START = 22 * 60;
export const DEADLINE = 24 * 60;

export const ROWS = {
  talk: { g: 'night', t: '2017年・旧倉庫' },
  dec:  { g: 'end',   t: 'Transformerの公開' },
  end:  { g: 'end',   t: '別れの朝' },
};
export const GROUPS = { night: '2017年5月18日　夜', end: '決断' };
export const NODES = {
  c2_arxiv:   ['dec', 'Transformerを完全公開する'],
  c2_prop:    ['dec', '高速カーネルを非公開にする'],
  c2_charter: ['dec', '安全拒否権の憲章付きで公開する'],
  e2_arxiv:   ['end', '全人類の共通設計図'],
  e2_prop:    ['end', '閉ざされた先頭走者'],
  e2_charter: ['end', '紙に刻んだ拒否権'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    ch1Choice: c.ch1Choice || 'lab', ch2Choice: null,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2017年5月　サンフランシスコ旧倉庫',
  lines: S => [
    ERA('2017.05', '昔のAI（RNN）は1文字ずつ左から順に読むため遅く、長い文章の最初を忘れてしまう壁にぶつかっていた。'),
    S.ch1Choice === 'open'
      ? N('2012年にレオがコードを全開放してから5年。世界中の研究室が驚く速さで追いつき、ハルシオンの優位はもう薄皮一枚だった。')
      : S.ch1Choice === 'vc'
        ? N('2012年のシード資金のおかげで旧倉庫のラックは増えた。その代わり投資家の監視が、毎月のように「独占できる技術」を催促している。')
        : N('5年間の独立研究は自由だったが、計算資源はいつも綱渡りだった。だからこそ今夜の一手が、3人の命運を決める。'),
    N('深夜の倉庫。レンガの壁に誰かが週末に塗った青いカワセミが、少しペンキをはみ出させて笑っている。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'whiteboard',
  lines: () => [
    T('オカフォー', 'ねえ、もう一文字ずつ順番に読むのはやめよう。'),
    T('レオ', '全部の単語を、同時に互いに見合わせる？　……それって、並列計算できるってことか。'),
    T('陳', 'Self-Attention……ページ全体の単語を一瞬で見比べる設計図ね。これならGPUを1万枚並べた分だけ、そのまま賢くなる。'),
    TH('arXivへの投稿まであと2時間。倉庫のレオやギデオン、屋上の陳と話してから決めよう。'),
  ],
  next: 'hub',
};

SC.w_logo = {
  enter: S => { S.f.logo = true; seedMystery('kingfisher_paint'); },
  cam: 'logo',
  lines: () => [
    N('レンガの壁に直描きされた青いカワセミ。くちばしの先だけ少し青がはみ出している。'),
    TH('先週、陳が帰国前の記念にってペンキだらけの手で塗っていた。「絶対塗り直さないでよね」って笑ってたっけ。'),
  ],
  next: 'hub',
};

SC.w_whiteboard = {
  enter: () => seedMystery('attention_head'),
  cam: 'whiteboard',
  lines: () => [
    N('RNNの矢印が赤い線でぐしゃぐしゃに消され、代わりに全単語を結ぶ放射状の図――Transformerが描かれている。'),
    T('オカフォー', '7番目のヘッドだけ、いつも文末の「本当に？」みたいな言葉に目を光らせてるわ。'),
  ],
  next: 'hub',
};

SC.w_bookshelf = {
  enter: () => seedMystery('first_whiteboard_line'),
  cam: 'bookshelf',
  lines: () => [
    N('隅のメモ帳に、誰かが最初に書いた1行がそのまま残っていた。'),
    N('「Why do we build this?」――なぜ、私たちはこれを作るのか。'),
  ],
  next: 'hub',
};

SC.w_stairs = {
  lines: () => [N('屋上へ続く鉄の階段。春の海風とともに、陳が待つ足音が聞こえる。')],
  choices: [{ label: '屋上へ出る', fx: S => { S.travel = { to: 'roof17', arrive: 'stairs' }; }, next: 'hub' }, { label: '今はやめる', next: 'hub' }],
};
SC.w_stairsDown = {
  lines: () => [N('倉庫の中へ戻る階段。')],
  choices: [{ label: '1階へ戻る', fx: S => { S.travel = { to: 'wh17', arrive: 'start' }; }, next: 'hub' }, { label: 'もう少しいる', next: 'hub' }],
};
SC.w_bench = {
  cam: 'bench',
  lines: () => [N('夜風に揺れる街の明かり。5年前の地下室が、もう遠い昔に思える。')],
  next: 'hub',
};

SC.le1 = {
  cam: 'leo',
  lines: S => [
    S.ch1Choice === 'open'
      ? T('レオ', '2012年に全部配ったおかげで、北京も欧州ももうすぐ後ろまで来た。……それでも、僕はまた同じくらいオープンでいたい。')
      : S.ch1Choice === 'vc'
        ? T('レオ', '出資者からは「特許で固めろ」って毎日メールが来る。……でも、こんな美しい式を箱に閉じ込めていいのか迷ってるんだ。')
        : T('レオ', '5年間、3人だけで守ってきた独立ラボだ。今夜これを公開したら、半年で世界中の巨大資本が群がってくるぞ。'),
    T('レオ', 'でも、僕らが隠しても誰かが2年後に思いつく。なら歴史の最初に名前を刻みたいんだ。'),
  ],
  choices: () => [
    { id: 'c2_le_charter', label: '安全拒否権の約束を付けよう', say: '公開しましょう。ただし、危険な時に誰でも止められる約束を紙に残すの。', fx: S => { S.interpScore++; adj('gideon', -1); }, next: 'hub' },
    { id: 'c2_le_fast',    label: '歴史に名前を刻むべきだ', say: 'わかったわ。この構造はみんなの土台になるもの。', fx: S => { S.openScore++; adj('chen', 1); }, next: 'hub' },
  ],
};
SC.after_leo = { lines: () => [T('レオ', '屋上で陳が待ってるぞ。')], next: 'hub' };
SC.late_leo = SC.after_leo;

SC.ch1 = {
  cam: 'chen',
  lines: () => [
    T('陳', '北京の新設ラボの主任オファー、母の介護もあるからもう断れないの。これが3人で一緒に書く最後の論文。'),
    T('オカフォー', '……5年前の地下室では、ずっと同じ白板の前で歳を取ると思ってたのにね。'),
    T('陳', '私もよ。小さいシャオユウを連れて来週には発つわ。……ねえマーラ、もし将来、私の国とあなたの国のAIが競い合う日が来ても、今夜の論文だけは共通語にしよう。'),
  ],
  choices: () => [
    { id: 'c2_ch_yes', label: '絶対に共通語のままにしよう', say: 'ええ。たとえ遠く離れても、回路の読み方は同じはずよ。', fx: S => { adj('chen', 1); S.bridge++; }, next: 'hub' },
    { id: 'c2_ch_sad', label: '本当に帰るのかと引き止める', say: 'もう少しだけ、ここにいてほしかった。', fx: S => { adj('chen', 1); }, next: 'hub' },
  ],
};
SC.after_chen = { lines: () => [T('陳', '青いカワセミ、忘れないでね。')], next: 'hub' };
SC.late_chen = SC.after_chen;

SC.gd1 = {
  cam: 'gideon',
  lines: S => [
    S.ch1Choice === 'open'
      ? T('ギデオン', 'マーラ、2012年に続き「また」タダで配る気か？　二度も王座を投げ出したら、ハルシオンは明日には論文だけ残して消えるぞ。')
      : S.ch1Choice === 'vc'
        ? T('ギデオン', '投資家が来週の監査で必ず聞く。「高速カーネルは非公開にしたか？」ってな。タダで配る余裕はもうない。')
        : T('ギデオン', 'マーラ、このTransformerをタダで配るのは自殺行為だ。せめて高速カーネルだけは秘密にしておけ。'),
    T('ギデオン', '先に2年リードすれば、俺たちが世界の標準を握れる。'),
  ],
  choices: () => [
    { id: 'c2_gd_consider', label: '優位を保つ案も一理ある', say: '……確かに、計算効率のコアだけは別扱いにできるかもしれないわね。', fx: S => { adj('gideon', 1); S.closedScore++; }, next: 'hub' },
    { id: 'c2_gd_reject',   label: '科学は閉じた箱では育たない', say: '隠して勝っても、安全を確かめる目が減るだけよ。', fx: S => { adj('gideon', -1); S.openScore++; S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_gideon = { lines: () => [T('ギデオン', '公開ボタンの前に、もう一回だけ考えろよ。')], next: 'hub' };
SC.late_gideon = SC.after_gideon;

SC.w_deadline = {
  cam: 'leo',
  timer: 18,
  lines: () => [
    N('午前0時。世界中の研究者が無料で読める論文サイト「arXiv」の投稿画面が開いている。論文タイトルは――「Attention Is All You Need」。'),
  ],
  choices: S => [
    { id: 'c2_arxiv', def: true, label: 'Transformer論文と実装を完全公開する', say: '全部、公開しましょう。これが次の10年の共通語になるわ。',
      sub: S.f.logo ? '◆ カワセミの印も共有コードへ残る' : undefined,
      fx: st => { record('c2_arxiv'); st.ch2Choice = 'arxiv'; st.openScore += 2; adj('chen', 1); adj('gideon', -1); }, next: 'outro' },
    { id: 'c2_prop', label: '論文の概要だけ出し、高速カーネルは非公開にする', say: '心臓部の高速カーネルだけはハルシオンに閉じましょう。……今はまだ、追い抜かれるわけにいかない。',
      fx: st => { record('c2_prop'); st.ch2Choice = 'proprietary'; st.closedScore += 2; adj('gideon', 1); adj('board', 1); adj('chen', -1); }, next: 'outro' },
    { id: 'c2_charter', label: '完全公開＋安全性拒否権の設立憲章を署名する', say: '公開するわ。そして「危なければ誰でも止められる」一文を必ず憲章に刻む。',
      sub: S.interpScore >= 1 ? '◆ 解釈性の土台あり：憲章が実効性を持つ' : undefined,
      fx: st => { record('c2_charter'); st.ch2Choice = 'charter'; st.interpScore += 2; st.bridge += 1; adj('okafor', 1); adj('chen', 1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    N('翌朝、陳静はキャリーケースを引いてサンフランシスコを発った。'),
    S.ch2Choice === 'proprietary'
      ? N('非公開のカーネルはハルシオンを急速に押し上げたが、海の向こうにも警戒と対抗の火種を蒔いた。')
      : N('たった15ページの無料論文が、世界中のあらゆる言語・画像・コードを一つの構造へ飲み込んでいく。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e2_arxiv:   { title: '全人類の共通設計図', lines: () => ['Attentionの一撃で、言葉の壁が崩壊した。'] },
  e2_prop:    { title: '閉ざされた先頭走者', lines: () => ['先行リードと引き換えに、世界の不信が始まる。'] },
  e2_charter: { title: '紙に刻んだ拒否権',   lines: () => ['安全のために止められる約束が、小さく、しかし確かに残った。'] },
};

export function pickEnding(S) {
  return S.ch2Choice === 'proprietary' ? 'e2_prop' : S.ch2Choice === 'charter' ? 'e2_charter' : 'e2_arxiv';
}
export function closing() { return ['3年後――2020年。「ただ次の単語を当てるだけ」の箱が、異常な直線を描き始める。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, ch2Choice: S.ch2Choice,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board,
  };
}
export function carrySummary(S) {
  const m = { arxiv: '完全公開（全員がTransformerから開始）', proprietary: 'カーネル非公開（閉鎖優位）', charter: '憲章付き公開（安全性拒否権あり）' };
  return [`2017年の決断：${m[S.ch2Choice] || '完全公開'}`];
}
