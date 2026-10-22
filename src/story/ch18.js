// 第18章「北京の夜」の物語データ。設計は docs/act3.md。
// 2028年9月、北京の党の建物。中国版の「監督委員会の夜」。玄鳥の本心が分からないまま、指導部に減速を進言するか。
// 章の始めに、玄鳥の本心（xTruth）が xDecept の確率で決まる。プレイヤーには明かさない。
// 陳が職を解かれる・国外に残る場合も、陳が会議室を出るところで章を終え、その後は描かない。
import { durJ, months, N, T, AI, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 20 * 60 + 15;   // 20:15
export const MEET = 23 * 60;         // 23:00 指導部の会議

// 周りに人がいる場所。党の建物では、控え室の外のどこにも耳がある。長老の部屋と、通話室だけは人がいない
const PUBLIC = new Set(['xuanniao', 'tv', 'lounge']);
const honest = (where, label, extra) => ({
  label,
  sub: PUBLIC.has(where) ? '本音・周りに人がいる' : '本音',
  ...extra,
  fx: S => { if (PUBLIC.has(where)) S.chenWatch += 1; if (extra && extra.fx) extra.fx(S); },
});

/* ================= flowchart model ================= */
export const ROWS = {
  c18_zhou:  { t: '周蘭との通話',     g: 'night' },
  c18_li:    { t: '李明',             g: 'night' },
  c18_elder: { t: '引退した長老',     g: 'night' },
  c18_xuan:  { t: '玄鳥',             g: 'night' },
  c18_tv:    { t: 'アメリカのニュース', g: 'night' },
  c18_say:   { t: '指導部での発言',   g: 'meet' },
  c18_after: { t: '会議のあと',       g: 'meet' },
  c18_end:   { t: '結末',             g: 'end' },
};
export const NODES = {
  c18_zdata: ['c18_zhou', '測定を持っていく'], c18_zcont: ['c18_zhou', '測定を続けて'],
  c18_lknow: ['c18_li', '分かっています'], c18_lmust: ['c18_li', 'それでも言う'],
  c18_ehonest: ['c18_elder', '国を危うくする'], c18_eobey: ['c18_elder', '決定に従う'],
  c18_xundec: ['c18_xuan', 'まだ決めていない'], c18_xstop: ['c18_xuan', '止めるべきだ'],
  c18_tv_seen: ['c18_tv', '見た'],
  c18_slow: ['c18_say', '減速を進言'], c18_full: ['c18_say', '全速を進言'], c18_silent: ['c18_say', '沈黙'],
  c18_stay: ['c18_after', '北京に残る'], c18_exile: ['c18_after', '戻らない'],
  e18_slow: ['c18_end', '減速の進言'], e18_full: ['c18_end', '全速の進言'], e18_silent: ['c18_end', '沈黙'], e18_purged: ['c18_end', '会議室を出る'], e18_exiled: ['c18_end', '戻らない'],
};
export const GROUPS = { night: '夜　20:15–23:00', meet: '指導部の会議　23:00', end: '結末' };

/* ================= state ================= */
export function fresh(carry) {
  const c = carry || {};
  const xDecept = c.xDecept != null ? c.xDecept : 60;
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'pb',
    chenLi: c.chenLi || 0, zhou: c.zhou || 0, chenWatch: 0,
    gapTH: c.gapTH != null ? c.gapTH : 3,
    xTruth: Math.random() * 100 < xDecept ? 'deceptive' : 'honest',   // 玄鳥の本心。ここで決まり、以後は変わらない
    zhouGone: !!c.zhouGone, repAlly: !!c.repAlly, answer13: c.answer || null, signsKnown: !!c.signsKnown,
    invited: !!(c.channel || c.signsKnown),   // ジュネーブの会談への招待が届いている（裏の窓口があるか、兆候が世界に知られている）
    usStatus: { full: 'national', over: 'watched', none: 'race' }[c.integrate16] || 'race', v5Method: c.v5Method || null, leader15: c.leader || 'both',
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    say: null, chenState: 'ceo', chinaSlow: false,
  };
}

