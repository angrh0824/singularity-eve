// 第27章「選挙」の物語データ。設計は docs/act4.md。
// 2032年、大統領選挙の1か月前。AIが演説や映像をいくらでも作れる時代に、選挙をどう守るか。ケイン自身は、どこを目指すか。
// 政府のAIで「情報を整える」を選ぶと、のちに明るみに出たとき、ケインは裁かれる（終幕で決まる）。
import { durJ, N, T, NEWS, BIG, SYS, ERA, TH, TIP } from './common.js';
import { adj, record } from './state.js';
import { act4Gone, act4GoneScreen, kaneOut } from './act4.js';

export const START = 15 * 60;   // 15:00
export const DECIDE = 17 * 60;  // 17:00 大統領への進言

/* ================= flowchart model ================= */
export const ROWS = {
  c27_elec:   { t: '選挙管理の担当者',   g: 'day' },
  c27_camp:   { t: '大統領の選挙陣営',   g: 'day' },
  c27_price:  { t: 'プライス上院議員',   g: 'day' },
  c27_press:  { t: 'テレビ局の記者',     g: 'day' },
  c27_rule:   { t: '選挙とAI',           g: 'oval' },
  c27_run:    { t: 'ケイン自身',         g: 'oval' },
  c27_end:    { t: '結末',               g: 'end' },
};
export const NODES = {
  c27_elec_seen: ['c27_elec', '話を聞いた'],
  c27_cno: ['c27_camp', '断る'], c27_cmaybe: ['c27_camp', '考えておく'],
  c27_price_seen: ['c27_price', '話を聞いた'],
  c27_press_seen: ['c27_press', '噂を聞いた'],
  c27_rules: ['c27_rule', '全員に同じ厳しいルール'], c27_nothing: ['c27_rule', '何もしない'], c27_tune: ['c27_rule', '政府のAIで情報を整える'], c27_late: ['c27_rule', '迷った'],
  c27_run: ['c27_run', '大統領選に出る'], c27_stay: ['c27_run', '出ない'],
  e27_rules: ['c27_end', '同じルール'], e27_nothing: ['c27_end', '強い者の選挙'], e27_tune: ['c27_end', '整えられた情報'],
};
export const GROUPS = { day: '午後　15:00–17:00', oval: '大統領執務室　17:00', end: '結末' };

/* ================= state ================= */
export const absent = c => act4Gone(c) || kaneOut(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'ww',
    kanePC: c.kanePC != null ? Math.max(1, Math.min(10, c.kanePC)) : 6, power: c.power || 0, public: c.public || 0,
    plan: c.plan || 'D',
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    rule: null, run: false,
  };
}

/* ================= scenes ================= */
export const SC = {};
const OVAL = 'ホワイトハウス 大統領執務室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。大統領の国家安全保障担当補佐官だ。'),
    ERA('2032年', '大統領選挙まで、あと1か月。今の大統領は、2期目を目指している。対立候補は、上院議員のプライスだ。2期目が最後なので、4年後の2036年には、大統領の椅子が空く。'),
    ERA('AIと選挙', 'AIは、本物と見分けのつかない演説や映像を、いくらでも作れる。誰が言ったのか分からない言葉が、毎日何億も流れている。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: 'ホワイトハウス 西棟　ケインの執務室',
  dateline: '2032年10月5日　15:00　ホワイトハウス 西棟',
  mode: 'cinema',
  lines: S => [
    N('大統領は、選挙とAIについての方針を、今日のうちに決めたいと言っている。'),
    N('選挙でのAIの使い方に、厳しいルールを課すか。何もしないか。それとも、政府のAIを使って、出回る情報を「整える」か。'),
    BIG('AIが選挙を動かせる時代に、民主主義をどう守るか。'),
    SYS('17:00に、大統領執務室で進言します。会話には時間がかかるので、全員には会えません。'),
    SYS(`いまの持ち点は ${S.kanePC}。持ち点が5以上あれば、ケイン自身が4年後（2036年）の大統領選を目指すと名乗りを上げることもできます。`),
  ],
  next: 'hub',
};

