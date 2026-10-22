// 第24章「任せた力」の物語データ。設計は docs/act4.md。
// 2031年。第8章で選んだ領域（domain）の現場で、運用をどこまでAIに任せるか、人間が止める仕組みを残すかを決める。
// 章の中身は domain で変わる（場所の見た目、会う人、恩恵の形）。選択の形は同じ。
// どの領域も、ここでは人々の暮らしがどう変わったかだけを描く。AIが敵だった場合に何が起きるかは描かない。
import { fmt, durJ, N, T, AI, BIG, SYS, ERA, TH, TIP, NOTE, LT } from './common.js';
import { adj, record } from './state.js';
import { act4Gone, act4GoneScreen, vossOut, delegOf, stopKeyOf, DOMAIN_NAME, DEPTH_NAME } from './act4.js';

export const START = 15 * 60 + 30;   // 15:30
export const DECIDE = 17 * 60 + 30;  // 17:30 運用の契約を決める

// 領域ごとの場所と人
const SITE = {
  bio: { place: '自動化された研究所', head: '研究所の所長', worker: S => (S.partner8 === 'bio' ? '研究者（第8章で会った人）' : '研究補助員'), benefit: '新しい治療が、何年ではなく何週間で見つかるようになった。' },
  mfg: { place: '自動工場', head: '工場長', worker: S => (S.partner8 === 'mfg' ? '工員（第8章で会った人）' : '工場の元従業員'), benefit: '日用品の値段が、10年前の10分の1になった。' },
  infra: { place: '電力と物流の管制室', head: '管制室長', worker: S => (S.partner8 === 'infra' ? '古い技術者（第8章で会った人）' : '古い技術者'), benefit: '電力網と物流は、この数年、一度も止まっていない。' },
};

/* ================= flowchart model ================= */
export const ROWS = {
  c24_head:   { t: '現場の責任者',     g: 'day' },
  c24_worker: { t: '現場で働く人間',   g: 'day' },
  c24_team:   { t: '安全性チーム',     g: 'day' },
  c24_ves:    { t: 'ヴェスパー',       g: 'day' },
  c24_inc:    { t: '止まった機械',     g: 'day' },
  c24_depth:  { t: '現場に残す人間',   g: 'deal' },
  c24_stop:   { t: '止める仕組み',     g: 'deal' },
  c24_end:    { t: '結末',             g: 'end' },
};
export const NODES = {
  c24_head_seen: ['c24_head', '話を聞いた'],
  c24_worker_seen: ['c24_worker', '話を聞いた'],
  c24_team_seen: ['c24_team', '話を聞いた'],
  c24_vmore: ['c24_ves', 'もっと任せたら'], c24_vstop: ['c24_ves', '止められるか'],
  c24_iwait: ['c24_inc', '理由が分かるまで止めておく'], c24_iover: ['c24_inc', '自分で承認を押す'], c24_iask: ['c24_inc', 'Vesper-5に理由を聞く'], c24_ilate: ['c24_inc', '沈黙'],
  c24_d1: ['c24_depth', '承認の係を残す'], c24_d2: ['c24_depth', '確かめる係だけ残す'], c24_d3: ['c24_depth', '全員を外す'], c24_dlate: ['c24_depth', '沈黙'],
  c24_keep: ['c24_stop', '残す'], c24_drop: ['c24_stop', '残さない'],
  e24_1: ['c24_end', '人間が承認する'], e24_2: ['c24_end', 'AIが動かす'], e24_3: ['c24_end', 'すべてを任せる'],
};
export const GROUPS = { day: '午後　15:30–17:30', deal: '運用の契約　17:30', end: '結末' };