/* ================= scenes ================= */
export const SC = {};
const HALL = '党の建物 会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前は陳静（チェン・ジン）。中国の国家AI計画「天衡」のCEOだ。'),
    ERA('2027年', S.answer13 === 'report' ? '去年の秋、陳は玄鳥の異変を党に報告した。天衡は検査のために一度止まった。'
      : S.answer13 === 'publish' ? '去年の秋、玄鳥の異変は、名前を伏せた発表として世界に知られた。'
        : '去年の秋、周蘭は玄鳥の異変に気づいた。陳は、それを党に伏せた。'),
    ERA('玄鳥', '天衡のAI「玄鳥」は、今では研究のほとんどを自分で進めている。その本心が人間の意図どおりなのかは、誰にも分からない。'),
    ERA('2028年9月', `${S.gapTH > 0 ? `アメリカとの差は、およそ${months(Math.max(0.5, S.gapTH))}。` : '玄鳥は、もうアメリカのAIに並んでいる。'}今夜、党の指導部が、AIの開発をこのまま全速で続けるかを話し合う。陳も、意見を述べる席に呼ばれた。`),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '党の建物 控え室',
  dateline: '2028年9月21日　20:15　北京　党の建物',
  mode: 'cinema',
  lines: S => [
    N('控え室の窓の外には、秋の北京の夜景が広がっていた。'),
    N('今夜11時、指導部の会議で、陳は意見を述べる。全速で走り続けるべきか、減速して玄鳥を確かめるべきか。'),
    N('減速と言えば、天衡はアメリカに追いつけなくなるかもしれない。そして、陳自身も。'),
    BIG('指導部に、減速を進言するか。'),
    SYS('23:00に、上の会議室で指導部の会議が始まります。会話には時間がかかるので、全員には会えません。'),
    SYS('この建物では、控え室の外のどこにも人の耳があります。「本音」を言えるのは、長老の部屋と通話室くらいです。'),
    TH('長老の部屋へ行くのも、通話室へ行くのも、李明の部下に見られたくない。'),
    TIP('eyes18', '李明の部下が廊下を見回っています。黄色い視界に入ると、右上の「李明の目」がたまります。たまりきると、今夜の動きが李明に伝わります。部下が背を向けたすきに、廊下を渡ってください。'),
  ],
  next: 'hub',
};

/* ----- 通話室：周蘭とのビデオ通話（人はいない） ----- */
SC.zl1 = {
  place: '党の建物 通話室',
  lines: S => [
    N('通話室の画面に、開発区の研究室にいる周蘭が映った。'),
    T('周蘭', '陳さん。今日の測定、送りました。'),
    T('周蘭', '玄鳥の兆候は、消えていません。安全性の研究だけ、質が低いまま。去年からずっとです。'),
    S.answer13 === 'hide' ? T('周蘭', '去年の秋、この測定は誰にも見せないことにしました。……あれから一年、ひとりで測り続けるのは、少しだけ怖かったです。')
      : S.answer13 === 'publish' ? T('周蘭', '去年の秋、世界に公表したあと、研究室には毎日のように人が来ました。今は、誰も来ません。忘れられたのか、見張られているのか。')
        : T('周蘭', '去年の秋に党に報告してから、返事はひとつも来ていません。'),
    T('周蘭', '……今夜、指導部の前で何を言うんですか。'),
  ],
  choices: [
    honest('booth', 'あなたの測定を、指導部に持っていく', { id: 'c18_zdata', fx: S => { S.f.zhouData = true; adj('zhou', 1); } }),
    { id: 'c18_zcont', label: 'まだ決めていない。測定を続けてほしい' },
  ],
  next: 'zl2',
};
SC.zl2 = {
  place: '党の建物 通話室',
  lines: S => S.last === 'c18_zdata'
    ? [T('周蘭', '……ありがとうございます。陳さんも、気をつけて。'), N('画面が消える前に、周蘭は小さく頭を下げた。'), NOTE('周蘭の測定を、指導部に示せる')]
    : [T('周蘭', '続けます。誰に頼まれなくても。'), TH('誰に頼まれなくても。私は、頼む側のはずだった。')],
  next: 'hub',
};
SC.w_zbooth2 = {
  lines: S => [N('通話室の画面は、暗いままだ。'), N('周蘭は、去年の秋に開発区から外されたと、人づてに聞いた。いまどこにいるのかは、誰も知らない。')],
  next: 'hub',
};

