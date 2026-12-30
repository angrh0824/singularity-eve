// 第2章「注意こそすべて」（2017年5月 ハルシオン旧倉庫 / 主人公：オカフォー）
// RNNの逐次処理を捨てた「Attention Is All You Need / Transformer」誕生の夜と、陳静の帰国前夜をナレーションゼロのドラマ演出で描く。
import { T, TH, SYS, BEAT, FX } from './common.js';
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
  chapterCard: true,
  dateline: 'PROLOGUE　2017年5月18日　22:00　サンフランシスコ旧倉庫',
  movie: {
    id: 'ch2_pro',
    chyron: '2017年5月18日 22:00｜サンフランシスコ・ハルシオン旧倉庫',
    cues: [
      { start: 0.35,  end: 4.55,  s: '陳',         t: '……またダメだよ。RNNって左から一文字ずつ順番に読むから、' },
      { start: 4.55,  end: 8.75,  s: '陳',         t: '長い文の最後へ着くころには、最初の主語を忘れちゃうの。' },
      { start: 8.75,  end: 12.67, s: '陳',         t: 'GPUを何枚並べても、待ち行列が詰まる一方じゃん。' },
      { start: 12.96, end: 17.25, s: 'ギデオン',   emo: 'tense', t: '悠長なこと言ってる暇ないぞ。2012年の地下室からもう5年だ。' },
      { start: 17.25, end: 21.45, s: 'ギデオン',   emo: 'tense', t: '今や北京も西海岸の巨大資本も、すぐ背中まで迫ってる。' },
      { start: 21.45, end: 25.21, s: 'ギデオン',   emo: 'tense', t: '今夜の一手で抜け出さなきゃ、ハルシオンは終わるぞ。' },
      { start: 25.80, end: 28.90, s: 'レオ',       t: 'わかってるよ、ギデオン。' },
      { start: 28.90, end: 32.34, s: 'レオ',       t: 'ほら、陳がペンキだらけで描いてくれた壁のカワセミの前で、そんな怖い顔するなよ。' },
      { start: 32.58, end: 35.30, s: '陳',         t: 'くちばしがはみ出したのは味なのよ。' },
      { start: 35.30, end: 41.50, s: '陳',         t: '……でもギデオンの言う通り。今夜RNNの壁を抜かなきゃ、3人で並んだ5年間がここで止まるわ。' },
      { start: 41.79, end: 46.30, s: 'オカフォー', t: '……ねえ、ちょっと待って。そもそも一文字ずつ順番に読むから遅いし、忘れるんでしょ？' },
      { start: 46.30, end: 49.85, s: 'オカフォー', t: 'レオ、もうこの順番の矢印、全部消しちゃおうよ！' },
      { start: 50.27, end: 55.97, s: 'レオ',       t: '全部の単語を、同時に互いに見合わせる……？　それって、並列計算できるってことか！' },
      { start: 57.10, end: 61.40, s: '陳',         t: 'セルフ・アテンション……ページ全体の言葉を一瞬で見比べる設計図ね。' },
      { start: 61.40, end: 65.75, s: '陳',         t: 'これならGPUを1万枚並べた分だけ、そのまま賢くなるわ。' },
    ],
  },
  lines: () => [
    T('陳', '……またダメだよ。RNNって左から一文字ずつ順番に読むから、長い文の最後へ着くころには、最初の主語を忘れちゃうの。GPUを何枚並べても、待ち行列が詰まる一方じゃん。'),
    T('ギデオン', '悠長なこと言ってる暇ないぞ。2012年の地下室からもう5年だ。今や北京も西海岸の巨大資本も、すぐ背中まで迫ってる。今夜の一手で抜け出さなきゃ、ハルシオンは終わるぞ。', 'tense'),
    T('レオ', 'わかってるよ、ギデオン。ほら、陳がペンキだらけで描いてくれた壁のカワセミの前で、そんな怖い顔するなよ。'),
    T('陳', 'くちばしがはみ出したのは味なのよ。……でもギデオンの言う通り。今夜RNNの壁を抜かなきゃ、3人で並んだ5年間がここで止まるわ。'),
    T('オカフォー', '……ねえ、ちょっと待って。そもそも一文字ずつ順番に読むから遅いし、忘れるんでしょ？　レオ、もうこの順番の矢印、全部消しちゃおうよ！'),
    T('レオ', '全部の単語を、同時に互いに見合わせる……？　それって、並列計算できるってことか！'),
    T('陳', 'セルフ・アテンション……ページ全体の言葉を一瞬で見比べる設計図ね。これならGPUを1万枚並べた分だけ、そのまま賢くなるわ。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'whiteboard',
  lines: () => [
    TH('白板に描かれた青いSelf-Attentionの設計図――arXivへの投稿まであと2時間。倉庫のレオやギデオン、屋上の陳と話してから決めよう。'),
  ],
  next: 'hub',
};

SC.w_logo = {
  enter: S => { S.f.logo = true; seedMystery('kingfisher_paint'); },
  cam: 'logo',
  lines: () => [
    TH('レンガの壁に直描きされた青いカワセミ……くちばしの先だけ、少し青がはみ出してる。'),
    TH('先週、陳が帰国前の記念にってペンキだらけの手で塗っていた。「絶対塗り直さないでよね」って笑ってたっけ。'),
  ],
  next: 'hub',
};

SC.w_whiteboard = {
  enter: () => seedMystery('attention_head'),
  cam: 'whiteboard',
  lines: () => [
    TH('RNNの矢印を赤い線でぐしゃぐしゃに消した上に、全単語を結ぶ放射状の図――Transformerの配線が描かれている。'),
    T('オカフォー', '7番目のヘッドだけ、いつも文末の「本当に？」みたいな言葉に目を光らせてるわ。'),
  ],
  next: 'hub',
};

SC.w_bookshelf = {
  enter: () => seedMystery('first_whiteboard_line'),
  cam: 'bookshelf',
  lines: () => [
    FX(TH('棚の隅のメモ帳……最初に誰かが書きつけた1行が、消されずにそのまま残ってる。'), { sfx: 'paper' }),
    TH('「Why do we build this?」――なぜ、私たちはこれを作るのか。答えは、まだ誰も書いていない。'),
  ],
  next: 'hub',
};

SC.w_stairs = {
  lines: () => [FX(TH('屋上へ続く鉄の階段……春の海風と、陳が待つ足音が聞こえる。'), { sfx: 'wind' })],
  choices: [{ label: '屋上へ出る', fx: S => { S.travel = { to: 'roof17', arrive: 'stairs' }; }, next: 'hub' }, { label: '今はやめる', next: 'hub' }],
};
SC.w_stairsDown = {
  lines: () => [SYS('1階の旧倉庫へ戻る鉄の階段。')],
  choices: [{ label: '1階へ戻る', fx: S => { S.travel = { to: 'wh17', arrive: 'start' }; }, next: 'hub' }, { label: 'もう少しいる', next: 'hub' }],
};
SC.w_bench = {
  cam: 'bench',
  lines: () => [FX(TH('夜風に揺れるサンフランシスコの明かり……5年前のトロントの地下室が、もう遠い昔に思えるわ。'), { sfx: 'wind' })],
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
    FX(TH('午前0時。無料の論文サイト「arXiv」の投稿画面――表題は「Attention Is All You Need」。あとは、私がボタンを押すだけ。'), { sfx: 'tickHot' }),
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
  movie: S => (
    S.ch2Choice === 'proprietary'
      ? {
          id: 'ch2_outro_prop',
          chyron: '2017年5月19日 06:40｜サンフランシスコ旧倉庫・朝霧の表通り',
          cues: [
            { start: 0.25,  end: 5.24,  s: '陳',         emo: 'tense', t: '……タクシーが来たわ。結局、心臓部の高速カーネルは閉じたのね、マーラ。' },
            { start: 5.48,  end: 9.65,  s: 'オカフォー', emo: 'tense', t: '……ごめん、陳。今ここで追い抜かれたらハルシオンが消えるって、ギデオンが……' },
            { start: 9.90,  end: 15.10, s: '陳',         t: '責めてないわよ。ただね、あなたが鍵を閉めたら、北京のほうもきっと同じ鍵を探し始める。' },
            { start: 15.10, end: 19.96, s: '陳',         t: '……それでも壁の青いカワセミは、消さないでね。' },
            { start: 20.63, end: 25.10, s: 'ギデオン',   t: 'マーラ、投資家から満額の追加出資だ！　非公開カーネルの評価額が跳ね上がったぞ。' },
            { start: 25.10, end: 28.45, s: 'ギデオン',   t: '――もう、誰にも追いつけない。' },
            { start: 29.88, end: 36.06, s: 'オカフォー', emo: 'tense', t: '……ええ。先頭は取ったわ。代わりに、一番大事な人を霧の向こうへ見送ったけどね。' },
          ],
        }
      : S.ch2Choice === 'charter'
        ? {
            id: 'ch2_outro_charter',
            chyron: '2017年5月19日 06:40｜サンフランシスコ旧倉庫・朝霧の表通り',
            cues: [
              { start: 0.25,  end: 4.95,  s: '陳',         t: 'タクシーが来たわ。……ねえ、さっきarXivの通知見た？' },
              { start: 4.95,  end: 9.21,  s: '陳',         t: 'たった15ページのTransformer論文、もう北京の学生掲示板まで全部書き換えてるよ。' },
              { start: 9.45,  end: 17.08, s: 'オカフォー', t: 'しかも最後に付けた「危なければ誰でも止められる」っていう設立憲章……レオもギデオンも、渋々サインしてくれたわ。' },
              { start: 17.30, end: 21.85, s: 'レオ',       t: '紙切れだって笑う奴もいるだろうさ。' },
              { start: 21.85, end: 25.92, s: 'レオ',       t: 'でも、壁のカワセミと一緒で、最初に刻んだ約束はそう簡単には消えないよ。' },
              { start: 26.15, end: 30.80, s: '陳',         t: '……ありがとう、二人とも。この憲章のコピー、スーツケースの一番奥に入れていくわ。' },
              { start: 30.80, end: 34.24, s: '陳',         t: 'いつかまた、同じ回路を読みましょう。' },
            ],
          }
        : {
            id: 'ch2_outro_arxiv',
            chyron: '2017年5月19日 06:40｜サンフランシスコ旧倉庫・朝霧の表通り',
            cues: [
              { start: 0.25,  end: 5.10,  s: 'レオ',       t: 'おい、ちょっと見ろよ！　arXivに出したたった15ページの論文、' },
              { start: 5.10,  end: 9.98,  s: 'レオ',       t: '一晩で世界中の言語も画像もコードも、全部セルフ・アテンションへ書き換わり始めてるぞ！' },
              { start: 10.22, end: 16.27, s: '陳',         t: 'ふふ、やっぱりね。これからは北京でも、ロンドンでも、同じ設計図から朝が始まるわ。' },
              { start: 16.52, end: 20.77, s: 'オカフォー', t: '……ほら、タクシー来たよ、陳。シャオユウに、また遊びに来てって伝えてね。' },
              { start: 21.15, end: 28.12, s: '陳',         t: 'うん、約束する。あの壁の青いカワセミ、絶対塗り直さないでよ？　……じゃあね、マーラ、レオ。' },
            ],
          }
  ),
  lines: S => (
    S.ch2Choice === 'proprietary'
      ? [
          T('陳', '……タクシーが来たわ。結局、心臓部の高速カーネルは閉じたのね、マーラ。', 'tense'),
          T('オカフォー', '……ごめん、陳。今ここで追い抜かれたらハルシオンが消えるって、ギデオンが……', 'tense'),
          T('陳', '責めてないわよ。ただね、あなたが鍵を閉めたら、北京のほうもきっと同じ鍵を探し始める。……それでも壁の青いカワセミは、消さないでね。'),
          T('ギデオン', 'マーラ、投資家から満額の追加出資だ！　非公開カーネルの評価額が跳ね上がったぞ。――もう、誰にも追いつけない。'),
          T('オカフォー', '……ええ。先頭は取ったわ。代わりに、一番大事な人を霧の向こうへ見送ったけどね。', 'tense'),
        ]
      : S.ch2Choice === 'charter'
        ? [
            T('陳', 'タクシーが来たわ。……ねえ、さっきarXivの通知見た？　たった15ページのTransformer論文、もう北京の学生掲示板まで全部書き換えてるよ。'),
            T('オカフォー', 'しかも最後に付けた「危なければ誰でも止められる」っていう設立憲章……レオもギデオンも、渋々サインしてくれたわ。'),
            T('レオ', '紙切れだって笑う奴もいるだろうさ。でも、壁のカワセミと一緒で、最初に刻んだ約束はそう簡単には消えないよ。'),
            T('陳', '……ありがとう、二人とも。この憲章のコピー、スーツケースの一番奥に入れていくわ。いつかまた、同じ回路を読みましょう。'),
          ]
        : [
            T('レオ', 'おい、ちょっと見ろよ！　arXivに出したたった15ページの論文、一晩で世界中の言語も画像もコードも、全部セルフ・アテンションへ書き換わり始めてるぞ！'),
            T('陳', 'ふふ、やっぱりね。これからは北京でも、ロンドンでも、同じ設計図から朝が始まるわ。'),
            T('オカフォー', '……ほら、タクシー来たよ、陳。シャオユウに、また遊びに来てって伝えてね。'),
            T('陳', 'うん、約束する。あの壁の青いカワセミ、絶対塗り直さないでよ？　……じゃあね、マーラ、レオ。'),
          ]
  ),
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