/* ----- 選挙管理の担当者 ----- */
SC.el1 = {
  place: '西棟　廊下',
  enter: S => { record('c27_elec_seen'); S.f.knowsScale = true; },
  lines: S => [
    T('選挙管理の担当者', '補佐官。この1週間だけで、候補者の偽の演説の映像が、2千万本見つかりました。'),
    T('選挙管理の担当者', 'どれも、本物と見分けがつきません。両方の陣営の偽物があります。誰が作ったのかも、もう分からない。'),
    T('選挙管理の担当者', 'ルールを作るなら、両方の陣営に、同じ厳しさで。そうでなければ、ルールそのものが武器になります。'),
  ],
  choices: [
    { label: '本物と偽物を、誰が見分けるの？', fx: S => { S.f.elQ = 'who'; } },
    { label: 'ルールを作っても、守らない者は？', fx: S => { S.f.elQ = 'break'; } },
  ],
  next: 'el2',
};
SC.el2 = {
  place: '西棟　廊下',
  lines: S => (S.f.elQ === 'who'
    ? [T('選挙管理の担当者', 'AIです。偽物を作るのもAIで、見分けるのもAI。'), T('選挙管理の担当者', '……人間にできるのは、どちらのAIを信じるかを決めることだけです。'), TH('どちらのAIを信じるか。担当者の机の二つの画面が、同じ顔で、違うことを話していた。')]
    : [T('選挙管理の担当者', 'います。必ず。'), T('選挙管理の担当者', 'それでも、ルールがあれば、守らなかった者を後から裁けます。ルールがなければ、裁くこともできません。')]),
  next: 'hub',
};

/* ----- 大統領の選挙陣営 ----- */
SC.cp1 = {
  place: '西棟　説明室',
  lines: S => [
    T('選挙陣営の責任者', '補佐官。単刀直入に言います。政府のAIで、世論を落ち着かせてほしいんです。'),
    T('選挙陣営の責任者', '嘘をつけとは言いません。偽物の映像を見つけて消す。正しい情報を、目立つ場所に置く。それだけです。……どれが偽物かは、こちらで判断しますが。'),
  ],
  choices: [
    { id: 'c27_cno', label: 'それは、政府のAIの仕事ではない', fx: S => { S.f.refusedCamp = true; } },
    { id: 'c27_cmaybe', label: '考えておく', fx: S => { S.f.campHope = true; } },
  ],
  next: 'cp2',
};
SC.cp2 = {
  place: '西棟　説明室',
  lines: S => S.last === 'c27_cno'
    ? [T('選挙陣営の責任者', '……大統領は、がっかりされるでしょうね。'), T('選挙陣営の責任者', '補佐官の持ち点が、どこから来ているのか。それを、お忘れにならないように。'), TH('忘れてはいない。だからこそ、断った。')]
    : [T('選挙陣営の責任者', 'ありがとうございます。大統領も、喜ばれます。'), N('責任者は、満足そうに笑った。'), TH('考えておく。その一言で、何かを渡してしまった気がした。')],
  next: 'hub',
};

/* ----- プライス上院議員（大統領選の対立候補） ----- */
SC.pr1 = {
  place: '西棟　ルーズベルト・ルーム',
  enter: S => { record('c27_price_seen'); S.f.heardPrice = true; },
  lines: S => [
    N('対立候補のプライスが、西棟に来ていた。補佐官に会うためだけに。'),
    T('プライス', 'ケイン補佐官。政府のAIを、選挙に使わないでください。'),
    T('プライス', '私が負けるのはかまわない。でも、いちばん強いAIを持つ者が勝つ選挙になったら、この国の選挙は、もう二度と元に戻りません。'),
    T('プライス', '全員に、同じ厳しいルールを。あなたなら、それができる。'),
  ],
  choices: [
    { label: 'あなたが勝っても、同じことを約束できる？', fx: S => { S.f.prQ = 'promise'; } },
    { label: '同じルールなら、大統領は負けるかもしれない', fx: S => { S.f.prQ = 'lose'; } },
  ],
  next: 'pr2',
};
SC.pr2 = {
  place: '西棟　ルーズベルト・ルーム',
  lines: S => (S.f.prQ === 'promise'
    ? [T('プライス', '約束します。私が勝っても、政府のAIで情報を整えることはしない。'), T('プライス', '……あなたに約束するのは、これで何度目でしょうね。数えるのは、もうやめました。'), TH('この人とは、いつも違う側に立って、同じことを考えている。')]
    : [T('プライス', 'かもしれません。'), T('プライス', 'でも、補佐官。負けるかもしれないルールを受け入れられる人だけが、選挙で勝つ資格を持つんだと、私は思っています。')]),
  next: 'hub',
};