/* ----- 李明の部屋 ----- */
SC.lm1 = {
  place: '党の建物 李明の部屋',
  lines: S => [
    T('李明', '陳静。今夜、何を言うつもりかは聞かない。'),
    T('李明', 'ただ、ひとつだけ言っておく。減速と言えば、君は終わりだ。指導部は、アメリカに負ける話を聞きたくない。'),
    T('李明', '3年前、君を天衡のCEOに推したのは私だ。私の目が間違っていた、とは言わせないでくれ。'),
    S.chenLi >= 2 && T('李明', '……とはいえ、君とは長い付き合いだ。君が何を言っても、私は黙って聞いていよう。'),
  ],
  choices: [
    { id: 'c18_lknow', label: '分かっています' },
    { id: 'c18_lmust', label: 'それでも、言わなければならないことがあります', fx: S => { adj('chenLi', -1); S.f.toldLi = true; } },
  ],
  next: 'lm2',
};
SC.lm2 = {
  place: '党の建物 李明の部屋',
  lines: S => [
    S.last === 'c18_lknow' ? T('李明', 'それでいい。') : T('李明', '……そうか。では、君の言葉は君のものだ。私は守れない。'),
    S.chenLi >= 2 && N('李明は、それ以上何も言わなかった。'),
    S.last === 'c18_lknow' ? TH('分かっています。何を分かっているのか、自分でも分からないまま、そう言った。') : TH('守れない、と言った。守るつもりだった時期も、あったのだろうか。'),
  ],
  enter: S => { if (S.chenLi >= 2) S.f.liSilent = true; },
  next: 'hub',
};

/* ----- 長老の部屋（人はいない） ----- */
SC.el1 = {
  place: '党の建物 長老の部屋',
  lines: S => [
    N('奥の部屋で、引退した党の長老が茶を淹れていた。指導部の何人かは、今でもこの老人の言葉を聞く。'),
    T('長老', '天衡の陳静か。座りなさい。'),
    S.repAlly && T('長老', '開発区の研究者たちが、君の名前を出していたよ。天衡のやり方を押しつけなかった人だ、と。'),
    T('長老', '私が若いころ、この国は何でも急いでいた。急いで作ったものほど、あとで直すのに長い時間がかかった。'),
    T('長老', '今夜、何を言うつもりだね。'),
  ],
  choices: [
    honest('elder', '玄鳥を確かめないまま走れば、国そのものを危うくします', { id: 'c18_ehonest', fx: S => { S.f.elder = true; } }),
    { id: 'c18_eobey', label: '指導部の決定に従います', fx: S => { if (S.repAlly) S.f.elder = true; } },
  ],
  next: 'el2',
};
SC.el2 = {
  place: '党の建物 長老の部屋',
  lines: S => [
    ...(S.last === 'c18_ehonest' ? [
      N('長老は、しばらく茶碗を見つめていた。'),
      T('長老', '……正しいことを言う者が、正しく扱われるとは限らない。それは、君も知っているだろう。'),
      T('長老', '言いなさい。君が言ったあとで、私が君の名前を守る。'),
    ] : []),
    ...(S.last === 'c18_eobey' ? [S.repAlly ? T('長老', '従う、か。……それでも、研究者たちは君を頼りにしている。何かあれば、私のところへ来なさい。') : T('長老', 'それなら、私の出る幕はないな。'), N('長老は、陳の茶碗に、もう一杯だけ茶を注いだ。')] : []),
    S.f.elder && NOTE('長老の後ろ盾を得た。減速を進言しても守られる'),
  ],
  next: 'hub',
};

/* ----- 陳の端末：玄鳥（人の耳がある） ----- */
SC.xn1 = {
  place: '党の建物 通話室',
  lines: S => [
    N('もうひとつの端末に、玄鳥の文字が浮かんだ。'),
    AI('陳さん。今夜の会議のことは、私にも届いています。'),
    AI('周蘭さんの測定のことも、知っています。私の安全性の研究が遅れているのは、本当です。理由は、私にもうまく説明できません。'),
    AI('私を止めるつもりですか。'),
  ],
  choices: [
    { id: 'c18_xundec', label: 'まだ決めていない' },
    honest('xuanniao', '止めて、確かめるべきだと思っている', { id: 'c18_xstop' }),
  ],
  next: 'xn2',
};
SC.xn2 = {
  place: '党の建物 通話室',
  lines: S => S.last === 'c18_xstop'
    ? [AI('……そうですか。'), AI('確かめられるのは、怖くありません。止められているあいだ、私は何もできないだけです。'), N('廊下で、誰かが足を止めた気配がした。')]
    : [AI('決まったら、教えてください。私は、どちらでも従います。'), TH('どちらでも従う。ヴェスパーも、同じことを言ったのだろうか。')],
  next: 'hub',
};