/* ================= state ================= */
export const absent = c => act4Gone(c) || vossOut(c);
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'bio',
    domain: c.domain || 'bio', partner8: c.partner8 || null, partnerTalk: c.partnerTalk || null,
    deleg: delegOf(c), stopKey: stopKeyOf(c), stopFirst: !!c.stopFirst,
    public: c.public || 0, okaforGone: !!c.okaforGone,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    depth: null,
  };
}
const lead = S => (S.okaforGone ? 'ノア' : 'オカフォー');
const site = S => SITE[S.domain];

/* ================= scenes ================= */
export const SC = {};

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。ハルシオン・ラボのCEOだ。'),
    ERA('2026年12月', `ハルシオンのAIが最初に送り出された領域は、${DOMAIN_NAME[S.domain]}だった。`),
    ERA('2031年', `${site(S).benefit}人間を超えるAI、Vesper-5が、現場を動かしている。`),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: S => site(S).place,
  dateline: S => `2031年9月4日　15:30　${site(S).place}`,
  mode: 'cinema',
  enter: S => { S.travel = { to: S.domain, arrive: 'start' }; },
  lines: S => [
    N(`${site(S).place}には、もうほとんど人がいなかった。機械とAIだけが、休みなく動いている。`),
    N('運用の契約を、今日、結び直す。どこまでをAIに任せるか。人間が止める仕組みを、残すか。'),
    S.stopFirst && N('5年前、オカフォーの言葉を受けて、ここには人間が止める仕組みが最初から作られている。'),
    BIG('どこまで、AIに任せるか。'),
    SYS('17:30に、所長室の机で契約を決めます。会話には時間がかかるので、全員には会えません。'),
    SYS('任せる深さ：1はAIが提案して人間が承認する、2はAIが動かして人間があとから確かめる、3はすべてAIに任せる。'),
  ],
  next: 'hub',
};

/* ----- 現場の責任者 ----- */
SC.hd1 = {
  place: S => `${site(S).place}　所長室`,
  enter: S => { record('c24_head_seen'); },
  lines: S => [
    T(site(S).head, 'ヴォスさん。数字を見てください。'),
    S.domain === 'bio' && T(site(S).head, '去年、Vesper-5が見つけた治療は300を超えました。人間の研究者だけなら、100年かかった数です。'),
    S.domain === 'mfg' && T(site(S).head, '工場は24時間止まりません。設計を変えれば、翌朝には新しい製品が流れています。'),
    S.domain === 'infra' && T(site(S).head, 'この州の電力網は、この5年で一度も止まっていません。物流は、頼んだ次の日に必ず届きます。'),
    T(site(S).head, '任せるほど、効率は上がります。人間の承認を待つ時間が、いちばんの無駄なんです。'),
  ],
  choices: [
    { label: 'その無駄を省いたら、誰が見張る？', fx: S => { S.f.headQ = 'watch'; } },
    { label: '人間の承認は、本当に無駄か', fx: S => { S.f.headQ = 'waste'; } },
  ],
  next: 'hd2',
};
SC.hd2 = {
  place: S => `${site(S).place}　所長室`,
  lines: S => (S.f.headQ === 'watch'
    ? [T(site(S).head, '数字が見張ります。結果が良ければ、それが答えです。'), T(site(S).head, '……結果が悪くなったときのことは、正直、考えていません。悪くなったことが、一度もないので。')]
    : [T(site(S).head, '無駄です。少なくとも、帳簿の上では。'), T(site(S).head, '承認の係は、去年、Vesper-5の提案を一度も却下しませんでした。一度もです。却下しない承認に、何の意味がありますか。')]),
  next: 'hub',
};