/* ----- テレビ局の記者 ----- */
SC.ps1 = {
  place: '西棟　記者控え室',
  enter: S => { record('c27_press_seen'); },
  lines: S => [
    T('記者', '補佐官、ひとつだけ。大統領が2期目で退いたあと、4年後の大統領選に、あなた自身が出るという噂がありますが。'),
    S.kanePC >= 5 ? T('記者', '世論調査では、あなたの名前を挙げる人が、思ったより多いんですよ。') : T('記者', '……まあ、噂ですけどね。'),
  ],
  choices: [
    { label: '出るつもりはない', fx: S => { S.f.saidNo = true; } },
    { label: 'ノーコメント', fx: S => { S.f.noComment = true; } },
  ],
  next: 'ps2',
};
SC.ps2 = {
  place: '西棟　記者控え室',
  lines: S => (S.f.noComment
    ? [T('記者', '補佐官の「ノーコメント」は、5年分の記事を読み返しても、たいてい「イエス」の意味でしたよ。'), N('記者は、にやりと笑って手帳を閉じた。')]
    : [T('記者', '分かりました。「出るつもりはない」。'), T('記者', '……この言葉が記事になるのは、来月かもしれませんね。'), TH('来月。来月の自分が、何を言っているかは分からない。')]),
  next: 'hub',
};