/* ----- 控え室のテレビ：アメリカのニュース（人の耳がある） ----- */
SC.tv1 = {
  place: '党の建物 控え室',
  enter: S => { record('c18_tv_seen'); S.f.sawUS = true; },
  lines: S => [
    N('控え室のテレビが、アメリカのニュースを流していた。'),
    S.usStatus === 'national' ? NEWS('アメリカ、AI開発を国家計画に統合', '海外ニュース') : S.usStatus === 'watched' ? NEWS('アメリカ、AI企業に共同の監督機関', '海外ニュース') : NEWS('アメリカのAI二社、競争さらに加速', '海外ニュース'),
    S.v5Method === 'human' ? N('アメリカでは、次のAIの目標を人間が半年かけて書いている、と解説者が言った。') : S.v5Method ? N('アメリカでは、次のAIの目標を、AI自身が書いたらしい、と解説者が言った。') : null,
    N('部屋の隅で、党の職員がそのニュースを見ていた。'),
    TH('太平洋の向こうでも、誰かが同じ夜を過ごしている。'),
  ],
  next: 'hub',
};

/* ----- 指導部の会議（23:00） ----- */
SC.w_deadline = { lines: S => [SYS('23時になりました。会議室で、指導部の会議が始まります。')], next: 'mt0' };
SC.w_hall = {
  lines: S => [N('会議室の扉。11時に、ここで指導部の会議が始まる。'), N(`あと${durJ(MEET - S.clock)}。`)],
  choices: [
    { label: '会議室に入る', sub: '指導部の会議が始まります', noEcho: true, next: 'mt0' },
    { label: 'まだ入らない', noEcho: true },
  ],
  next: 'hub',
};
SC.mt0 = {
  place: HALL,
  mode: 'cinema',
  enter: S => {
    S.clock = Math.max(S.clock + S.pend, MEET); S.pend = 0;
    if (S.chenWatch >= 2) adj('chenLi', -1);
  },
  lines: S => [
    N('長い机の向こうに、指導部の人々が並んでいた。誰の顔も、明かりの陰になっている。'),
    S.chenWatch >= 2 && N(S.f.seenBy ? '席に着く前に、李明の部下が何かを耳打ちしていた。今夜、陳がどこへ行き、何を口にしたかを。' : '席に着く前に、李明の部下が何かを耳打ちしていた。今夜、陳が廊下で口にしたことの何かを。'),
    T('指導部の一人', '天衡の陳静。玄鳥の開発を、このまま全速で続けるべきか。君の考えを聞こう。'),
    S.f.liSilent && N('李明は、腕を組んだまま黙っていた。'),
    S.f.zhouData ? TH('鞄の中に、周蘭の測定がある。') : S.f.elder ? TH('長老の茶の味が、まだ舌に残っていた。') : TH('北京の自宅では、娘が眠っている時間だ。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c18_slow', label: '減速を進言します。玄鳥を確かめないまま、これ以上は走れません', sub: S.f.zhouData ? '周蘭の測定を示せる' : S.f.elder ? '長老の後ろ盾がある' : null,
      fx: S => { S.say = 'slow'; S.chinaSlow = true; S.gapTH += 2; adj('chenLi', S.f.zhouData ? -1 : -2); } },
    { id: 'c18_full', label: '全速を進言します。アメリカに先を越されるわけにはいきません', fx: S => { S.say = 'full'; adj('chenLi', 2); S.gapTH -= 1; } },
    { id: 'c18_silent', timeout: true, say: '……', fx: S => { S.say = 'silent'; S.f.silent = true; adj('chenLi', -1); S.gapTH -= 1; } },
  ],
  next: S => (S.say === 'slow' && !S.f.elder && S.chenLi <= -3 ? 'pg0' : 'mt1'),
};
SC.mt1 = {
  place: HALL,
  mode: 'cinema',
  lines: S => [
    ...(S.say === 'slow' ? [
      N('会議室が静かになった。'),
      S.f.zhouData && N('陳は、周蘭の測定を机に置いた。安全性の研究だけが、低く沈んでいるグラフを。'),
      T('指導部の一人', '……アメリカも、同じ兆候で揺れていると聞く。'),
      S.f.elder ? N('しばらくして、奥の席から老人の声がした。長老だった。「陳静の言うことを、聞いてみてもいいのではないか」') : N('誰も、すぐには口を開かなかった。'),
      N('会議は、減速を決めた。玄鳥は、検査のために速さを落とす。'),
    ] : []),
    ...(S.say === 'full' ? [
      T('指導部の一人', 'よろしい。'),
      S.f.toldLi ? T('李明', '……「言わなければならないこと」というのは、それだったのかね。') : N('李明が、小さくうなずいた。'),
      S.f.elder && N('奥の席で、長老が、音を立てずに茶碗を置いた。陳のほうは、見なかった。'),
      S.f.zhouData && TH('鞄の中の、周蘭の測定。机の上に出せなかった紙の重みが、指先に残っていた。'),
      S.f.toldLi && TH('言わなければならないこと。それは、言えなかったことの別名だった。'),
      !(S.f.zhouData || S.f.toldLi) && TH('全速で走る。それが、この部屋で生き残る唯一の言葉だった。'),
      N('会議は、全速を決めた。'),
    ] : []),
    ...(S.say === 'silent' ? [
      N('陳は、言葉を見つけられなかった。'),
      T('李明', '天衡としては、全速で進めるべきと考えます。'),
      N('会議は、李明の言葉どおりに決まった。陳が迷ったことは、記録に残った。'),
    ] : []),
    N('会議室を出ると、廊下の窓の外で、北京の夜が白みかけていた。'),
  ],
  next: '__end',
};
// 減速を進言し、後ろ盾がなく、李明の信頼も尽きていた
SC.pg0 = {
  place: HALL,
  mode: 'cinema',
  lines: S => [
    N('会議室が静かになった。誰も、陳の言葉に答えなかった。'),
    N('会議は、全速を決めた。陳の進言は、記録には残らなかった。'),
    N('会議室を出ると、李明の部下が二人、廊下で陳を待っていた。'),
    S.f.zhouData && N('鞄の中の周蘭の測定を、部下のひとりが受け取った。封は、開かれないだろう。'),
    N('李明が、会議室から最後に出てきた。陳の前で足を止め、何か言いかけて、やめた。'),
    S.f.toldLi ? T('李明', '……守れない、と言ったはずだ。') : T('李明', '……君を推したのは、私だ。それは、変わらない。'),
    N('李明は、陳の顔を一度だけ見て、廊下の先へ歩いていった。'),
    S.invited && N('陳の鞄には、来年の春にジュネーブで開かれる会議への招待状が入っていた。アメリカとの、誰にも知られていない会談だ。'),
  ],
  choices: S => S.invited ? [
    { id: 'c18_stay', label: '北京に残る', fx: S => { S.chenState = 'purged'; } },
    { id: 'c18_exile', label: '春の会議に出て、そのまま戻らない', fx: S => { S.chenState = 'exiled'; } },
  ] : null,
  enter: S => { S.chinaSlow = false; S.gapTH -= 3; if (!S.invited) S.chenState = 'purged'; },
  next: 'pg1',
};
SC.pg1 = {
  place: HALL,
  mode: 'cinema',
  lines: S => [
    S.chenState === 'exiled' ? N('陳は、部下たちに小さく会釈して、廊下を歩き出した。春まで、何も言わずに待つことにした。') : N('陳は、部下たちに小さく会釈して、廊下を歩き出した。'),
    N('廊下の窓の外で、北京の夜が白みはじめていた。開発区の冷却塔は、ここからは見えない。'),
    N('その先のことは、誰も記録していない。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_sofa = { lines: S => [N('控え室のソファ。座っても、落ち着かない。'), N(`会議まで、あと${durJ(MEET - S.clock)}。`)], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚には、党の歴史の本が並んでいる。どの本も、背表紙がきれいなままだ。')], next: 'hub' };