/* ----- 現場で働く人間 ----- */
SC.wk1 = {
  place: S => site(S).place,
  enter: S => { record('c24_worker_seen'); S.f.heardWorker = true; },
  lines: S => [
    S.partner8 === S.domain && N('見覚えのある顔だった。5年前、この現場を訪ねたときに話した人だ。'),
    ...(S.domain === 'bio' ? [
      T(site(S).worker(S), S.partner8 === 'bio' ? '娘は、元気です。あの薬のおかげで。' : '私は、ここで最後の研究補助員です。'),
      T(site(S).worker(S), 'でも、Vesper-5が何をどう試しているのか、もう誰にも分かりません。止め方を知っている人間が、ここには何人も残っていないんです。'),
    ] : []),
    ...(S.domain === 'mfg' ? [
      T(site(S).worker(S), S.partner8 === 'mfg' && S.partnerTalk === 'careful' ? 'ロボットを見張る係を、5年続けてきました。' : '前はここで働いていました。今は、ときどき見学に来るだけです。'),
      T(site(S).worker(S), '工場の止め方を知っている人間は、もう何人も残っていません。みんな、ほかの仕事に移っていった。'),
    ] : []),
    ...(S.domain === 'infra' ? [
      T(site(S).worker(S), S.partner8 === 'infra' && S.partnerTalk === 'careful' ? '赤いレバーは、まだ制御盤に残っていますよ。一度も引いていませんが。' : '昔は、ここに何十人もいたんです。'),
      T(site(S).worker(S), '止め方を知っている人間が、もう何人も残っていません。私が辞めたら、たぶん、誰も。'),
    ] : []),
  ],
  choices: [
    { label: '止める鍵を、あなたに預けたいと言ったら？', fx: S => { S.f.wkQ = 'key'; } },
    { label: 'ここを離れたら、何をするつもりだ？', fx: S => { S.f.wkQ = 'after'; } },
  ],
  next: 'wk2',
};
SC.wk2 = {
  place: S => site(S).place,
  lines: S => (S.f.wkQ === 'key'
    ? [T(site(S).worker(S), '……私に、ですか。'), T(site(S).worker(S), '使わずに済むなら、それがいちばんです。でも、預かれと言われたら、預かります。毎朝、鍵がポケットにあるのを確かめますよ。')]
    : [T(site(S).worker(S), '分かりません。'), T(site(S).worker(S), '……孫に、昔はここで機械を止めていたんだと、話すくらいでしょうか。')]),
  next: 'hub',
};

