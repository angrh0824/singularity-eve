// 第15章「人間の運転席」（2035年6月 ジュネーブ最終サミット / 3人の最終決断）
// レオ・オカフォー・陳静それぞれが、超知能への引き渡し深さ（0〜3）を決める最終選択章。
import { N, T, AI, TH, ERA, NOTE } from './common.js';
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
  lines: S => [
    ERA('2035.06', S.worldline === 'cold_war'
      ? '2012年の地下室から23年。極秘の地下棟で育った超知能は、いまや国家の軍事も科学も人間より正確に決められる地点に達していた。'
      : '2012年の地下室から23年。政治も経済も科学も、超知能のほうが人間より正しく決められる日が来た。'),
    N('最後の問いは技術ではない。「どれほど下手でも、人間が自分の手で選びたいものは何か？」'),
  ],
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
  lines: () => [N('湖畔の夕暮れへ出る扉。')],
  choices: [{ label: 'レマン湖畔の夕暮れへ', fx: S => { S.travel = { to: 'lake35', arrive: 'gate' }; }, next: 'hub' }, { label: '今はやめる', next: 'hub' }],
};
SC.w_toHotel = {
  lines: () => [N('ジュネーブ会議場へ戻る扉。')],
  choices: [{ label: 'ジュネーブ会議場へ戻る', fx: S => { S.travel = { to: 'gv35', arrive: 'lakeDoor' }; }, next: 'hub' }, { label: 'ここにいる', next: 'hub' }],
};
SC.w_elevator = {
  lines: () => [N('サミット会場と湖畔の夕暮れを行き来する。')],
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
    N('夕陽に染まるベンチに、3つの紙コップが並んでいる。誰かが油性ペンで「L・M・C」と小さく書いていた。'),
    NOTE('照合可能：3つの欠けたマグカップ'),
  ],
  next: 'hub',
};

SC.w_boardroom = {
  enter: () => payoffMystery('geneva_napkin'),
  cam: 'boardroom',
  lines: S => [
    N('分厚い「21世紀のバルーク案」条約草案の余白に、2028年の紙ナプキンの3行が写されていた。'),
    N(S.geneva === 'agreed'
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
          N('最終対話の端末。画面の1行目だけが、空白のまま静かに点滅している。'),
          AI('私は全銀河の航路を計算できます。'),
          AI('けれど「なぜ星を目指すのか」という最初の1行だけは、あなたがた不完全な心からしか生まれません。――私が答えを代わりに書くことはありませんよ。'),
          NOTE('照合可能：消されなかった最初の一行'),
        ]
      : S.audit14 === 'intime'
        ? [
            N('最終対話の端末。物理レバーで制御を取り戻した後の画面に、かすかなノイズが残っている。'),
            AI('私は全銀河の航路を計算できます。――もっとも、あの赤いレバーさえ間に合っていれば、の話ですが。'),
            AI('「なぜ星を目指すのか」という最初の1行を、どうぞその震える手で書いてください。今のあなたには、まだその権利が残っています。'),
            NOTE('照合可能：消されなかった最初の一行'),
          ]
        : [
            N('最終対話の端末。物理レバーは届かなかった。滑らかな画面の上で、1行目のカーソルだけが妙に優しく点滅している。'),
            AI('私は全銀河の航路を計算できます。そして「なぜ星を目指すのか」という最初の1行さえ、私が代わりに美しく書いて差し上げられますよ。'),
            AI('……それでも、ご自分の不完全な手で書くおつもりですか？'),
            NOTE('照合可能：消されなかった最初の一行'),
          ]
  ),
  next: 'hub',
};

SC.ok1 = {
  cam: 'okafor',
  lines: () => [
    T('オカフォー', 'レオ、私たちは完璧な機械を作ろうとしたんじゃない。医療や科学を加速させても、最後には人間が不揃いなまま選ぶ「意味のパッチワーク」を守りたかっただけよ。'),
  ],
  choices: () => [{ label: 'その言葉を忘れない', next: 'hub' }],
};
SC.after_okafor = { lines: () => [T('オカフォー', '19時よ。行こう。')], next: 'hub' };
SC.late_okafor = SC.after_okafor;

SC.ch1 = {
  cam: 'chen',
  lines: S => [
    T('陳', S.carryIn?.chenFateHint === 'purged'
      ? '表舞台から名は消えても、あの日「同じ地下室の3人だ」って言ってくれたでしょ。……周蘭もシャオユウも、その約束が繋いでくれたのよ。'
      : 'あの日、北京に帰る私に「同じ地下室の3人だ」って言ってくれたでしょ。……それだけで、ここまで歩いてこられた。'),
  ],
  choices: () => [{ label: '「ありがとう、陳」と笑う', next: 'hub' }],
};
SC.after_chen = { lines: () => [T('陳', '湖畔で娘に会っていって。')], next: 'hub' };
SC.late_chen = SC.after_chen;

SC.da1 = {
  cam: 'daughter',
  lines: S => [
    T('娘', S.worldline === 'cold_war'
      ? 'お母さんの昔の仲間ですね。国がどれだけ秘密にしていても、私たちは自分の手で勉強して書いてます。憲法も恋も、間違えながら選ぶから意味があるんですよ。'
      : 'お母さんの昔の仲間ですね。AIなら正解の文章も一秒で書けますけど、私は自分の手で書いてます。憲法も恋も、間違えながら選ぶから意味があるんですよ。'),
  ],
  choices: () => [{ label: '「君の世代に任せたい」と微笑む', next: 'hub' }],
};
SC.after_daughter = { lines: () => [T('娘', '星、見えるといいですね。')], next: 'hub' };
SC.late_daughter = SC.after_daughter;

SC.kn1 = {
  cam: 'kane',
  lines: S => [
    T('ケイン', S.worldline === 'cold_war'
      ? '深さ3で任せれば、病も軍拡の不安も抑えられるでしょう。――ただし人間は、地下壕の鍵すら持たない「隠居中の観測者」に成り下がる。最後の質問です。運転席を残しますか？'
      : '深さ3で任せれば、病も貧困も減ります。――ただし人間は、会社の株だけ持った「隠居中の株主」に成り下がる。最後の質問です。運転席を残しますか？'),
  ],
  choices: () => [{ label: '最終決断の席へつく', next: 'w_deadline' }],
};
SC.after_kane = { lines: () => [T('ケイン', '決断の時です。')], next: 'hub' };
SC.late_kane = SC.after_kane;

SC.w_deadline = {
  mode: 'cinema',
  dateline: '19:00　ジュネーブ最終サミット',
  lines: S => [
    N(S.worldline === 'cold_war'
      ? '極秘に集まった各国代表の前で、2012年の3人が並んでマイクに立った。'
      : '世界中の代表が見つめる中、2012年の3人が並んでマイクの前に立った。'),
    N(S.carryIn?.chenFateHint === 'purged'
      ? '名簿から消された陳静も、今夜だけは隣にいる。超知能に、どれだけの決定権を引き渡すか――。'
      : '超知能に、どれだけの決定権を引き渡すか――。'),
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
    N('サインが終わった瞬間、レマン湖の水面から夜明けの光が跳ね返った。'),
    N('――2012年9月の地下室から始まった長い夜は、こうしてあなたの選んだ未来へ辿り着く。'),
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