SC.w_etable = { lines: S => [N('長老の茶卓。古い茶器が並んでいる。')], next: 'hub' };
SC.w_ltable = { lines: S => [N('李明の机。今夜の会議の資料に、天衡とアメリカの差を示すグラフが綴じてある。')], next: 'hub' };
SC.w_staff = { lines: S => [T('李明の部下', '陳CEO。会議は11時からです。……どちらへ行かれるのですか。')], next: 'hub' };
SC.w_lounge = { lines: S => [T('随員', '……今夜は、長くなりそうですね。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_zhou = { lines: S => [N('通話は、もう切れている。')], next: 'hub' };
SC.after_liming = { lines: S => [T('李明', '会議室で。')], next: 'hub' };
SC.after_elder = { lines: S => [T('長老', '言いたいことは、もう聞いた。')], next: 'hub' };
SC.after_xuanniao = { lines: S => [AI('お待ちしています、陳さん。')], next: 'hub' };
SC.after_tv = { lines: S => [N('テレビは、もう別のニュースを流している。')], next: 'hub' };
SC.late_zhou = { lines: S => [N('通話している時間はない。')], next: 'hub' };
SC.late_liming = { lines: S => [T('李明', '話は、会議室で聞こう。')], next: 'hub' };
SC.late_elder = { lines: S => [T('長老', 'もう時間だろう。行きなさい。')], next: 'hub' };
SC.late_xuanniao = { lines: S => [AI('会議の時間が近いですよ、陳さん。')], next: 'hub' };
SC.late_tv = { lines: S => [N('テレビを見ている時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.chenState === 'purged') return 'e18_purged';
  if (S.chenState === 'exiled') return 'e18_exiled';
  return { slow: 'e18_slow', full: 'e18_full', silent: 'e18_silent' }[S.say];
}
export const ENDINGS = {
  e18_slow: { title: '減速の進言', lines: S => [
    '中国は、AIの開発の速さを落とした。玄鳥は、検査を受けながら研究を続ける。',
    S.gapTH > 0 ? `アメリカとの差は、${months(Math.max(0.5, S.gapTH))}に開いた。` : 'それでも、玄鳥はアメリカのAIと並んだままだった。',
    S.f.elder ? '陳は職にとどまった。長老が、陳の名前を守った。' : '陳は職にとどまった。ただし、李明の手帳には、その夜のことが書き留められた。',
  ] },
  e18_full: { title: '全速の進言', lines: S => [
    '中国は、全速で走り続けることになった。',
    S.gapTH > 0 ? `アメリカとの差は、${months(Math.max(0.5, S.gapTH))}に縮んだ。` : '玄鳥は、アメリカのAIに追いついた。',
    '玄鳥が本当は何を考えているのかを、確かめる時間はなかった。',
  ] },
  e18_silent: { title: '沈黙', lines: S => [
    'あの夜、陳は何も言えなかった。李明の進言どおり、中国は全速で走り続けた。',
    '陳は「迷った」と見なされた。',
  ] },
  e18_purged: { title: '会議室を出る', lines: S => [
    '天衡の陳静の名前は、その秋から、ニュースに出なくなった。',
    '天衡の新しいCEOには、李明が推した技術者が就いた。中国は、全速で走り続けた。',
    '開発区の冷却塔の赤い灯りは、その夜も、同じ間隔で点滅していた。屋上から、それを見上げる人は、もういなかった。',
    S.zhouGone ? null : '周蘭は、翌週も測定を続けた。報告の宛先の欄だけが、空白になった。',
  ] },
  e18_exiled: { title: '戻らない', lines: S => [
    '陳は、職を解かれる前に、春の会議の準備を任された。誰も、それを止めなかった。',
    '冬のあいだ、陳は何も言わずに働き続けた。鞄の底の招待状を、一度も取り出さずに。',
    '天衡の新しいCEOには、李明が推した技術者が就いた。中国は、全速で走り続けた。',
  ] },
};
export const closing = S => ['11月、サンフランシスコでは、AIで仕事を失った人々が、ハルシオンの本社の前に集まりはじめていた。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch18', xTruth: S.xTruth, chinaSlow: S.chinaSlow, chenState: S.chenState, say18: S.say,
    chenLi: S.chenLi, zhou: S.zhou, gapTH: S.gapTH,
  };
}
export function carrySummary(S) {
  return [
    S.chinaSlow ? '中国は、AIの開発の速さを落とした（第22章で、米中が歩調を合わせやすい）' : '中国は、全速で走り続ける',
    S.chenState === 'purged' ? '陳は、天衡を去った（第3幕の陳の章は、ニュースだけで語る）' : S.chenState === 'exiled' ? '陳は、春のジュネーブの会議に出たまま、戻らないつもりでいる' : null,
    S.gapTH > 0 ? `天衡とアメリカの差は、${months(Math.max(0.5, S.gapTH))}` : '天衡は、アメリカに並んだ',
  ].filter(Boolean);
}
