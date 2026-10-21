// 第4章「二つの研究所」の物語データ。設計は docs/act1.md。
// 2025年12月。メリディアンのマーサーが、ハルシオンを上回るAIを発表した日。
// ヴォスは18時に、自社の次のAIの公開を早めるか（安全性テストを短くするか）を決める。
import { durJ, leadText, N, T, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 14 * 60 + 30;   // 14:30
export const DECIDE = 18 * 60;       // 18:00 公開の判断
const DRIVE = 30;                    // 倉庫と発表会場のあいだの車

/* ================= flowchart model ================= */
export const ROWS = {
  c4_oka:    { t: 'オカフォー',           g: 'day' },
  c4_gid:    { t: 'ギデオン',             g: 'day' },
  c4_board:  { t: '取締役（電話）',       g: 'day' },
  c4_speech: { t: 'マーサーの演説',       g: 'day' },
  c4_mercer: { t: 'マーサーと話す',       g: 'day' },
  c4_dec:    { t: '公開の判断',           g: 'dec' },
  c4_end:    { t: '結末',                 g: 'end' },
};
export const NODES = {
  c4_oif: ['c4_oka', 'もし早めたら'], c4_opromise: ['c4_oka', '予定どおりの方向で'], c4_omd: ['c4_oka', 'メリディアンの内側'],
  c4_gagree: ['c4_gid', '出すべきだ'], c4_gdoubt: ['c4_gid', '急ぎすぎだ'], c4_gdays: ['c4_gid', '何日短くする'],
  c4_board_seen: ['c4_board', '話を聞いた'],
  c4_sp_seen: ['c4_speech', '演説を聞いた'],
  c4_mpraise: ['c4_mercer', 'すごいものを作った'], c4_mtests: ['c4_mercer', 'テストは？'], c4_mwarn: ['c4_mercer', '急ぎすぎだ'],
  c4_rush: ['c4_dec', '公開を早める'], c4_sched: ['c4_dec', '予定どおり'], c4_pact: ['c4_dec', 'マーサーに約束を持ちかける'], c4_silent: ['c4_dec', '沈黙'],
  e4_rush: ['c4_end', '早めた公開'], e4_veto: ['c4_end', '一度だけの権利'], e4_sched: ['c4_end', '予定どおり'], e4_pact: ['c4_end', '約束'], e4_nopact: ['c4_end', '断られた約束'],
};
export const GROUPS = { day: '午後　14:30–18:00', dec: '公開の判断　18:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// carry は第3章までの結果。ヴォスの章の人間関係（第1章）と、マーサーとの関係（第3章）を受け取る
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'wh',
    board: clamp(c.board || 0, -3, 3), gideon: clamp(c.gideon || 0, -3, 3), okafor: clamp(c.okafor || 0, -3, 3),
    mercer: clamp(c.mercer || 0, -3, 3),
    gapMD: c.gapMD != null ? c.gapMD : 2,
    pledge: c.pledge || null, okaforAt: c.okaforAt || 'halcyon', vetoRight: !!c.vetoRight, forum: !!c.forum,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    release: null, pact: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const ROOM = '旧本社 会議室';
const HALL = 'メリディアン 発表会場';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。サンフランシスコのAI研究所「ハルシオン・ラボ」のCEOだ。'),
    ERA('2025年', S.pledge === 'speed' ? '春、ヴォスは投資家に「最速で作る」と約束した。社員は200人に増え、倉庫の旧本社は手狭になっている。'
      : S.pledge === 'safe' ? '春、ヴォスは投資家に「安全を優先する」と約束した。社員は200人に増え、倉庫の旧本社は手狭になっている。'
        : '春、ヴォスは投資家に何も約束しなかった。それでも社員は200人に増え、倉庫の旧本社は手狭になっている。'),
    ERA('メリディアン', '同じ街のライバル、メリディアン。CEOのグラント・マーサーは、きょう新しいAIを発表する。ハルシオンのAIを上回る、と言われている。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '旧本社',
  dateline: '2025年12月3日　14:30　ハルシオン・ラボ 旧本社',
  mode: 'cinema',
  lines: S => [
    N('倉庫の大きな画面に、メリディアンの発表会場の中継が映っていた。まだ誰も壇に上がっていない。'),
    N('ハルシオンの次のAIは、来月公開する予定だ。公開の前には、6週間の安全性テストがある。'),
    N('ギデオンは、テストを2週間に縮めて、今月中に出すべきだと言っている。'),
    N(`メリディアンとの差は、いまは${leadText(S.gapMD)}。今日の発表で、それが逆転するかもしれない。`),
    BIG('安全性テストを短くしてでも、公開を早めるか。'),
    SYS('18:00に、公開の判断をします。発表会場へは、下の出口から車で30分かかります。'),
    S.okaforAt === 'md' && SYS('オカフォーは、春にメリディアンに入りました。発表会場にいるかもしれません。'),
  ],
  next: 'hub',
};

/* ----- オカフォー（ハルシオンにいる場合：会議室） ----- */
SC.ok1 = {
  place: ROOM,
  lines: S => [
    N('オカフォーは、会議室を自分の机がわりにしていた。ホワイトボードに、テストの項目がびっしり書いてある。'),
    T('オカフォー', 'テストを2週間にすると、何が確かめられなくなるか、書き出しておきました。'),
    T('オカフォー', 'AIが、自分が試されていると気づいたときに、ふるまいを変えるかどうか。それを確かめる項目が、まるごと消えます。'),
    T('オカフォー', '今は、たぶん大丈夫です。でも、「たぶん」で出すのは、これが最初になります。'),
  ],
  choices: [
    { id: 'c4_oif', label: 'もし早めると決めたら、君はどうする？' },
    { id: 'c4_opromise', label: '分かった。予定どおりにする方向で考える', fx: S => { adj('okafor', 1); S.f.promisedSched = true; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: ROOM,
  lines: S => S.last === 'c4_oif'
    ? (S.vetoRight
      ? [T('オカフォー', '入社のときの約束を、覚えていますか。一度だけ、公開を止められる権利。'), T('オカフォー', '使うかもしれません。使いたくはありませんが。'), N('オカフォーは、まっすぐヴォスを見ていた。')]
      : [T('オカフォー', '辞めはしません。でも、記録には残します。テストを縮めたのが、誰の判断だったかを。')])
    : [T('オカフォー', 'ありがとうございます。……「方向で」という言葉も、覚えておきます。')],
  next: 'hub',
};

/* ----- オカフォー（メリディアンにいる場合：発表会場） ----- */
SC.okm1 = {
  place: HALL,
  lines: S => [
    N('展示の机のそばに、見覚えのある顔があった。メリディアンの名札をつけた、マヤ・オカフォーだ。'),
    T('オカフォー', 'ヴォスさん。春の面接以来ですね。'),
    T('オカフォー', '……ここだけの話をします。今日のAIの安全性テストは、10日で終わりました。予定は6週間でした。'),
    T('オカフォー', 'マーサーは、「速さこそ、安全だ」と言っています。私は、そうは思いません。'),
  ],
  choices: [
    { id: 'c4_omd', label: 'いつか、うちに来てくれないか', fx: S => { adj('okafor', 1); S.f.mdInside = true; S.f.invited = true; } },
    { id: 'c4_omd2', label: '教えてくれて、ありがとう', fx: S => { S.f.mdInside = true; } },
  ],
  next: 'okm2',
};
SC.okm2 = {
  place: HALL,
  lines: S => [
    S.f.invited ? T('オカフォー', '……考えておきます。春に断られたのは、私のほうでしたけど。') : T('オカフォー', 'お互い、急ぎすぎないようにしましょう。'),
    NOTE('メリディアンはテストを縮めていた。マーサーとの約束に使える'),
  ],
  next: 'hub',
};

/* ----- ギデオン（研究の一角） ----- */
SC.gd1 = {
  place: '旧本社 研究の一角',
  lines: S => [
    T('ギデオン', 'ダニエル。今出さなければ、顧客を全部持っていかれる。'),
    T('ギデオン', 'メリディアンが今日出すAIは、うちのより少しだけ上だ。来月まで待てば、誰もうちのことなんか覚えていない。'),
    S.pledge === 'speed' && T('ギデオン', '君は投資家に「最速」と約束したんだろう。その約束を、今守らなくていつ守る。'),
    T('ギデオン', 'うちのAIは、私が3年かけて育てた。メリディアンのより劣っているとは、言わせたくない。'),
  ],
  choices: [
    { id: 'c4_gagree', label: '分かっている。出すべきだと思う', fx: S => { adj('gideon', 1); S.f.agreedGideon = true; } },
    { id: 'c4_gdoubt', label: '一度テストを縮めたら、次も縮めることになる', fx: S => adj('gideon', -1) },
    { id: 'c4_gdays', label: 'テストを縮めて、何日早くなる？' },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '旧本社 研究の一角',
  lines: S => [
    S.last === 'c4_gagree' && T('ギデオン', 'よし。テストのチームには、私から話す。'),
    S.last === 'c4_gagree' && TH('テストのチームの顔を、思い浮かべないようにした。'),
    S.last === 'c4_gdoubt' && T('ギデオン', '次のことは、次に考えればいい。今を生き残れなければ、次はない。'),
    S.last === 'c4_gdoubt' && TH('次も、その次も、同じことを言うのだろう。'),
    S.last === 'c4_gdays' && T('ギデオン', '4週間だ。4週間あれば、顧客はまだこっちを向いている。'),
    S.last === 'c4_gdays' && T('ギデオン', '……4週間で、何が変わるかは、私にも分からない。それは認めるよ。'),
  ],
  next: 'hub',
};

/* ----- 自分の机：取締役との電話 ----- */
SC.bd1 = {
  place: '電話　取締役',
  enter: S => { record('c4_board_seen'); },
  lines: S => [
    T('取締役', 'ヴォス。中継は見ているかね。'),
    S.pledge === 'speed' && T('取締役', '春の面談で、君は「最速」を約束した。取締役会は、それを覚えている。'),
    S.pledge === 'safe' && T('取締役', '春の面談で、君は「安全を優先する」と約束した。取締役会は、それを覚えている。……ただし、2番手に落ちないとも言ったはずだ。'),
    S.pledge === 'half' && T('取締役', '春、君はどちらとも言わなかった。今日は、はっきりさせてもらいたい。'),
    T('取締役', '6時の判断を、待っているよ。'),
  ],
  choices: [
    { label: '判断の理由は、数字で説明する', fx: S => { S.f.bdQ = 'numbers'; } },
    { label: 'あなた自身は、どちらがいいと思う？', fx: S => { S.f.bdQ = 'you'; } },
  ],
  next: 'bd2',
};
SC.bd2 = {
  place: '電話　取締役',
  lines: S => (S.f.bdQ === 'numbers'
    ? [T('取締役', '数字なら、取締役会は聞く。'), T('取締役', '……ただ、数字で説明できない判断をしたときにこそ、君がCEOでいる理由が試される。それも覚えておいてくれ。')]
    : [T('取締役', '私か。'), T('取締役', '孫がいてね。あの子が使うAIなら、テストは長いほうがいい。……株主としては、短いほうがいい。'), N('電話の向こうで、取締役は小さく笑った。'), TH('孫と株主。この部屋の誰もが、二つの顔を持っている。')]),
  next: 'hub',
};

/* ----- 発表会場：マーサーの演説 ----- */
SC.sp1 = {
  place: HALL,
  mode: 'cinema',
  enter: S => { S.f.heardSpeech = true; record('c4_sp_seen'); },
  lines: S => [
    N('照明が落ち、壇の上にマーサーが現れた。客席から、拍手が湧いた。'),
    T('マーサー', '今日、私たちは、人間の専門家と同じ速さで考えるAIを、世界に届けます。'),
    T('マーサー', 'よく聞かれます。そんなに急いで、安全なのか、と。'),
    T('マーサー', '答えはこうです。速さこそ、安全だ。いちばん先に着いた者が、ルールを決められるのですから。'),
    N('背後の大きな画面に、ハルシオンのAIとの比較の棒グラフが映った。メリディアンの棒は、ほんの少しだけ長かった。'),
    N('ほんの少しだけ。ヴォスは、その差を目で測っていた。'),
    NOTE('メリディアンとの差は小さい。予定どおりでも取締役会を説得しやすい'),
  ],
  next: 'hub',
};

/* ----- 発表会場：マーサー ----- */
SC.mc1 = {
  place: HALL,
  enter: S => { S.f.metMercer = true; },
  lines: S => [
    N('壇の脇で、マーサーが記者に囲まれていた。ヴォスに気づくと、記者たちを手で払った。'),
    T('マーサー', 'ヴォス！ 敵の陣地まで来てくれるとは。'),
    S.forum && T('マーサー', 'ホワイトハウスの会議以来だな。あの補佐官は、なかなか手強い。'),
    T('マーサー', 'で、どうだった？ うちの新しいAIは。'),
    T('マーサー', '今夜、世界中のニュースが同じ見出しを打つ。「メリディアン、首位に」。ハルシオンの名前は、2段落目だ。'),
  ],
  choices: [
    { id: 'c4_mpraise', label: 'すごいものを作ったな', fx: S => adj('mercer', 1) },
    { id: 'c4_mtests', label: '安全性テストは、どれだけやった？' },
    { id: 'c4_mwarn', label: '急ぎすぎだ、グラント', fx: S => adj('mercer', -1) },
  ],
  next: 'mc2',
};
SC.mc2 = {
  place: HALL,
  lines: S => [
    S.last === 'c4_mpraise' && T('マーサー', 'だろう？ 君のところも、悪くはないがね。'),
    S.last === 'c4_mtests' && T('マーサー', '十分にやったさ。……うちのやり方でね。'),
    S.last === 'c4_mtests' && TH('うちのやり方。それが何なのかは、言わなかった。'),
    S.last === 'c4_mwarn' && T('マーサー', '急がない者から、置いていかれるのさ。'),
    S.last === 'c4_mwarn' && T('マーサー', '……と言いつつ、君に言われると少しだけ堪える。長い付き合いだからかな。'),
    N('マーサーは、また記者たちのほうへ戻っていった。'),
    NOTE('判断のとき、マーサーに「テストを省かない約束」を持ちかけられる'),
  ],
  next: 'hub',
};

/* ----- 移動 ----- */
SC.w_street = {
  lines: S => [N('倉庫の出口だ。車で30分走れば、メリディアンの発表会場に着く。')],
  choices: S => [
    S.clock + DRIVE > DECIDE
      ? { label: '発表会場へ向かう', sub: '判断の時間までに着かない', disabled: true, noEcho: true }
      : { label: '発表会場へ向かう', time: `${DRIVE}分`, noEcho: true, fx: S => { S.travel = { to: 'hall', arrive: 'door' }; S.pend += DRIVE; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_hallExit = {
  lines: S => [N('発表会場の出口だ。車で倉庫に戻れる。')],
  choices: [
    { label: '倉庫に戻る', time: `${DRIVE}分`, noEcho: true, fx: S => { S.travel = { to: 'wh', arrive: 'door' }; S.pend += DRIVE; } },
    { label: 'まだここにいる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_stairs = {
  lines: S => [N('屋上へ続く階段だ。今日は、ひとりで考えている時間はなさそうだ。')],
  next: 'hub',
};

/* ----- 公開の判断（18:00） ----- */
SC.w_deadline = { lines: S => [SYS('18時になりました。公開の判断をします。')], next: 'dc0' };
SC.dc0 = {
  place: S => (S.floor === 'hall' ? '発表会場の外　車の中' : ROOM),
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    S.floor === 'hall'
      ? N('午後6時。発表会場の外に停めた車の中で、ヴォスは会社との電話をつないだ。フロントガラスを、12月の雨が叩いていた。')
      : N('午後6時。会議室に、ギデオンと、テストのチームの責任者たちが集まっていた。'),
    S.floor !== 'hall' && N('泊まりこみのテストのチームの何人かは、寝袋を椅子の背にかけたままだった。'),
    T('ギデオン', 'ダニエル。決めてくれ。今月出すのか、来月まで待つのか。'),
    S.okaforAt === 'halcyon' && T('オカフォー', '……テストを縮めるなら、その判断は記録に残します。'),
    TH('6週間か、2週間か。計画書の上では、たった一行の違いだ。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c4_rush', label: '公開を早める。安全性テストは2週間にする', fx: S => rush(S) },
    { id: 'c4_sched', label: '予定どおり、来月に公開する', sub: S.f.heardSpeech ? 'メリディアンとの差が小さいことを示せる' : null, fx: S => sched(S) },
    S.f.metMercer
      ? { id: 'c4_pact', label: 'マーサーに、互いにテストを省かない約束を持ちかける', sub: S.f.mdInside ? 'メリディアンがテストを縮めたことを知っている' : null, fx: S => pact(S) }
      : { id: 'c4_pact', label: 'マーサーに、互いにテストを省かない約束を持ちかける', sub: 'マーサーと話していない', disabled: true },
    { id: 'c4_silent', timeout: true, say: '……', fx: S => { S.f.silent = true; rush(S); } },
  ],
  next: S => (S.release === 'vetoed' ? 'veto0' : 'dc1'),
};
function rush(S) {
  // 入社のときに「一度だけ止める権利」を約束していれば、オカフォーがそれを使う
  if (S.vetoRight && S.okaforAt === 'halcyon') { S.release = 'vetoed'; S.gapMD -= 1; adj('board', -1); adj('okafor', 1); return; }
  S.release = 'rushed'; S.gapMD += 1; adj('okafor', S.f.promisedSched ? -3 : -2); if (S.pledge !== 'safe') adj('board', 1); adj('gideon', 1);
}
function sched(S) {
  S.release = 'sched'; S.gapMD -= 1; adj('okafor', 1);
  if (S.pledge === 'speed' && !S.f.heardSpeech) adj('board', -1);
}
// マーサーが約束を呑むのは、関係が+1以上のとき（テストを縮めた内情を知っていれば、0でも呑む）
function pact(S) {
  S.release = 'sched';
  if (S.mercer >= (S.f.mdInside ? 0 : 1)) { S.pact = true; adj('mercer', S.forum ? 3 : 2); adj('okafor', 1); }
  else { S.pact = false; S.gapMD -= 1; adj('mercer', -1); }
}
SC.veto0 = {
  place: S => (S.floor === 'hall' ? '発表会場の外　車の中' : ROOM),
  mode: 'cinema',
  lines: S => [
    T('オカフォー', '待ってください。'),
    T('オカフォー', '入社のときの約束を、使います。一度だけ、公開を止められる権利。'),
    N('会議室が静まりかえった。ギデオンが何か言いかけて、やめた。'),
    T('オカフォー', 'テストは、6週間やります。そのあとなら、私は何も言いません。'),
    N('約束は、約束だった。ヴォスは、うなずくしかなかった。'),
  ],
  next: 'dc1',
};
SC.dc1 = {
  place: S => (S.floor === 'hall' ? '発表会場の外　車の中' : ROOM),
  mode: 'cinema',
  lines: S => [
    ...(S.release === 'rushed' ? [
      S.f.silent ? N('ヴォスが黙っているあいだに、ギデオンが決めた。「今月出す。テストは2週間だ」') : T('ギデオン', 'よし。今月出そう。'),
      S.okaforAt === 'halcyon' && N('オカフォーは何も言わずに、テストの項目のいくつかに線を引いた。'),
    ] : []),
    ...(S.release === 'vetoed' ? [T('ギデオン', '……一度だけ、だぞ。次はない。')] : []),
    ...(S.release === 'sched' && S.pact === null ? [T('ギデオン', '来月か。……分かった。君の会社だ。')] : []),
    ...(S.pact === true ? [
      N('ヴォスは、その場でマーサーに電話をかけた。'),
      S.f.mdInside ? T('ヴォス', 'グラント。君のところのテストが10日で終わったことは、知っている。') : T('ヴォス', 'グラント。お互い、テストを省くのはやめにしないか。'),
      T('マーサー', '……君もか。いいだろう。ただし、君のところも同じ条件だ。破ったら、こちらも好きにさせてもらう。'),
    ] : []),
    ...(S.pact === false ? [
      N('ヴォスは、その場でマーサーに電話をかけた。'),
      T('マーサー', 'テストを省かない約束？ 君が遅れているからといって、こちらまで足を止める理由はないね。'),
      N('電話は、一方的に切られた。'),
    ] : []),
    N(S.floor === 'hall' ? '電話を切ると、車の窓の向こうで、発表会場の看板の明かりがひとつずつ消えていった。' : '会議室を出ると、倉庫の大きな画面では、メリディアンの中継がまだ続いていた。'),
    S.release === 'rushed' && S.f.promisedSched && TH('予定どおりにする、とオカフォーに約束した。その約束を飲みこんだのは、メリディアンの背中が見えたからだ。'),
    S.release === 'rushed' && !S.f.promisedSched && TH('4週間を手に入れた。そのかわりに何を確かめずに済ませたのかは、たぶん、ずっと分からないままだ。'),
    S.release === 'sched' && S.f.agreedGideon && TH('出すべきだ、と昼間ギデオンに言った。言った言葉が、胃の奥で重かった。'),
    S.release === 'sched' && !S.f.agreedGideon && TH('棒グラフの、ほんの少しの差。その差と、6週間の確かめる時間を、引き換えにした。'),
    S.release === 'vetoed' && TH('一度きりの権利が、今夜使われた。次に止めたくなったとき、止める手は、もう私のものしかない。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_vdesk = { lines: S => [N('ヴォスの机。次のAIの公開の計画書に、「6週間」と「2週間」の二つの案が並んでいる。'), N(`判断まで、あと${durJ(DECIDE - S.clock)}。`)], next: 'hub' };
SC.w_mtable = {
  lines: S => [N('会議室の机。テストの項目を書いた紙が、何十枚も重なっている。'), N(`判断まで、あと${durJ(DECIDE - S.clock)}。`)],
  choices: [
    { label: 'みんなを集めて、いま判断する', sub: '公開の判断が始まります', noEcho: true, next: 'dc0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_wrack = { lines: S => [N('サーバーの棚。春より、ずいぶん増えた。それでも足りない。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに、「公開：1月」と書いてある。誰かが「1」を消して「12」と書き直し、また消してある。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('給湯の一角。マグは200個に増え、棚に入りきらなくなった。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。紙コップのカワセミの絵が、増えている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンター。メリディアンの発表の資料が、もう刷られている。')], next: 'hub' };
SC.w_boxes = { lines: S => [N('新しい本社への引っ越しの箱だ。春には、38階建てのビルに移る。')], next: 'hub' };
SC.w_logo = { lines: S => [N('壁のカワセミのロゴ。少し、色があせてきた。')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚。AIの教科書の横に、誰かが「安全性テストの手引き」を差しこんでいる。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。12月の雨に備えて、傘が何本も入っている。')], next: 'hub' };
SC.w_bench = { lines: S => [N('屋上のベンチ。今日は、ゆっくり座っている時間はない。')], next: 'hub' };
SC.w_stairsDown = { lines: S => [N('倉庫に戻る階段だ。')], choices: [{ label: '倉庫へ下りる', time: '2分', noEcho: true, fx: S => { S.travel = { to: 'wh', arrive: 'stairs' }; S.pend += 2; } }, { label: 'やめる', noEcho: true }], next: 'hub' };
SC.w_screen = { lines: S => [N('壇の後ろの大きな画面に、メリディアンの緑のロゴが映っている。')], next: 'hub' };
SC.w_booth = { lines: S => [N('展示の机。来場者が、メリディアンのAIに次々と質問を打ちこんでいる。答えは、どれも速い。')], next: 'hub' };
SC.w_emp1 = { lines: S => [T('社員', 'メリディアンの中継、見ました？ ……うちも、すぐ出しますよね？')], next: 'hub' };
SC.w_emp2 = { lines: S => [T('社員', 'テストのチーム、今週はみんな泊まりこみですよ。')], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', 'ハルシオンのヴォスさんですよね？ 今日の発表、どう見ました？')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', 'ハルシオンも、すぐ対抗のAIを出すんですか？')], next: 'hub' };
SC.w_ramirez = { lines: S => [T('ラミレス', '新しい本社の警備の計画を立てています。……人を増やしてくださって、ありがとうございます。')], next: 'hub' };
SC.w_mdstaff = { lines: S => [T('メリディアンの社員', 'ハルシオンの方ですか？ ……どうぞ、ごゆっくり。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_okafor = { lines: S => [T('オカフォー', '6時の判断を、待っています。')], next: 'hub' };
SC.after_okaforMd = { lines: S => [T('オカフォー', 'ここで私と話しているのは、あまりいい目で見られないかもしれません。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '今月だぞ、ダニエル。')], next: 'hub' };
SC.after_board = { lines: S => [N('取締役とは、もう話した。'), N(`判断まで、あと${durJ(DECIDE - S.clock)}。`)], next: 'hub' };
SC.after_speech = { lines: S => [N('演説は、もう終わった。壇の上では、スタッフが片づけをしている。')], next: 'hub' };
SC.after_mercer = { lines: S => [N('マーサーは、記者に囲まれている。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', '話している時間は、もうなさそうですね。')], next: 'hub' };
SC.late_okaforMd = { lines: S => [N('オカフォーと話している時間はない。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '6時だ。会議室で話そう。')], next: 'hub' };
SC.late_board = { lines: S => [N('電話をかけている時間はない。')], next: 'hub' };
SC.late_speech = { lines: S => [N('演説を最後まで聞いている時間はない。')], next: 'hub' };
SC.late_mercer = { lines: S => [N('マーサーと話している時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.release === 'vetoed') return 'e4_veto';
  if (S.pact === true) return 'e4_pact';
  if (S.pact === false) return 'e4_nopact';
  return S.release === 'rushed' ? 'e4_rush' : 'e4_sched';
}
// オカフォーがメリディアンにいた場合、年明けにハルシオンへ移ってくる
const okaforLine = S => (S.okaforAt === 'md'
  ? (S.f.invited ? '年が明けると、オカフォーはメリディアンを辞め、ハルシオンに来た。「発表会場で、誘われましたから」' : '年が明けると、オカフォーはメリディアンを辞めた。テストを縮める会社に、いられなかったのだという。彼女は、ハルシオンに来た。')
  : null);
export const ENDINGS = {
  e4_rush: { title: '早めた公開', lines: S => [
    'ハルシオンの次のAIは、12月のうちに公開された。安全性テストは、2週間だった。',
    `メリディアンとの差は、${leadText(S.gapMD)}になった。顧客は、ハルシオンに戻ってきた。`,
    '何も起きなかった。少なくとも、誰にも分かることは。',
    S.okaforAt === 'halcyon' ? 'オカフォーが線を引いたテストの項目の紙は、会議室のホワイトボードの裏に、テープで貼られたまま残った。' : null,
    okaforLine(S),
  ] },
  e4_veto: { title: '一度だけの権利', lines: S => [
    'オカフォーは、入社のときの約束を使った。テストは6週間、予定どおりに行われた。',
    '取締役会は不満を隠さなかった。それでも、ハルシオンには「止められる人がいる会社だ」という評判が残った。',
    'その冬、ギデオンは、オカフォーと一度も同じ昼食の机に座らなかった。',
    'オカフォーの権利は、もう残っていない。',
  ] },
  e4_sched: { title: '予定どおり', lines: S => [
    'ハルシオンの次のAIは、1月、6週間のテストのあとで公開された。',
    S.f.heardSpeech ? 'メリディアンとの差は、思ったほど開かなかった。演説の棒グラフの差は、ほんの少しだった。' : 'その1か月で、メリディアンとの差は縮まった。',
    '公開の日、テストのチームの寝袋は、ようやく倉庫の隅に片づけられた。',
    okaforLine(S),
  ] },
  e4_pact: { title: '約束', lines: S => [
    'ハルシオンとメリディアンは、互いに安全性テストを省かないと約束した。紙には書かれていない、二人だけの約束だった。',
    'それでも、それは、AIの会社どうしが交わした最初の約束になった。',
    'マーサーは、その約束をどこにも書かなかった。ヴォスは、手帳の最後のページに、日付だけを書いた。',
    okaforLine(S),
  ] },
  e4_nopact: { title: '断られた約束', lines: S => [
    'マーサーは、約束を断った。ハルシオンは予定どおりに公開し、メリディアンとの差は縮まった。',
    'ヴォスは、断られた電話のことを、誰にも話さなかった。',
    okaforLine(S),
  ] },
};
export const closing = S => ['春、ハルシオンは、街の中心に建った38階建ての新しい本社に移る。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch4', release4: S.release, pact: !!S.pact, vetoUsed: S.release === 'vetoed',
    rushed: S.release === 'rushed',
    board: S.board, gideon: S.gideon, okafor: S.okafor, mercer: S.mercer, gapMD: S.gapMD,
    okaforAt: 'halcyon', okaforLate: S.okaforAt === 'md',
  };
}
export function carrySummary(S) {
  return [
    { rushed: '安全性テストを縮めて、公開を早めた（第11章で、オカフォーは前から疑いを持っている）', vetoed: 'オカフォーが「一度だけ止める権利」を使い、テストは予定どおり行われた', sched: '予定どおりの日程で公開した' }[S.release],
    S.pact === true ? 'マーサーと、互いにテストを省かない約束を交わした（第7章の休戦協定の土台）' : S.pact === false ? 'マーサーに約束を断られた' : null,
    S.okaforAt === 'md' ? 'オカフォーは年明けに、メリディアンからハルシオンへ移ってくる' : null,
    `メリディアンとの差は、${leadText(S.gapMD)}`,
  ].filter(Boolean);
}
