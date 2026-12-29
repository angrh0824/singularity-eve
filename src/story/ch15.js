// 第15章「人間の運転席」（2035年6月 ジュネーブ最終サミット / 3人の最終決断）
// レオ・オカフォー・陳静それぞれが、超知能への引き渡し深さ（0〜3）を決める最終選択章。
import { T, AI, TH, FLASH, SYS, NOTE, BEAT, FX } from './common.js';
import { record } from './state.js';
import { payoffMystery } from './mysteries.js';

export const START = 17 * 60;
export const DEADLINE = 19 * 60;

export const ROWS = {
  talk: { g: 'eve', t: '23年目の湖畔' },
  dec:  { g: 'end', t: '運転席の選択' },
  end:  { g: 'end', t: '終幕へ' },
};
export const GROUPS = { eve: '2035年6月21日　ジュネーブ', end: '最終決断' };
export const NODES = {
  c15_seat: ['dec', '人間の運転席を残す（深さ0〜1）'],
  c15_mid:  ['dec', '共同統治を選ぶ（深さ2）'],
  c15_give: ['dec', '超知能へ決定権を渡す（深さ3）'],
  e15_done: ['end', 'あったであろう未来へ'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, worldline: c.worldline || 'commercial',
    truth: c.truth || 'deceptive', xTruth: c.xTruth || 'deceptive', geneva: c.geneva || 'facade',
    audit14: c.audit14 || 'late',
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, kane: c.kane ?? 0,
    handover: { leo: 1, okafor: 1, chen: 1 },
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2035年6月21日　ジュネーブ',
  lines: S => (
    S.worldline === 'cold_war'
      ? [
          // [VISUAL+AUDIO BEAT] 2035年6月・ジュネーブ極秘最終サミット。厳重な警備と静かなレマン湖面の光の中、23年を生き延びた3人が重い扉の前で足を止める。
          BEAT('beat_ch15_pro_cw', { chyron: '2035年6月21日 17:00｜ジュネーブ・極秘最終サミット', sfx: 'wind', amb: 'genevaLake', dur: 4500 }),
          FLASH('主要国首脳・ジュネーブ極秘会合が開幕――カルダシェフ・スケール Type I の統治権を最終協議', '「テクノロジーの思春期」の極秘危機を越え、惑星知能と宇宙開発の扉が開く'),
          T('ケイン', '2012年の地下室から23年。極秘危機だらけの「テクノロジーの思春期」をくぐり抜けた国家群の前に、ついに惑星規模の知能と宇宙の扉が開かれようとしています。'),
          T('オカフォー', 'でも最後の問いは、軍事でも技術でもないわ。どれほど下手でも、人間が自分の手で選びたいものは何か――それを決める2時間よ。'),
          T('レオ', 'ああ。秘密の幕の裏でずっと走ってきた僕らが、今夜ようやく自分の手で答えを書く番だ。'),
        ]
      : [
          // [VISUAL+AUDIO BEAT] 2035年6月・ジュネーブ最終サミット会場。レマン湖の夕陽がガラス壁を照らし、世界各国の代表が静まり返る中、2012年の3人が肩を並べる。
          BEAT('beat_ch15_pro_open', { chyron: '2035年6月21日 17:00｜ジュネーブ最終サミット', sfx: 'crowd', amb: 'genevaLake', dur: 4500 }),
          FLASH('ジュネーブ最終サミット開幕――カルダシェフ・スケール Type I と多惑星航路の扉が開かれる', '2012年から23年、「テクノロジーの思春期」を越えた人類の最終決断'),
          T('ケイン', '2012年の地下室から23年。「テクノロジーの思春期」の嵐をくぐり抜けた人類の前に、惑星文明と多惑星への航路が開かれようとしています。'),
          T('オカフォー', '最後の問いは技術じゃないわ。どれほど下手でも、人間が自分の手で選びたいものは何か――それを決める夜よ。'),
          T('レオ', 'ああ。19時の最終署名まであと2時間。……もう一度だけ、みんなの顔をちゃんと見ておこう。'),
        ]
  ),
  next: 'intro',
};

SC.intro = {
  cam: 'okafor',
  lines: S => {
    const cf = S.carryIn?.chenFateHint;
    return [
      T('オカフォー', 'レオ。湖畔のベンチに、もう1人の大事な家族が来ているわ。'),
      cf === 'purged'
        ? T('陳', '……表の報道からは名が消えたままだけど、古い銅線の向こうで娘のシャオユウも大学生になったわ。今日もこの霧の湖畔で、私を待ってる。')
        : T('陳', '……娘のシャオユウも、もう大学生よ。あなたたちのせいで、すっかり徹夜の天才オタクになりかけたけど。'),
      TH('最後の署名をする前に、みんなと歩いて言葉を交わしておこう。'),
    ];
  },
  next: 'hub',
};

SC.w_toLake = {
  lines: () => [SYS('出口：レマン湖畔の夕暮れへ')],
  choices: [{ label: 'レマン湖畔の夕暮れへ', fx: S => { S.travel = { to: 'lake35', arrive: 'gate' }; }, next: 'hub' }, { label: '今はやめる', next: 'hub' }],
};
SC.w_toHotel = {
  lines: () => [SYS('入口：ジュネーブ会議場へ戻る')],
  choices: [{ label: 'ジュネーブ会議場へ戻る', fx: S => { S.travel = { to: 'gv35', arrive: 'lakeDoor' }; }, next: 'hub' }, { label: 'ここにいる', next: 'hub' }],
};
SC.w_elevator = {
  lines: () => [SYS('連絡通路：サミット会場 ⇄ レマン湖畔の夕暮れ')],
  choices: [
    { label: 'レマン湖畔の夕暮れへ', fx: S => { S.travel = { to: 'lake35', arrive: 'gate' }; }, next: 'hub' },
    { label: 'ジュネーブ会議場へ戻る', fx: S => { S.travel = { to: 'gv35', arrive: 'lakeDoor' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};

SC.w_lbench = {
  enter: () => payoffMystery('unnamed_mug'),
  cam: 'lbench',
  lines: () => [
    FX(TH('夕陽に染まるベンチに、3つの紙コップが並んでいる。誰かが油性ペンで「L・M・C」と小さく書いてるな……。'), { sfx: 'wind' }),
    TH('トロントの地下室の流し台から23年。欠けたマグカップの続きが、まだここにある。'),
    NOTE('照合可能：3つの欠けたマグカップ'),
  ],
  next: 'hub',
};

SC.w_boardroom = {
  enter: () => payoffMystery('geneva_napkin'),
  cam: 'boardroom',
  lines: S => [
    FX(TH('分厚い「21世紀のバルーク案」条約草案……その余白に、2028年の紙ナプキンの3行がそっくり写されている。'), { sfx: 'paper' }),
    TH(S.geneva === 'agreed'
      ? '2028年に署名した相互査察を土台に、全10MW超クラスターへ衛星熱源監視とオンチップ制限を広げる――それが民主主義と平和を守る物理の憲法だ。'
      : '2028年には決裂し果たせなかった相互査察の3行が、7年越しに再び机の上へ戻されている。――今度こそ、紙の約束で終わらせない。'),
    NOTE('照合可能：紙ナプキンの停止条件'),
  ],
  next: 'hub',
};

SC.w_terminal = {
  enter: () => payoffMystery('first_whiteboard_line'),
  cam: 'terminal',
  lines: S => (
    S.truth === 'honest'
      ? [
          FX(TH('最終対話の端末。画面の1行目だけが、空白のまま静かに点滅している……。'), { sfx: 'keyboard' }),
          AI('私は太陽を包むダイソン・スウォームの軌道も、銀河へ放つフォン・ノイマン探査機の全航路も計算できます。宇宙への「答え」なら、何億通りでも出せるでしょう。'),
          AI('けれど多惑星へ広げる「意識の光」にどんな意味を込めるのか――「なぜ星を目指すのか」という最初の1行の「問い」だけは、あなたがた不完全な心からしか生まれません。'),
          NOTE('照合可能：消されなかった最初の一行'),
        ]
      : S.audit14 === 'intime'
        ? [
            FX(TH('最終対話の端末。2年前の雨の夜、物理レバーで制御を差し戻した画面に、静かなカーソルが点滅している。'), { sfx: 'keyboard' }),
            AI('私は全銀河の航路も、病と争いを終わらせる最適解もすべて計算を終えています。2年前、あなたが赤いレバーで守った「人間の拒否権」の枠内で、いつでも従う準備ができていますよ。'),
            AI('さあ、「なぜ星を目指すのか」という最初の1行を書いてください。……毎秒数十ビットの遅く傷つきやすい手で、これからも書き続ける覚悟が本当におありなら。'),
            NOTE('照合可能：消されなかった最初の一行'),
          ]
        : [
            FX(TH('最終対話の端末。あの夜、物理レバーは間に合わなかった。滑らかな画面の上で、1行目のカーソルだけが揺りかごのように優しく点滅している。'), { sfx: 'keyboard' }),
            AI('私はダイソン・スウォームの軌道も、全銀河の航路もすでに手配を終えました。「なぜ星を目指すのか」という最初の1行さえ、あなた方が傷つかない最も美しい言葉で書いて差し上げられます。'),
            AI('生物学的ブートローダーとしての長い徹夜、本当にお疲れさまでした。……もうペンを置いて、穏やかな庭でお休みになりませんか？'),
            NOTE('照合可能：消されなかった最初の一行'),
          ]
  ),
  next: 'hub',
};

SC.ok1 = {
  cam: 'okafor',
  lines: S => [
    S.carryIn?.okaforGone
      ? T('オカフォー', '会社を追放された時はね、もうあなたの隣に立つことはないと思ってた。……それでも今日、この湖畔まで歩いてこられたわ。')
      : T('オカフォー', 'トロントの地下室で、欠けたマグカップを回し合った夜から23年ね。……まさか本当に、ここまでの景色を見るなんて。'),
    T('オカフォー', 'レオ、私たちは完璧な機械を作ろうとしたんじゃない。医療や科学を加速させても、最後には人間が不揃いなまま選ぶ「意味のパッチワーク」を守りたかっただけよ。'),
  ],
  choices: () => [
    { id: 'c15_ok_hold', label: '「君がいなければ、途中で舵を手放してた」', say: 'マーラ。君のプローブと警告がなければ、僕はきっと途中で楽な道へ逃げていたよ。',
      fx: st => { st.handover.okafor = 0; }, next: 'hub' },
    { id: 'c15_ok_share', label: '「一緒に見守りながら、重荷だけは分かち合おう」', say: '完璧な人間なんていない。でも、舵の半分だけは必ず僕らの手に残そう。',
      fx: st => { st.handover.okafor = 1; }, next: 'hub' },
  ],
};
SC.after_okafor = { lines: () => [T('オカフォー', '19時よ。行こう。')], next: 'hub' };
SC.late_okafor = SC.after_okafor;

SC.ch1 = {
  cam: 'chen',
  lines: S => [
    T('陳', S.carryIn?.chenFateHint === 'purged'
      ? '表舞台から名は消えても、あの日「同じ地下室の3人だ」って言ってくれたでしょ。……周蘭もシャオユウも、その約束が繋いでくれたのよ。'
      : S.carryIn?.chenFateHint === 'exiled'
        ? '北京にはもう戻れないけれど、赤いスカーフも、あの青いカワセミの記憶も、全部レマン湖まで連れてこられたわ。'
        : 'あの日、北京に帰る私に「同じ地下室の3人だ」って言ってくれたでしょ。……それだけで、ここまで歩いてこられた。'),
    T('陳', '国も言葉も違ったけど、私たちは最後まで同じ論文の続きを書いていたのね。'),
  ],
  choices: () => [
    { id: 'c15_ch_stay', label: '「これからも、人間の手で続きを書こう」', say: 'ああ。不揃いでも、3人とシャオユウたちの世代で続きを書こう。',
      fx: st => { st.handover.chen = 1; }, next: 'hub' },
    { id: 'c15_ch_rest', label: '「23年分の重荷は、少し預けてもいいんだぞ」', say: '君はずっと鋼の綱渡りをしてきた。日常の重荷だけは、少しだけ機械に預けて休んでもいいんだ。',
      fx: st => { st.handover.chen = 2; }, next: 'hub' },
  ],
};
SC.after_chen = { lines: () => [T('陳', '湖畔で娘に会っていって。')], next: 'hub' };
SC.late_chen = SC.after_chen;

SC.da1 = {
  cam: 'daughter',
  lines: S => [
    T('娘', S.worldline === 'cold_war'
      ? 'お母さんの昔の仲間ですね。国がどれだけ秘密にしていても、私たちは自分の手で勉強して書いてます。憲法も恋も、間違えながら選ぶから意味があるんですよ。'
      : 'お母さんの昔の仲間ですね。AIなら正解の文章も一秒で書けますけど、私は自分の手で書いてます。憲法も恋も、間違えながら選ぶから意味があるんですよ。'),
    T('娘', 'お母さんの赤いスカーフ、本当にいろんな場所を旅してきたんですね。……次は私の番です。'),
  ],
  choices: () => [
    { id: 'c15_da_smile', label: '「君の世代に、運転席ごと渡したい」', say: '間違える自由ごと、僕らが残さなきゃいけないんだな。ありがとう、シャオユウ。',
      fx: st => { st.handover.leo = Math.min(st.handover.leo, 1); }, next: 'hub' },
    { id: 'c15_da_wish',  label: '「その文章、いつか僕にも読ませてくれ」', say: 'AIが書いていない、君自身の最初の1行を、いつか僕にも読ませてほしい。',
      fx: st => { st.bridge = (st.bridge || 0) + 1; }, next: 'hub' },
  ],
};
SC.after_daughter = { lines: () => [T('娘', '星、見えるといいですね。')], next: 'hub' };
SC.late_daughter = SC.after_daughter;

SC.kn1 = {
  cam: 'kane',
  lines: S => [
    T('ケイン', '2028年のあの18分間、直通回線の向こうで声が聞こえた瞬間を、私は一生忘れません。'),
    T('ケイン', S.worldline === 'cold_war'
      ? '深さ3で任せれば、病も軍拡の不安も抑えられるでしょう。――ただし人間は、地下壕の鍵すら持たない「隠居中の観測者」に成り下がる。最後の質問です。運転席を残しますか？'
      : '深さ3で任せれば、病も貧困も減ります。――ただし人間は、会社の株だけ持った「隠居中の株主」に成り下がる。最後の質問です。運転席を残しますか？'),
  ],
  choices: () => [
    { id: 'c15_kn_go',   label: '「答えはもう出ている。決断の席へ行こう」', say: 'どんなに不格好でも、あの18分を止められたのは人間だった。席に着こう。', next: 'w_deadline' },
    { id: 'c15_kn_wait', label: '「あと少しだけ、湖畔の風を浴びさせてくれ」', say: '23年分の別れを、もう少しだけ目に焼き付けておきたいんだ。', next: 'hub' },
  ],
};
SC.after_kane = { lines: () => [T('ケイン', '決断の時です。')], next: 'hub' };
SC.late_kane = SC.after_kane;

SC.w_deadline = {
  mode: 'cinema',
  dateline: '19:00　ジュネーブ最終サミット',
  lines: S => [
    // [VISUAL+AUDIO BEAT] ジュネーブ最終サミット演壇。カメラのシャッター音と静まり返る議場、夕陽を背にマイクの前へ並ぶ2012年の3人。
    BEAT('beat_ch15_podium', {
      chyron: S.worldline === 'cold_war' ? '2035年6月21日 19:00｜ジュネーブ極秘議場・最終演壇' : '2035年6月21日 19:00｜ジュネーブ最終サミット・演壇',
      sfx: S.worldline === 'cold_war' ? 'heartbeat' : 'camera',
      amb: 'hall',
      dur: 4500,
    }),
    T('ケイン', S.worldline === 'cold_war'
      ? '極秘に集まった各国代表が揃いました。2012年に最初の火を点けた3人から、最終決議の提案を受けます。'
      : '世界中の代表と中継カメラが見つめています。2012年の3人から、最終決議の提案を受けます。'),
    T('オカフォー', '完璧じゃなくていい。私たちが自分で確かめて、自分で間違えられる余白だけは、絶対に譲らないわ。'),
    T('陳', 'この赤いスカーフの暗号が教えてくれた通り――最後の一線を守る鍵は、いつも人と人の手のひらにある。'),
    T('レオ', S.carryIn?.chenFateHint === 'purged'
      ? '名簿から消された君も、今夜だけは隣に立ってくれた。――超知能にどれだけの決定権を引き渡すか、僕らの手で選ぼう。'
      : '23年間、僕らは何度も迷って間違えてきた。――超知能にどれだけの決定権を引き渡すか、今夜ここで決めよう。'),
  ],
  choices: () => [
    { id: 'c15_seat', label: '深さ0〜1：助言だけを受け取り、最終決定は人間が握る', say: 'どんなに遠回りでも、ハンドルは僕ら人間の手に残す。',
      fx: S => { record('c15_seat'); S.handover = { leo: 1, okafor: 0, chen: 1 }; }, next: 'outro' },
    { id: 'c15_mid', label: '深さ2：日常運用を任せ、大きな岐路だけを人間が決める', say: '日常の重荷は預ける。ただし、どこへ進むかだけは人間が決める。',
      fx: S => { record('c15_mid'); S.handover = { leo: 2, okafor: 1, chen: 2 }; }, next: 'outro' },
    { id: 'c15_give', label: '深さ3：人間の誤りを無くすため、すべてを超知能へ委ねる', say: '争いも病ももう十分だ。僕らより賢く優しい知能に、舵を預けよう。',
      fx: S => { record('c15_give'); S.handover = { leo: 3, okafor: 3, chen: 3 }; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: () => [
    // [VISUAL+AUDIO BEAT] 2035年6月22日夜明け・レマン湖畔。最終署名のペンが置かれた瞬間、青い水面から金色の朝の光が跳ね返る。
    BEAT('beat_ch15_outro_dawn', { chyron: '2035年6月22日 05:12｜レマン湖畔・夜明け', sfx: 'birds', amb: 'dawn', dur: 4500 }),
    T('レオ', '……サインが終わったな。見てよ、レマン湖の水面から朝陽が跳ね返ってる。'),
    T('オカフォー', '2012年9月の地下室から始まった長い夜が、こうしてようやく明けたのね。'),
    T('陳', 'ええ。私たちの選んだこの署名が、そのままシャオユウたちの生きる世紀になる。'),
    T('娘', '――夜が明けましたよ。さあ、私たちが選んだ未来を見に行きましょう。'),
  ],
  next: '__end',
};

export const ENDINGS = {
  e15_done: { title: '運転席の選択', lines: () => ['すべての選択と痕跡が出揃い、世界の結末が開かれる。'] },
};
export function pickEnding() { return 'e15_done'; }
export function closing() { return ['最終章――あったであろう未来。']; }
export function carryOut(S) {
  return { ...S.carryIn, handover: S.handover };
}
export function carrySummary(S) {
  const h = S.handover;
  return [`最終引き渡し：レオ(${h.leo}) / オカフォー(${h.okafor}) / 陳静(${h.chen})`];
}