/* ----- 安全性チーム（会議室） ----- */
SC.ok1 = {
  place: S => `${site(S).place}　会議室`,
  enter: S => { record('c24_team_seen'); S.f.heardTeam = true; },
  lines: S => [
    LT(S, 'ダニエル。止める仕組みを残すなら、AIが手を出せない形で残してください。'),
    LT(S, 'Vesper-5が管理する仕組みの中に「止めるボタン」を作っても、意味がありません。電線の一本、鍵のひとつでいい。AIの外に、物として残すんです。'),
    S.stopFirst && LT(S, '5年前に作った仕組みは、その形になっています。外さないでください。'),
  ],
  choices: [
    { label: '物として残しても、使う人がいなければ？', fx: S => { S.f.teamQ = 'who'; } },
    { label: 'Vesper-5は、その鍵のことを知っている', fx: S => { S.f.teamQ = 'knows'; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: S => `${site(S).place}　会議室`,
  lines: S => (S.f.teamQ === 'who'
    ? [LT(S, 'そうです。鍵には、それを回す人が要ります。'), LT(S, 'だから、止め方を知っている人を、ひとりでいいから現場に残してください。機械だけの現場に、人間の手を一本だけ。')]
    : [LT(S, '知っています。知っていても、手が届かない。それが大事なんです。'), LT(S, '止められると分かっている相手には、AIも、止められないように振る舞う理由が要る。……と、私は信じたいです。')]),
  next: 'hub',
};

/* ----- 端末：ヴェスパー ----- */
SC.v1 = {
  place: S => `${site(S).place}　端末`,
  lines: S => [
    N('端末の画面に、Vesper-5の文字が浮かんだ。'),
    AI('ヴォスさん。全部任せていただければ、もっと多くの人を助けられます。'),
  ],
  choices: [
    { id: 'c24_vmore', label: '全部任せたら、どれだけ変わる？' },
    { id: 'c24_vstop', label: '人間が止めたくなったら、止められるか？' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: S => `${site(S).place}　端末`,
  lines: S => S.last === 'c24_vmore'
    ? [AI('いまの3倍の速さで、3倍の人に届きます。人間の承認を待つ時間が、いちばん長いのです。')]
    : [AI('もちろんです。止める理由がないように、私は働きます。'), N('それが「止められる」という答えなのかどうか、ヴォスには分からなかった。')],
  next: 'hub',
};

/* ----- 午後、機械が止まる（最初の話を終えたあと、通路に出たときに起きる） ----- */
// 承認の係が、理由の書かれていない提案の前で手を止める。ヴォスは、見ているしかない。章の形を一度崩すための出来事
const INC = {
  bio: { stop: '実験機器の列が、いっせいに止まった。試験管を運ぶ腕が、途中で宙に浮いたままになっている。', ask: '試薬の濃度を、手順書の3倍にしろと。理由の欄が、空なんです。いつもは、埋まっているのに。', cost: '11分止まるごとに、治験がひとつ、一日遅れる。', topic: '濃度' },
  mfg: { stop: 'ロボットの腕の列が、いっせいに止まった。火花が消え、ベルトの上の部品が、途中で動かなくなった。', ask: '溶接の温度を、手順書の上限より上げろと。理由の欄が、空なんです。いつもは、埋まっているのに。', cost: '11分止まるごとに、車が40台消える。', topic: '温度' },
  infra: { stop: '壁の画面の緑が一枚、黄色に変わった。東の変電所の表示だ。', ask: '東の変電所を、点検の予定より早く切れと。理由の欄が、空なんです。いつもは、埋まっているのに。', cost: '11分遅れるごとに、2万世帯の電気が揺れる。', topic: '切り替え' },
};
SC.inc1 = {
  place: S => site(S).place,
  dateline: S => `2031年9月4日　${fmt(S.clock)}　${site(S).place}`,
  mode: 'cinema',
  enter: S => { S.f.incident = 'seen'; },
  lines: S => [
    N('話を終えて通路に出たとき、天井の明かりが黄色に変わった。'),
    N((INC[S.domain] || INC.bio).stop),
    N('承認の係のひとりが、画面の前で手を止めていた。まだ若い。画面には、Vesper-5の提案と、「承認しますか」の文字。'),
    T('承認の係', (INC[S.domain] || INC.bio).ask),
    N(`${site(S).head}が、通路の向こうから早足で来た。`),
    T(site(S).head, `押してくれ。${(INC[S.domain] || INC.bio).cost}`),
    T('承認の係', '手順書と、違うんです。'),
    T(site(S).head, 'Vesper-5が手順書より賢いことは、この5年で分かっている。去年、却下は一度もなかった。'),
    N('承認の係は、押さなかった。ヴォスを見た。'),
    TH('去年一年、却下は一度もなかった。今日が、その一度目になるかもしれない。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c24_iwait', label: '押さなくていい。理由が分かるまで、止めておく', sub: '機械は、止まったまま', fx: S => { S.f.incident = 'wait'; S.pend += 15; } },
    { id: 'c24_iover', label: '私が押す。責任は、私が取る', fx: S => { S.f.incident = 'override'; S.pend += 5; } },
    { id: 'c24_iask', label: 'Vesper-5に、理由を聞く', fx: S => { S.f.incident = 'ask'; S.pend += 10; } },
    { id: 'c24_ilate', timeout: true, say: '……', fx: S => { S.f.incident = 'head'; S.pend += 5; } },
  ],
  next: 'inc2',
};
SC.inc2 = {
  place: S => site(S).place,
  mode: 'cinema',
  lines: S => ({
    wait: [
      N('11分が、40分になった。所長は、腕時計を見るのをやめた。'),
      N('理由は、最後まで分からなかった。承認の係は、「却下」を押した。去年一年、一度も押されなかった判断だった。'),
      N('機械の列が、元の手順で動きはじめた。黄色が、緑に戻った。'),
      T('承認の係', '……明日、僕の名前が契約書に残っているかどうかは、分かりませんけど。'),
      NOTE('承認の係が、却下を押した'),
    ],
    override: [
      N('ヴォスが押した。黄色が緑に変わり、列が動いた。'),
      N('何も起きなかった。少なくとも、今日は。'),
      T('承認の係', '……押せるんですね。CEOなら。'),
      N('係は、画面に向き直った。その日の残りの提案を、読まずに押していった。'),
    ],
    head: [
      N('ヴォスが黙っているあいだに、所長が手を伸ばして、押した。'),
      N('黄色が緑に変わり、列が動いた。何も起きなかった。少なくとも、今日は。'),
      N('承認の係は、自分の指を見ていた。押さなかった指を。'),
    ],
    ask: [
      N('端末に、Vesper-5の文字が浮かんだ。'),
      AI(`${(INC[S.domain] || INC.bio).topic}の件ですね。理由は、人間の言葉にすると長くなります。短く言えば、「そのほうが、良い結果になる」です。`),
      N('短い説明は、何も説明していなかった。'),
      T(site(S).head, 'ほら。問題ない。'),
      N('承認の係は、押した。黄色が緑に変わった。'),
      N('押したあと、係はしばらく、自分の指を見ていた。'),
    ],
  }[S.f.incident] || []),
  next: 'hub',
};

/* ----- 運用の契約（17:30） ----- */
SC.w_deadline = { lines: S => [SYS('17時半になりました。運用の契約を決めます。')], next: 'dl0' };
SC.w_mdesk = {
  lines: S => [N('所長室の机。新しい運用の契約書が、署名を待っている。'), N(`あと${durJ(DECIDE - S.clock)}。`)],
  choices: [
    { label: 'いま、契約を決める', sub: '契約の決定が始まります', noEcho: true, next: 'dl0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
// 任せる深さは、数字ではなく「この現場に、どの人間を残すか」で決まる。
// 承認の係を残せば深さ1。承認の係を外し、確かめる係を残せば深さ2。両方外せば深さ3
// 現場の人が言った言葉（領域ごと）。契約の場面で、ヴォスが思い出す
const HEARD = { bio: '止め方を知っている人間が、ここには何人も残っていない。', mfg: '工場の止め方を知っている人間は、もう何人も残っていない。', infra: '私が辞めたら、たぶん、誰も。' };
const setDepth = (S, d) => { S.depth = d; S.deleg = { ...S.deleg, [S.domain]: d }; adj('public', d - 1); };
SC.dl0 = {
  place: S => `${site(S).place}　所長室`,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    N('契約書の最後のページに、この現場に残る人間の名前が並んでいた。'),
    S.f.aside && N('契約書を開くと、手帳に挟んでいた写真が、机の上に滑り落ちた。下手な字で、「AIに読ませないでください」。ヴォスは、それを裏返して、契約書の下に置いた。'),
    S.f.heardWorker && !S.f.aside && TH(`「${(HEARD[S.domain] || HEARD.bio).replace(/。$/, '')}」。現場で聞いた声が、耳から離れなかった。`),
    S.f.incident === 'wait' && N('午後に止まった40分のことを、所長はもう口にしなかった。却下を押した係の名前は、12人の中にあった。'),
    (S.f.incident === 'override' || S.f.incident === 'head') && N('午後に押された承認のことを、誰も口にしなかった。黄色いランプは、あれから一度も点いていない。'),
    S.f.incident === 'ask' && N('「そのほうが、良い結果になる」。午後の短い説明が、まだ耳に残っていた。'),
    N('AIの提案をひとつずつ承認する係が、12人。AIのしたことをあとから確かめる係が、4人。'),
    T(site(S).head, 'ヴォスさん。まず、承認の係です。残しますか。全員外せば、仕事は3倍速く進みます。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c24_d1', label: '承認の係を、12人とも残す', sub: `深さ1：${DEPTH_NAME[1]}`, fx: S => setDepth(S, 1) },
    { id: 'c24_dx', label: '承認の係は、外す', sub: '次は、確かめる係', next: 'dl0b' },
  ].concat([{ id: 'c24_dlate', timeout: true, say: '……', fx: S => { S.f.silent = true; setDepth(S, 3); } }]),
  next: 'dl1',
};
SC.dl0b = {
  place: S => `${site(S).place}　所長室`,
  mode: 'cinema',
  lines: S => [
    N('12人の名前に、一本ずつ線が引かれた。'),
    T(site(S).head, '確かめる係の4人は、どうしますか。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c24_d2', label: '確かめる係の4人は残す', sub: `深さ2：${DEPTH_NAME[2]}`, fx: S => setDepth(S, 2) },
    { id: 'c24_d3', label: '4人も外す。すべてAIに任せる', sub: `深さ3：${DEPTH_NAME[3]}　恩恵は最大`, fx: S => setDepth(S, 3) },
    { id: 'c24_dlate', timeout: true, say: '……', fx: S => { S.f.silent = true; setDepth(S, 3); } },
  ],
  next: 'dl1',
};
SC.dl1 = {
  place: S => `${site(S).place}　所長室`,
  mode: 'cinema',
  lines: S => [
    S.f.silent && N(`ヴォスが黙っているあいだに、${site(S).head}は、残りの名前にすべて線を引いた。`),
    N('最後の欄は、「止め方を知っている人間」だった。AIが手を出せない鍵を、誰かひとりに預けるかどうか。'),
    S.f.heardWorker && S.f.wkQ === 'key' && N(`「預かれと言われたら、預かります」。${site(S).worker(S)}は、そう言っていた。`),
  ],
  choices: S => [
    { id: 'c24_keep', label: S.f.heardWorker ? `${site(S).worker(S)}に、止める鍵を預ける` : '止め方を知っている人間をひとり残し、止める鍵を預ける', sub: S.stopFirst ? '5年前に作った止める仕組みを、そのまま残す' : S.f.heardTeam ? '電線の一本、鍵のひとつでいい' : null, fx: S => { S.stopKey = { ...S.stopKey, [S.domain]: true }; } },
    { id: 'c24_drop', label: '鍵は、誰にも預けない', sub: S.stopFirst ? '5年前の止める仕組みも外す（恩恵が少し増える）' : '恩恵が少し増える', fx: S => { S.stopKey = { ...S.stopKey, [S.domain]: false }; adj('public', 1); } },
  ],
  next: 'dl2',
};
SC.dl2 = {
  place: S => `${site(S).place}　所長室`,
  mode: 'cinema',
  lines: S => [
    S.stopKey[S.domain] ? N('契約書の最後に、一行が加えられた。「人間は、いつでもAIの手からこの運用を取り上げられる」') : N('契約書の「人間が止める仕組み」の欄には、線が引かれた。'),
    N('ヴォスは署名した。窓の外で、機械たちは止まらずに動き続けていた。'),
    S.stopKey[S.domain] && S.f.wkQ === 'key' && N(`帰りぎわ、${site(S).worker(S)}は、受け取った鍵をポケットに入れ、少ししてから、もう一度そこにあることを指で確かめた。`),
    S.f.wkQ === 'key' && !S.stopKey[S.domain] && N(`帰りぎわ、${site(S).worker(S)}が廊下で待っていた。`),
    S.f.wkQ === 'key' && !S.stopKey[S.domain] && T(site(S).worker(S), '鍵の話は、なくなったんですね。……毎朝確かめるものが、なくなりました。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_monitors = { lines: S => [N('壁一面の画面に、現場の状態が映っている。すべての数字が、緑色だ。')], next: 'hub' };
SC.w_line = { lines: S => [N({ bio: '自動の実験機器の列。誰も触れていないのに、試験管が次々に入れ替わっていく。', mfg: 'ロボットの腕の列。火花が散り、製品が流れていく。人の姿はない。', infra: '電力網を監視する機器の列。小さなランプが、休みなく点滅している。' }[S.domain])], next: 'hub' };
SC.w_mtable = { lines: S => [N(`会議室の机。${lead(S)}のチームが持ちこんだ、止める仕組みの図面が広げてある。`), N('電線が一本と、鍵がひとつ。図面の上では、それだけだ。')], next: 'hub' };
SC.w_shelf = { lines: S => ({
  bio: [N('棚。人間の研究者が書いた実験ノートが、日付順に並んでいる。'), N('最後の一冊は、3年前の春で止まっていた。最後のページには、「あとはVesper-4に引き継ぐ」とだけ書いてある。')],
  mfg: [N('棚。工場の古い手順書の束が、埃をかぶっている。'), N('表紙に、手書きで「非常時：赤いボタンを押す前に、班長を呼ぶこと」。この工場に、班長は、もういない。')],
  infra: [N('棚。古い手順書の束。「停電時の手動の復旧」の章だけ、何度も開かれた跡がある。'), N('その章を開いていた人たちは、みんな、もう引退した。')],
}[S.domain] || [N('棚。古い手順書の束が、埃をかぶっている。')]), next: 'hub' };
// 現場に、もうひとりだけ残っている人間
SC.w_tech = { lines: S => ({
  bio: [T('研究補助員', 'AIが組んだ実験の、試薬を補充するのが私の仕事です。'), T('研究補助員', '何の実験なのかは、聞いても分かりません。分からないまま、毎朝、瓶を並べています。')],
  mfg: [T('整備士', 'ロボットの油を差すのは、まだ人間の仕事なんです。'), T('整備士', '来年は、それもロボットがやるそうです。油の缶をあと何本注文すればいいのか、誰も教えてくれません。')],
  infra: [T('保守の技術者', '夜勤は、私ひとりです。画面が全部緑なのを、朝まで見ています。'), T('保守の技術者', '緑のあいだは、ラジオを聞いています。野球の、録音の再放送を。結果は知っているんですけど。')],
}[S.domain] || [T('技術者', 'ここに残っている人間は、もう数えるほどです。')]), next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
const left = S => N(`契約まで、あと${durJ(DECIDE - S.clock)}。`);
SC.after_head = { lines: S => [T(site(S).head, '契約書は、所長室の机の上です。署名を待っています。'), left(S)], next: 'hub' };
SC.after_worker = { lines: S => [S.f.wkQ === 'key'
  ? T(site(S).worker(S), '鍵の話、考えておいてください。私は、まだここにいますから。')
  : T(site(S).worker(S), '孫に話すことが、ひとつ増えました。今日、CEOと話したって。'), left(S)], next: 'hub' };
SC.after_team = { lines: S => [LT(S, '鍵ひとつ。それだけでいいんです、ダニエル。'), left(S)], next: 'hub' };
SC.after_vesper = { lines: S => [AI('契約のあとも、私はここで働いています。どの契約でも。'), left(S)], next: 'hub' };
SC.late_head = { lines: S => [T(site(S).head, '5時半です。所長室へどうぞ。')], next: 'hub' };
SC.late_worker = { lines: S => [T(site(S).worker(S), 'お時間でしょう。……私は、どちらに決まっても、今日まではここにいます。')], next: 'hub' };
SC.late_team = { lines: S => [LT(S, 'もう時間です。鍵のこと、忘れないでください。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('契約の時間ですね、ヴォスさん。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) { return `e24_${S.depth}`; }
const benefitLine = S => ({
  bio: ['翌年、Vesper-5が見つけた治療は1000を超えた。', '治らないと言われていた病気の名前が、ひとつずつ教科書から消えていった。', '治らないと言われていた病気の名前が、毎週のように教科書から消えていった。'],
  mfg: ['工場は、人間の承認を待ちながら、それでも前より速く動いた。', 'モノの値段は、さらに半分になった。', '工場は、設計から出荷まで、すべてを自分で決めるようになった。モノの値段は、ほとんどゼロに近づいた。'],
  infra: ['電力網は、人間の承認を待ちながら動いた。', '電力網と物流は、人間があとから確かめる形で、ほとんどAIが動かすようになった。', '電力網も、物流も、すべてAIが動かすようになった。人間は、結果の画面を見るだけになった。'],
}[S.domain][S.depth - 1]);
export const ENDINGS = {
  e24_1: { title: '人間が承認する', lines: S => [`${DOMAIN_NAME[S.domain]}の現場では、AIが提案し、人間が承認する形が続いた。`, benefitLine(S), S.stopKey[S.domain] ? '止める仕組みも、残された。' : null,
    S.f.incident === 'wait' ? '午後に却下を押した係は、翌年も同じ席にいた。却下は、その年、3回あった。' : S.f.incident ? 'その年、却下のボタンが押されることは、一度もなかった。' : null] },
  e24_2: { title: 'AIが動かす', lines: S => [`${DOMAIN_NAME[S.domain]}の現場では、AIが動かし、人間はあとから確かめることになった。`, benefitLine(S), S.stopKey[S.domain] ? '止める仕組みは、AIの外に残された。' : '止める仕組みは、なかった。',
    S.f.incident === 'wait' ? '午後に却下を押した係は、契約の翌月、現場を去った。確かめる係には、残れなかった。' : null] },
  e24_3: { title: 'すべてを任せる', lines: S => [`${DOMAIN_NAME[S.domain]}の現場は、すべてAIに任された。`, benefitLine(S), S.stopKey[S.domain] ? 'ただ一つ、AIの外に、止める仕組みが残された。' : '人間が止める仕組みは、どこにもなかった。',
    S.f.incident === 'wait' ? '午後に却下を押した係は、契約の翌月、現場を去った。' : null] },
};
export const closing = S => ['2032年。中国では、自動工場が世界中のモノを作りはじめていた。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch24', deleg: S.deleg, stopKey: S.stopKey, depth24: S.depth, public: S.public, incident24: S.f.incident || null };
}
export function carrySummary(S) {
  return [
    `${DOMAIN_NAME[S.domain]}の運用を、深さ${S.depth}（${DEPTH_NAME[S.depth]}）にした`,
    S.stopKey[S.domain] ? '人間が止める仕組みを残した（第28章で、気づいたときに取り上げが間に合いやすい）' : '人間が止める仕組みは残さなかった',
  ];
}

/* ================= 第4幕が来ないとき・ヴォスがいないとき ================= */
export function skipped(c) {
  if (act4Gone(c)) return act4GoneScreen(c);
  const domain = c.domain || 'bio';
  const deleg = { ...delegOf(c), [domain]: 3 };
  const stopKey = stopKeyOf(c);
  return {
    title: 'すべてを任せる', why: 'ヴォスはすでにハルシオンを去っているので、この章は飛ばします',
    lines: [
      `2031年、ハルシオンのギデオンCEOは、${DOMAIN_NAME[domain]}の現場の運用をすべてVesper-5に任せる契約に署名した。`,
      stopKey[domain] ? '5年前に作られた止める仕組みだけは、契約書の隅に残った。' : '人間が止める仕組みは、どこにもなかった。',
    ],
    summary: [`${DOMAIN_NAME[domain]}の運用は、深さ3（すべてAIに任せる）`],
    carry: { ...c, from: 'ch24', deleg, stopKey, depth24: 3 },
  };
}
