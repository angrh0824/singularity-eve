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
  dateline: 'PROLOGUE　2017年5月　サンフランシスコ旧倉庫',
  lines: S => [
    // [VISUAL+AUDIO BEAT] 2017年サンフランシスコ旧倉庫・レンガ壁に手描きされた青いカワセミ・唸るGPUラックと赤線で消されるRNN図（キーボード打鍵音と倉庫の空調）
    BEAT('beat_ch2_pro_open', { chyron: '2017年5月18日 22:00｜サンフランシスコ・ハルシオン旧倉庫', sfx: 'keyboard', amb: 'wh', dur: 4500 }),
    FX(T('陳', '……またダメ。RNNは左から1文字ずつ順番に読むから、長い文の最後へ着くころには最初の主語を忘れてる。GPUを何枚並べても待ち行列が詰まる一方よ。'), { sfx: 'buzz' }),
    S.ch1Choice === 'open'
      ? FX(T('ギデオン', '悠長なことを言ってる暇はないぞ。2012年にレオがコードを全部配ったせいで、北京も欧州も背中まで迫ってる。ハルシオンの優位はもう薄皮一枚だ。', 'tense'), { sfx: 'paper' })
      : S.ch1Choice === 'vc'
        ? FX(T('ギデオン', '悠長なことを言ってる暇はないぞ。2012年の小切手でラックは増やせたが、投資家は毎月のように「独占できる技術を出せ」と催促してきてる。', 'tense'), { sfx: 'paper' })
        : FX(T('ギデオン', '悠長なことを言ってる暇はないぞ。5年間の独立ラボは自由だったが、電気代も計算機も毎月綱渡りだ。今夜の一手で抜け出さなきゃ終わる。', 'tense'), { sfx: 'paper' }),
    T('レオ', 'わかってるよ、ギデオン。……ほら、レンガの壁のカワセミもくちばしをはみ出させて笑ってる。週末にペンキだらけで描いてくれた陳の前で、そんな顔するなよ。'),
    T('陳', 'はみ出したのは味なの。……でも、ギデオンの言う通りよ。今夜のベンチマークでRNNの壁を抜かなきゃ、3人で並んだ5年間がここで止まる。'),
    FX(T('オカフォー', '……待って。そもそも順番に読むから遅いし、忘れるんでしょ？　レオ、白板のRNNの矢印、全部消して。'), { sfx: 'paper' }),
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
  lines: S => [
    // [VISUAL+AUDIO BEAT] 2017年5月19日早朝・霧のサンフランシスコ旧倉庫前・キャリーケースを引いて表通りへ出る陳静（重い鉄扉の音と朝の海風）
    BEAT('beat_ch2_outro_open', { chyron: '2017年5月19日 06:40｜サンフランシスコ旧倉庫・朝霧の表通り', sfx: 'door', amb: 'whroof', dur: 4500 }),
    ...(S.ch2Choice === 'proprietary'
      ? [
          FX(T('陳', 'タクシーが来たわ。……結局、心臓部の高速カーネルは閉じたのね、マーラ。', 'tense'), { sfx: 'wind' }),
          T('オカフォー', '……ごめん、陳。今ここで追い抜かれたら、ハルシオンが消えるってギデオンが……。', 'tense'),
          T('陳', '責めてないわ。ただ、あなたが鍵を閉めたら、北京のほうもきっと同じ鍵を探し始める。……それでも壁の青いカワセミは、消さないでね。'),
          FX(T('ギデオン', 'マーラ、投資家から満額の追加出資だ！　非公開カーネルの評価額が跳ね上がったぞ。――もう誰にも追いつけない。'), { sfx: 'phoneBuzz' }),
          T('オカフォー', '……ええ。先頭は取ったわ。代わりに、一番大事な人を霧の向こうへ見送ったけど。', 'tense'),
          // [VISUAL+AUDIO BEAT] 霧の坂道を下る赤いテールランプと、閉ざされた旧倉庫の扉（海風と静寂）
          BEAT('beat_ch2_prop_coda', { chyron: '2017年5月19日 07:05｜閉ざされた先頭走者', sfx: 'wind', amb: 'dawn', dur: 4500 }),
        ]
      : S.ch2Choice === 'charter'
        ? [
            FX(T('陳', 'タクシーが来たわ。……ねえ、さっきarXivの通知見た？　たった15ページのTransformer論文、もう北京の学生掲示板まで全部書き換えてる。'), { sfx: 'phoneBuzz' }),
            T('オカフォー', 'しかも最後に付けた「危なければ誰でも止められる」っていう設立憲章の署名……レオもギデオンも、渋々サインしてくれたわ。'),
            T('レオ', '紙切れだって笑う奴もいるだろうさ。でも壁のカワセミと一緒で、最初に刻んだ約束はそう簡単には消えない。'),
            T('陳', '……ありがとう、二人とも。この憲章のコピー、スーツケースの一番奥に入れていくわ。いつかまた、同じ回路を読みましょう。'),
            // [VISUAL+AUDIO BEAT] 朝陽が霧を割る旧倉庫の入口・署名の並ぶ設立憲章と遠ざかるキャリーケース（紙の音と朝の鳥）
            BEAT('beat_ch2_charter_coda', { chyron: '2017年5月19日 07:05｜紙に刻んだ拒否権', sfx: 'paper', amb: 'dawn', dur: 4500 }),
          ]
        : [
            FX(T('レオ', 'おい、見ろよ！　arXivに出したたった15ページの論文、一晩で世界中の言語も画像もコードも全部Self-Attentionへ書き換わり始めてるぞ！'), { sfx: 'phoneBuzz' }),
            T('陳', 'ふふ、やっぱりね。これからは北京でも、ロンドンでも、同じ設計図から朝が始まるわ。'),
            T('オカフォー', '……タクシーが来たわよ、陳。シャオユウに、また遊びに来てって伝えて。'),
            T('陳', 'ええ。青いカワセミの壁、絶対そのままにしておいてね。――じゃあね、マーラ、レオ。'),
            // [VISUAL+AUDIO BEAT] 朝霧の中を空港へ向かうタクシーと、青いカワセミが朝の光に浮かぶ旧倉庫の壁（朝の鳥の声）
            BEAT('beat_ch2_arxiv_coda', { chyron: '2017年5月19日 07:05｜全人類の共通設計図', sfx: 'birds', amb: 'dawn', dur: 4500 }),
          ]),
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