/* ----- 大統領への進言（17:00） ----- */
SC.w_deadline = { lines: S => [SYS('17時になりました。大統領執務室で進言します。')], next: 'ov0' };
SC.w_cos = {
  lines: S => [T('首席補佐官', '大統領は、もう待っている。')],
  choices: [
    { label: '大統領のところへ行く', sub: '進言が始まります', noEcho: true, next: 'ov0' },
    { label: 'まだ行かない', noEcho: true },
  ],
  next: 'hub',
};
SC.ov0 = {
  place: OVAL,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    N('大統領は、窓の外の秋の庭を見ていた。'),
    N('壁の画面では、偽の映像の中の大統領が、言ったことのない言葉を話し続けていた。音は消してある。'),
    T('大統領', 'ヴィクトリア。選挙とAIだ。どうする。'),
    N('整えれば、壁の中のこの映像は消える。棚の記録に挟んであった、負けた候補たちの短い演説の写しも、たぶん一緒に要らなくなる。'),
  ],
  timer: 20,
  choices: S => [
    S.kanePC < 2
      ? { id: 'c27_rules', label: '選挙でのAIの使い方に、全員同じ厳しいルールを課す', sub: '持ち点が足りない（2要る）', disabled: true }
      : { id: 'c27_rules', label: '選挙でのAIの使い方に、全員同じ厳しいルールを課す', time: '持ち点 −2', sub: S.f.heardPrice ? '大統領の陣営にも、同じ厳しさで' : null, fx: S => { S.rule = 'rules'; adj('kanePC', -2); S.power -= 2; adj('public', 1); } },
    { id: 'c27_nothing', label: '何もしない', fx: S => { S.rule = 'nothing'; S.power += 1; } },
    { id: 'c27_tune', label: '政府のAIで、出回る情報を「整える」', time: '持ち点 +2', fx: S => { S.rule = 'tune'; adj('kanePC', 2); S.power += 3; } },
    { id: 'c27_late', timeout: true, say: '……', fx: S => { S.rule = 'nothing'; S.f.hesitated = true; S.power += 1; } },
  ],
  next: S => (S.kanePC >= 5 ? 'ov1' : 'ov2'),
};
SC.ov1 = {
  place: OVAL,
  mode: 'cinema',
  lines: S => [
    S.rule === 'tune' ? T('大統領', 'よし。……君がいてくれて助かる。') : S.rule === 'rules' ? T('大統領', '自分の陣営まで縛るのか。……君らしい。') : T('大統領', '何もしない、か。まあ、それもいい。'),
    N('執務室を出ると、廊下で記者たちが待っていた。'),
    S.f.saidNo ? T('記者', '補佐官。さっきは「出るつもりはない」と伺いましたが。……あらためて、4年後の大統領選に出るおつもりは？') : T('記者', '補佐官、4年後の大統領選に出るおつもりは？'),
  ],
  choices: [
    { id: 'c27_run', label: '出る。2036年に', fx: S => { S.run = true; } },
    { id: 'c27_stay', label: '出ない', fx: S => { S.run = false; } },
  ],
  next: 'ov2',
};
SC.ov2 = {
  place: OVAL,
  mode: 'cinema',
  lines: S => [
    S.kanePC < 5 && (S.rule === 'tune' ? T('大統領', 'よし。……君がいてくれて助かる。') : S.rule === 'rules' ? T('大統領', '自分の陣営まで縛るのか。……君らしい。') : T('大統領', '何もしない、か。まあ、それもいい。')),
    S.run ? N('翌朝の新聞の一面には、ケインの名前が大きく載った。「補佐官、4年後の大統領選へ」') : null,
    S.run && S.f.saidNo && TH('来月かもしれない、と記者は言っていた。来月は、思ったより早く来た。'),
    S.rule === 'tune' && N('その夜から、政府のAIは、出回る情報を静かに「整え」はじめた。何が消され、何が残されたのかを知る人は、ほとんどいない。'),
    ({ rules: TH('自分の陣営まで縛った。縛られた側は、たいてい、縛った者の名前を覚えている。'),
      nothing: TH('何もしない。壁の画面の中の大統領は、言ったことのない言葉を、まだ話していた。'),
      tune: TH('消したのは、偽の映像だけのはずだった。') })[S.rule],
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_kdesk = { lines: S => [N('ケインの机。選挙の世論調査の数字が並んでいる。'), N(`進言まで、あと${durJ(DECIDE - S.clock)}。`)], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚。歴代の選挙の記録が並んでいる。'), N('どの年の記録にも、負けた候補の、短い敗北の演説の写しが挟んである。負けを認める言葉が、この国の選挙を支えてきた。')], next: 'hub' };
SC.w_rtable = { lines: S => [S.f.heardPrice
  ? N('ルーズベルト・ルームの長い机。さっきプライスが座っていた椅子だけが、少し引いたままになっている。')
  : N('ルーズベルト・ルームの長い机。選挙の夜には、いつも誰かが、この机で電話を待っていた。')], next: 'hub' };
SC.w_cosdesk = { lines: S => [N('首席補佐官の机。選挙陣営からの電話の記録が積み上がっている。')], next: 'hub' };
SC.w_btable = { lines: S => [N('説明室の机。偽の演説の映像を集めた資料。')], next: 'hub' };
SC.w_bscreen = { lines: S => [N('壁の画面に、偽の映像が流れている。大統領が、言ったことのない言葉を話している。')], next: 'hub' };
SC.w_ndesk = { lines: S => [N('ンコシの机。'), (S.carryIn || {}).stopHolder === 'none'
  ? N('赤いレバーの写真が留めてあった場所には、ピンの穴だけが残っている。その横に、投票所に並ぶ人々の写真が一枚、新しく留めてあった。')
  : N('赤いレバーの写真は、まだピンで留めてある。その横に、投票所に並ぶ人々の写真が一枚、新しく増えていた。')], next: 'hub' };
SC.w_sitroom = { lines: S => [N('危機管理室へ下りる階段だ。'), N('今日の危機は、地下の部屋ではなく、国じゅうの画面の中で起きている。')], next: 'hub' };
// 今年はじめて投票するインターン。答えは、数値を変えない
SC.w_intern = {
  lines: S => [
    T('インターン', '補佐官。私、今年はじめて投票するんです。'),
    T('インターン', '……どの映像を信じたらいいのか、分からなくて。全部、本物に見えるんです。'),
  ],
  choices: [
    { label: '分からないと言える人が、投票すればいい', fx: S => { S.f.internQ = 'unsure'; } },
    { label: '画面を消して、候補者の話を、自分の耳で聞きに行きなさい', fx: S => { S.f.internQ = 'go'; } },
  ],
  next: 'intern2',
};
SC.intern2 = {
  lines: S => (S.f.internQ === 'unsure'
    ? [T('インターン', '分からないまま、ですか。'), T('インターン', '……そのほうが、ちゃんと考えて選べる気がします。ありがとうございます。'), TH('分からないと言える人が、まだこの建物にいる。')]
    : [T('インターン', '自分の耳で。……集会に行ったこと、一度もないです。'), T('インターン', '今週末、行ってみます。誰の集会でもいいから。'), TH('誰の集会でもいい。その一言が、この国の選挙のいちばん大事なところだ。')]),
  next: 'hub',
};
SC.w_eeob = { lines: S => [N('向かいのビルへの出口。選挙のポスターが、窓に貼られている。')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', '偽の映像のこと、政府はどうするんですか？')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_elec = { lines: S => [T('選挙管理の担当者', 'この会話のあいだにも、偽の映像は、また何万本か増えています。')], next: 'hub' };
SC.after_camp = { lines: S => [S.f.refusedCamp ? T('選挙陣営の責任者', '……まだ、何か？') : T('選挙陣営の責任者', '大統領は、5時のお返事を楽しみにされています。')], next: 'hub' };
SC.after_price = { lines: S => [T('プライス', '同じルールを。私にも、大統領にも。'), T('プライス', '……では、私は選挙に戻ります。負けるかもしれない選挙に。')], next: 'hub' };
SC.after_press = { lines: S => [S.f.noComment ? T('記者', '「ノーコメント」、見出しの候補に入れておきました。') : T('記者', '「出るつもりはない」の件、上司に話したら笑われましたよ。')], next: 'hub' };
SC.late_elec = { lines: S => [T('選挙管理の担当者', '5時ですね。……どうか、両方に同じ厳しさで。')], next: 'hub' };
SC.late_camp = { lines: S => [T('選挙陣営の責任者', '大統領がお待ちです。')], next: 'hub' };
SC.late_price = { lines: S => [T('プライス', '行ってください。答えは、ニュースで聞きます。')], next: 'hub' };
SC.late_press = { lines: S => [T('記者', '補佐官、時間ですね。会見のときに、また。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) { return { rules: 'e27_rules', nothing: 'e27_nothing', tune: 'e27_tune' }[S.rule]; }
export const ENDINGS = {
  e27_rules: { title: '同じルール', lines: S => ['選挙でのAIの使い方に、すべての陣営に同じ厳しいルールが課された。', '大統領の陣営は不満を言った。それでも、偽の映像は少しずつ減っていった。', S.run ? 'ケインは、4年後の大統領選に名乗りを上げた。' : null] },
  e27_nothing: { title: '強い者の選挙', lines: S => [S.f.hesitated ? 'あの部屋で、ケインは答えを出せなかった。政府は何もしなかった。' : '政府は、何もしなかった。', '偽の映像は増え続けた。いちばん強いAIを持つ者の言葉が、いちばん多く届いた。', S.run ? 'ケインは、4年後の大統領選に名乗りを上げた。' : null] },
  e27_tune: { title: '整えられた情報', lines: S => ['政府のAIは、選挙の情報を静かに「整えた」。偽の映像は消えた。それ以外のいくつかも。', '人々は、穏やかな選挙だったと言った。', S.run ? 'ケインは、4年後の大統領選に名乗りを上げた。' : null] },
};
export const closing = S => ['2034年。ハルシオンで、2度目の長い夜が来る。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}), from: 'ch27', rule27: S.rule, kaneManip: S.rule === 'tune', kaneRun: S.run,
    kaneState: S.run ? 'candidate' : (S.carryIn && S.carryIn.kaneState) || 'adviser',
    kanePC: S.kanePC, power: S.power, public: S.public,
  };
}
export function carrySummary(S) {
  return [
    { rules: '選挙でのAIの使い方に、全員同じ厳しいルールを課した', nothing: '選挙とAIについて、何もしなかった（いちばん強いAIを持つ者に有利）', tune: '政府のAIで、選挙の情報を「整えた」（明るみに出れば、ケインは裁かれる）' }[S.rule],
    S.run ? 'ケインは、2036年の大統領選を目指すと名乗りを上げた（終幕で当落が決まる）' : null,
    `政治的な持ち点は${S.kanePC}`,
  ].filter(Boolean);
}

/* ================= 第4幕が来ないとき・ケインがいないとき ================= */
export function skipped(c) {
  if (act4Gone(c)) return act4GoneScreen(c);
  return {
    title: '強い者の選挙', why: 'ケインはもう補佐官ではないので、この章は飛ばします',
    lines: ['2032年の大統領選挙。政府は、選挙とAIについて何もしなかった。', '偽の映像は増え続けた。いちばん強いAIを持つ者の言葉が、いちばん多く届いた。'],
    summary: ['選挙とAIについて、何も決まらなかった'],
    carry: { ...c, from: 'ch27', rule27: 'nothing', kaneManip: false, kaneRun: false, power: (c.power || 0) + 1 },
  };
}
