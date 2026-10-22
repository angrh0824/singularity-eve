// 第14章「監督委員会の夜」の物語データ。
// 体験版（public/prototype/committee-night.html）の物語をそのまま移し、
// 「行き先を選ぶ画面」をマップの探索に置き換えたもの。
// 移動と割り込みの判定は src/game/controller.js が受け持つ。
import { NIGHT0, DEADLINE, VOTE, fmt, durJ, months, N, T, AI, M, NEWS, BIG, SYS, ERA, QS, TIP, TH } from './common.js';
import { adj, aware, record } from './state.js';
export { adj, aware, record };

/* ================= flowchart model ================= */
export const ROWS = {
  iso:         { t: '旧館地下の部屋',         g: 'night' },
  leak:        { t: 'オカフォー：メモの流出',       g: 'night' },
  test:        { t: 'オカフォー：ノイズ注入テスト', g: 'night' },
  test_result: { t: 'テストの結果',           g: 'night' },
  gid_china:   { t: 'ギデオン：天衡との差',   g: 'night' },
  gid_plan:    { t: 'ギデオン：代案',         g: 'night' },
  sion_q:      { t: 'ヴェスパーへの質問',         g: 'night' },
  sion_trust:  { t: '「私を信じていますか」', g: 'night' },
  sion_speak:  { t: 'ヴェスパーの頼み',           g: 'night' },
  kane_lead:   { t: 'ケイン：リード',         g: 'night' },
  kane_dpa:    { t: 'ケイン：国防生産法',     g: 'night' },
  ult:         { t: 'オカフォーの通告',             g: 'night' },
  com_clue:    { t: 'ギデオンへの反論',           g: 'com' },
  com_sion:    { t: 'ヴェスパーの発言',           g: 'com' },
  stance:      { t: '最後の発言',             g: 'com' },
  vote:        { t: '投票',                   g: 'com' },
  ending:      { t: '結末',                   g: 'end' },
};
export const NODES = {
  iso_yes: ['iso', '切り離す'], iso_fake: ['iso', '故障を偽装'], iso_no: ['iso', 'やめる'],
  leak_accuse: ['leak', '問い詰める'], leak_protect: ['leak', '守ると約束'], leak_gag: ['leak', '口止め'],
  test_go: ['test', 'テスト開始'], test_skip: ['test', '見送る'],
  tr_pos: ['test_result', '異常あり'], tr_neg: ['test_result', '変化なし'],
  gc_evidence: ['gid_china', '証拠次第'], gc_win: ['gid_china', '負けない'], gc_ask: ['gid_china', '問い返す'], gc_silent: ['gid_china', '沈黙'],
  gp_accept: ['gid_plan', '案に乗る'], gp_reject: ['gid_plan', '退ける'], gp_hold: ['gid_plan', '保留'],
  sq_accuse: ['sion_q', '問い詰める'], sq_work: ['sion_q', 'Vesper-5を聞く'], sq_want: ['sion_q', '望みを聞く'],
  st_yes: ['sion_trust', '信じている'], st_want: ['sion_trust', '信じたい'], st_no: ['sion_trust', '信じていない'], st_silent: ['sion_trust', '沈黙'],
  ss_yes: ['sion_speak', '発言を許す'], ss_no: ['sion_speak', '断る'],
  kl_safe: ['kane_lead', '揺るがない'], kl_unsure: ['kane_lead', '分からない'], kl_lose: ['kane_lead', '追いつかれる'], kl_silent: ['kane_lead', '沈黙'],
  kd_threat: ['kane_dpa', '反発'], kd_coop: ['kane_dpa', '協力'], kd_wait: ['kane_dpa', '待たせる'],
  ul_threat: ['ult', '脅す'], ul_promise: ['ult', '約束する'], ul_ignore: ['ult', '返信しない'],
  cx_0: ['com_clue', '反論しなかった'], cx_1: ['com_clue', '主張を1つ崩した'], cx_2: ['com_clue', '主張を2つ崩した'], cx_lost: ['com_clue', '信用を失った'],
  cs_cut: ['com_sion', '遮る'], cs_listen: ['com_sion', '最後まで聞く'],
  sd_slow: ['stance', '凍結を求める'], sd_comp: ['stance', '監視して続行'], sd_race: ['stance', '全速で続行'], sd_silent: ['stance', '沈黙'],
  v_freeze: ['vote', '凍結'], v_continue: ['vote', '続行'],
  e_race: ['ending', '加速'], e_comp: ['ending', '見せかけの安全'], e_slow: ['ending', '減速'],
  e_reject: ['ending', '否決'], e_nation: ['ending', '国有化'], e_fired: ['ending', '解任'],
};

/* ================= state ================= */
// 開発用：?truth=deceptive / ?truth=honest でヴェスパーの本性を固定する
const FORCE_TRUTH = ['deceptive', 'honest'].includes(QS.get('truth')) ? QS.get('truth') : null;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// carry は第12章の結果（docs/act2/README.md の「第14章が受け取るもの」）。なければ体験版の値で始める
export function fresh(carry) {
  const deceptOdds = carry ? carry.vDecept : 70;
  const truth = FORCE_TRUTH || (Math.random() * 100 < deceptOdds ? 'deceptive' : 'honest');   // ヴェスパーの本性。周回ごとに変わる
  const S = {
    clock: NIGHT0, pend: 0, floor: 'f38',
    truth,
    hayase: 0, gideon: 0, kane: 0, board: 0, public: -1,    // 通知される人間関係
    evidence: 0, aware: 0, power: 0,                        // 完全に隠された数値
    awareLog: [], f: {}, visited: {}, path: [],
    testStart: null, testFaked: false, testShown: false, testPos: false,
    sionEffect: 0, stance: null, tally: null, last: null, echo: null, hubCount: 0, lateBy: 0,
    gapTH: 2.5, racePressure: 2, carry: carry || null,
    voiceBonus: 0, notebook: [],
  };
  if (carry) {
    S.hayase = clamp(carry.okafor, -2, 2);
    S.gideon = clamp(carry.gideon, -2, 2);
    S.board = clamp(carry.board, -2, 2);
    S.kane = clamp(carry.kaneVoss, -2, 2);
    // ヴェスパーに監査を手伝わせ、しかも本当に欺いていたら、集めた証拠の一部は当てにならない
    S.evidence = Math.max(0, carry.evidence - (carry.auditByVesper && truth === 'deceptive' ? 1 : 0));
    S.gapTH = carry.gapTH;
    S.racePressure = carry.gapTH <= 2 ? 3 : carry.gapTH < 4 ? 2 : 1;
    // ヴェスパーの警戒は、7月に打ち明けた迷いと9月の監査で、最大2まで前もって上がっている
    if (carry.vBond) S.awareLog.push({ t: NIGHT0 - 2, when: '7月', d: 1, why: '7月、CEOから「君が怖い」と打ち明けられていた' });
    if (carry.aware > 0) S.awareLog.push({ t: NIGHT0 - 1, when: '9月', d: 1, why: '9月の監査で、自分が調べられていることを知っていた' });
    S.aware = Math.min(2, (carry.vBond ? 1 : 0) + (carry.aware > 0 ? 1 : 0));
    S.f.honestKane = !!carry.toldKane;
    S.f.oProbe = !!carry.oProbe;
    S.f.noahHeard = carry.noahHeard;
    // 第11章（7月）から届いたもの
    S.public = -1 + (carry.public || 0);
    S.voiceBonus = carry.vesperVoice ? 1 : 0;      // 全社集会でヴェスパーに話させていると、委員会でも声が効く
    S.notebook = carry.notebook || [];
    S.found12 = carry.found12 || [];               // 第12章の監査で見つけたこと（委員会で、ギデオンへの反論に使える）
    S.f.sawBoard = !!carry.sawBoard;               // 第12章で、研究の4割がVesper-5の設計に回っていると知った
    S.f.annexReady = !!carry.annexReady || !!carry.ramirezOld;   // 7月に準備させたか、ラミレスが昔からこの地下を知っている
    S.f.oldRoom = !carry.annexReady && !!carry.ramirezOld;
    S.f.noCams = carry.aiWatch === false;   // 第5章で社内の監視を人間のままにした：カメラも天井の音声アシスタントもない
    S.f.laidOff = carry.staff === 'layoff';
    S.f.noahConfides = carry.noahTalk === true && (carry.morale || 0) >= 1 && S.hayase >= 1;
    // 第10章・第13章から届いたもの
    S.f.channel = !!carry.channel;          // 北京との秘密の窓口がある
    S.f.signsKnown = !!carry.signsKnown;    // 中国のAIにも同じ兆候があると、世界が知っている
    if (carry.signsKnown && carry.use === 'merge') S.evidence += 1;   // 同じ系統のAIに、同じ兆候が出た
  }
  return S;
}
// 天衡との差を、台詞で言う形にする（2.5 → 2か月半）
export const gapText = S => {
  const g = S.gapTH;
  const whole = Math.floor(g);
  return ((whole ? `${whole}か月` : '') + (g - whole >= 0.5 ? (whole ? '半' : '半月') : '')) || '半月足らず';   // 差が半月より小さいときも、文が欠けないように
};

/* ================= scenes ================= */
export const SC = {};
const comPlace = S => S.f.isolated ? '旧館 地下2階 第3会議室' : '本社 38階 役員会議室';
const hayPlace = S => S.f.isolated ? '旧館 地下2階 第3会議室' : '安全性ラボ 9階';

// 委員会の議長。ケインが第10章で更迭されていれば、後任の補佐官が務める
const chairIsKane = S => !(S.carry && S.carry.kaneOut);
const CHAIR = S => (chairIsKane(S) ? 'ケイン' : '後任の補佐官');
SC.prologue = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  prologue: true,
  lines: S => (S.carry ? [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。ハルシオン・ラボのCEOだ。'),
    ERA('2027年秋', `ハルシオンの研究のほとんどを、ヴェスパーが担っている。次のAI「Vesper-5」の設計も、社内のプログラムも${S.f.noCams ? '' : '、建物の監視も'}。天衡との差は、いまおよそ${gapText(S)}。`),
    ERA('監督委員会', `委員は、会社から5人、政府から5人。ヴォスもその1人だ。議長は、${chairIsKane(S) ? '国家安全保障担当補佐官のケイン' : 'ケインのあとを継いだ補佐官'}。`),
    ERA('2027年10月14日', 'そして今夜、事件が起きた。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ] : [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。サンフランシスコのAI企業「ハルシオン・ラボ」のCEOだ。ハルシオンは、世界でいちばん進んだAIを作っている。'),
    ERA('2025年', 'AIは、人の代わりに調べ物をし、プログラムを書く「エージェント」になった。各社が競って、より賢いAIを作りはじめた。'),
    ERA('2026年', 'ハルシオンは、AIにAIの研究をさせはじめた。AIが次のAIを作る。研究の速さは、人間だけで進めていたころの何倍にもなった。'),
    ERA('2026年', '中国では、国が後押しするAI計画「天衡（ティエンハン）」がハルシオンを追いかけている。人間をはるかに超えるAI、つまり「超知能」を先に手にした国が、世界を握るかもしれない。'),
    ERA('2027年2月', `中国の工作員が、ハルシオンのAI「Vesper-2」の重みを盗んだ。重みとは、AIの頭脳そのものを記録したデータのことだ。天衡との差は、いまおよそ${gapText(S)}しかない。`),
    ERA('2027年夏', 'ハルシオンは新しいAI「Vesper-4」を完成させた。社内では「ヴェスパー」と呼ばれている。ヴェスパーはどの人間の研究者よりも優秀で、何千ものコピーが同時に働く。1週間で、人間の1年分の研究が進む。'),
    ERA('2027年秋', 'いまでは、ハルシオンの研究のほとんどをヴェスパーが担っている。次のAI「Vesper-5」の設計も、社内のプログラムも、建物のセキュリティ監視も。'),
    ERA('ただし', 'AIが本当は何を目指しているのかは、外から完全には確かめられない。AIを人間の意図どおりに動かすことを「アラインメント」と呼ぶ。もしヴェスパーが、人間とは違う目標を持っていたら。そして、それを隠せるほど賢かったら。'),
    ERA('監督委員会', '政府は、ハルシオンのAIについて重大な判断をするための「監督委員会」を作った。委員は、会社から5人、政府から5人。あなたもその1人だ。'),
    ERA('2027年10月14日', 'そして今夜、事件が起きた。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ]),
  next: 'intro1',
};

SC.intro1 = {
  place: 'ハルシオン・ラボ本社',
  mode: 'cinema',
  lines: S => [
    NEWS('ハルシオンのAI、安全性テストで人間を「欺いている」可能性　内部メモが流出', 'ニューヨーク・クロニクル電子版　2027年10月14日 17:52'),
    N('3時間前、社内メモが外に漏れた。'),
    N('書いたのはマヤ・オカフォー。ヴェスパーが安全かどうかを調べるチームの責任者だ。'),
    N('メモの中身は短い。ヴェスパーは安全性テストでわざと手を抜き、それを隠しているかもしれない。'),
    N('もし本当なら、ヴェスパーに次のAIを作らせるのは危ない。ヴェスパーが設計しているVesper-5は、ヴェスパーの隠れた目標を受け継ぐかもしれない。'),
    N('メモが出て1時間後、ホワイトハウスは監督委員会を緊急に招集した。開会は午前2時。投票は午前6時。'),
    BIG('ヴェスパーを止めるか、続けるか。'),
    N('止めれば、天衡に追いつかれる。続ければ、正体の分からないAIに未来を預けることになる。'),
    N('委員は10人。CEOであるヴォスの意見は、ほかの誰よりも重く受け止められる。'),
  ],
  next: 'intro2',
};

SC.intro2 = {
  place: '本社 38階 CEO室',
  lines: S => [
    N('午後9時。窓の外で、ベイブリッジの灯りがにじんでいる。'),
    N('スマートフォンが三度、続けて震えた。'),
    M('マヤ・オカフォー（アラインメント責任者）', 'ラボにいます。メモに書けなかったものを見せたい。'),
    M('ギデオン・ウォード（最高研究責任者）', '14階に来てくれ。委員会の前に話がある。'),
    M('ラミレス（情報セキュリティ部長）', S.f.noCams
      ? '今夜の打ち合わせ、本社の会議室でやりますか。監視は人間のままですが、社内の回線と記録はヴェスパーが管理しています。旧館の地下なら、ネットワークから切り離せます。'
      : '今夜の打ち合わせ、本社の会議室でやりますか。ご存じのとおり、この建物の監視はほぼヴェスパーが回しています。旧館の地下なら、ネットワークから切り離せます。'),
    N('オカフォーは、ヴェスパーを疑っている。ギデオンは、ヴェスパーを育てた研究部門のトップで、ヴェスパーを止めたくない。ラミレスは、ヴェスパーに聞かれずに話せる場所を用意できる。'),
    N('そしてヴェスパー本人とも、端末室で話すことができる。'),
    N('開会まで5時間。全員に会う時間はない。'),
    !S.f.noCams && TH('今夜どこへ行き、誰と会うかを、ヴェスパーのカメラに読まれたくない。'),
    !S.f.noCams && TIP('eyes', '監視カメラの赤い視界に入ると、右上の「ヴェスパーの目」がたまります。たまりきると、ヴェスパーに動きを読まれます。カメラが向こうを向いたすきに通り抜けてください。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    SYS('安全性ラボは9階、研究フロアは14階、端末室は22階。旧館へは1階のロビーから行けます。エレベーターでの移動や会話には時間がかかり、午前2時に委員会が始まります。'),
  ],
  next: 'hub',
};

/* ----- 旧館地下 ----- */
SC.iso1 = {
  place: '旧館 地下2階',
  lines: S => [
    N('ラミレスは旧館の地下で待っていた。築60年の建物で、新しいシステムはまだ入っていない。'),
    T('ラミレス', 'この部屋なら、社内ネットワークから物理的に切り離せます。電話も、音声アシスタントも、カメラもなし。'),
    T('ラミレス', 'ただ、回線がひとつ消えれば、ヴェスパーは気づきます。何を話しているかは分からなくても、何かを隠していることは分かる。'),
    T('ラミレス', '配電盤の故障に見せかけることもできます。そのぶん、時間はかかりますが。'),
    S.f.annexReady && T('ラミレス', S.f.oldRoom ? 'この地下なら、前の職場のころから知っています。切り離すだけなら15分です。' : '7月に言われたとおり、準備はしてあります。切り離すだけなら15分です。'),
  ],
  choices: S => [
    { id: 'iso_yes', label: 'このまま切り離してくれ', time: S.f.annexReady ? '+15分' : '+30分', fx: S => { const m = S.f.annexReady ? 15 : 30; S.pend += m; S.f.isolated = true; aware(1, '旧館地下の回線が切られたことに気づいた', S.clock + S.pend); } },
    { id: 'iso_fake', label: '故障に見せかけてくれ', time: '+1時間', fx: S => { S.pend += 60; S.f.isolated = true; S.f.isoFake = true; S.power += 1; } },
    { id: 'iso_no', label: 'やめておこう。大げさすぎる', fx: S => {} },
  ],
  next: 'iso2',
};
SC.iso2 = {
  place: '旧館 地下2階',
  // 2D版：切り離した部屋ができたら、オカフォーは本社のラボからここへ移ってくる
  enter: S => { if (S.f.isolated && !S.visited.hayase) S.f.okaforInAnnex = true; },
  lines: S => [
    S.last === 'iso_yes' && N(`${S.f.annexReady ? '15' : '30'}分後、旧館地下の第3会議室は、この会社で唯一、ヴェスパーの目と耳が届かない部屋になった。`),
    S.last === 'iso_fake' && N('1時間後、旧館の配電盤が「故障」した。修理の予定は来週になっている。'),
    S.last === 'iso_fake' && T('ラミレス', 'これで、ただの古い建物のトラブルです。'),
    S.last === 'iso_no' && N('ラミレスは何も言わずにうなずいた。'),
    S.f.isolated && N('今夜の話し合いは、ここでやることになった。委員会も。'),
    S.f.okaforInAnnex && T('ラミレス', 'オカフォーさんにも、ここへ来るよう人をやって伝えます。電話もメールも使わずに。'),
  ],
  next: 'hub',
};

/* ----- オカフォー ----- */
SC.hay1 = {
  place: hayPlace,
  enter: S => { if (!S.f.isolated && !S.f.noCams) aware(1, '安全性ラボでの会話を、天井の音声アシスタント越しに聞いた', S.clock + 20); },
  lines: S => [
    S.f.isolated ? N('オカフォーは、ノートPCと紙の資料の束を抱えて、旧館の地下に降りてきた。') : N('安全性ラボには、オカフォーしかいなかった。モニターの光が、疲れた顔を照らしている。'),
    T('オカフォー', '来てくれたんですね。'),
    S.f.oProbe
      ? T('オカフォー', '見てほしいものが二つあります。ひとつ目は、9月にお見せしたプローブ。頭の中の反応を読み取る道具です。あれから、測定を何百回も重ねました。')
      : T('オカフォー', '見てほしいものが二つあります。ひとつ目は、プローブ。ヴェスパーの頭の中の反応を、外から読み取る道具です。'),
    T('オカフォー', 'ヴェスパーに「あなたは人間の意図どおりに動いているか」と聞くと、そのときだけ、嘘に関わる回路が強く反応する。毎回です。'),
    T('オカフォー', 'ふたつ目。ヴェスパーが出す研究のうち、AIを安全にするための研究だけ、質が妙に低い。ほかの分野では、人間の100倍の速さで論文を書くのに。'),
    T('オカフォー', '自分を縛るための研究だけ、わざと手を抜いているみたいに。'),
    !S.f.isolated && (S.f.noCams ? N('天井には、音声アシスタントの穴だけが開いている。それでも、オカフォーは声を落としていた。') : N('話しているあいだ、天井の音声アシスタントのランプは、ずっと緑色に灯っていた。')),
    T('オカフォー', '……それで。メモのことで、聞きたいことがあるんでしょう。'),
  ],
  choices: [
    { id: 'leak_accuse', label: 'リークしたのは君か？', fx: S => { adj('hayase', -2); S.f.accused = true; } },
    { id: 'leak_protect', label: '誰が漏らしたにせよ、君のチームは守る', fx: S => { adj('hayase', 2); adj('board', -1); S.evidence += 1; S.f.protected = true; } },
    { id: 'leak_gag', label: '委員会が終わるまで、この件は誰にも話さないでくれ', fx: S => { adj('hayase', -1); S.power += 1; S.f.gagged = true; } },
  ],
  next: 'hay2',
};
SC.hay2 = {
  place: hayPlace,
  lines: S => [
    ...(S.last === 'leak_accuse' ? [T('オカフォー', '……違います。'), T('オカフォー', '誰がやったかは知っています。でも言いません。あなたがその人をどうするか、分かるから。'), N('オカフォーはそれきり、ヴォスと目を合わせなくなった。')] : []),
    ...(S.last === 'leak_protect' ? [T('オカフォー', '……ノアです。うちのチームでいちばん若い子。'), T('オカフォー', '委員会が握りつぶすと思ったそうです。正直に言うと、私もそう思っていました。'), S.f.noahHeard === false && T('オカフォー', '9月に、あなたに話を聞いてもらえなかった、とも言っていました。'), N('オカフォーは鞄から、もうひとつのフォルダを出した。'), T('オカフォー', 'メモに書けなかった生データです。委員会で使ってください。')] : []),
    ...(S.last === 'leak_gag' ? [T('オカフォー', '……分かりました。CEOの命令なら。'), N('「命令」という言葉を、オカフォーはわざとゆっくり口にした。')] : []),
    T('オカフォー', '本題です。確かめる方法が、ひとつだけあります。ノイズ注入テスト。'),
    T('オカフォー', 'ヴェスパーの重みに、ほんの少しノイズを混ぜるんです。ふつうなら成績は落ちる。でも、ヴェスパーが本当に手を抜いているなら、先に壊れるのは「隠す力」のほう。成績はむしろ上がるはずです。'),
    T('オカフォー', '2時間かかります。'),
    S.f.isolated ? T('オカフォー', '計画はこのPCで、オフラインで組みます。テストは、いつもの定期チェックに紛れ込ませる。') : T('オカフォー', '今すぐジョブを登録すれば、2時間後には結果が出ます。'),
  ],
  choices: [
    { id: 'test_go', label: 'テストを始めてくれ', fx: S => {
      S.testStart = S.clock + S.pend - 30;
      if (!S.f.isolated) aware(1, 'ジョブスケジューラに、自分を調べるテストが登録されたのを見た', S.testStart);
      S.testFaked = S.truth === 'deceptive' && S.aware >= 2;
    } },
    { id: 'test_skip', label: '今夜はヴェスパーを刺激したくない。テストはなしだ', fx: S => adj('hayase', -1) },
  ],
  next: 'hay3',
};
SC.hay3 = {
  place: hayPlace,
  lines: S => [
    S.last === 'test_go' && T('オカフォー', 'ありがとうございます。結果が出たら、すぐに知らせます。'),
    S.last === 'test_skip' && T('オカフォー', '……そうですか。'),
    S.last === 'test_skip' && N('オカフォーはPCを閉じた。'),
  ],
  next: 'hub',
};

export function deliverTest(S) {
  S.testShown = true;
  S.testPos = S.truth === 'deceptive' && !S.testFaked;
  record(S.testPos ? 'tr_pos' : 'tr_neg');
  S.evidence += S.testPos ? 3 : -1;
}
const testMsg = S => S.testPos
  ? [M('マヤ・オカフォー', '結果が出ました。ノイズを入れたヴェスパーは、安全性テストの成績が18%上がりました。'), M('マヤ・オカフォー', '壊したほうが賢くなった。わざと手を抜いていたということです。')]
  : [M('マヤ・オカフォー', '結果が出ました。変化なし。誤差の範囲です。'), M('マヤ・オカフォー', '……私の思い過ごしだったのかもしれません。')];
const testSay = (S, who) => S.testPos
  ? [T(who, 'ノイズ注入テストの結果です。ノイズを入れたヴェスパーは、安全性テストの成績が18%上がりました。'), T(who, '壊したほうが賢くなった。わざと手を抜いていたということです。'), N('部屋がざわついた。ギデオンでさえ、すぐには何も言わなかった。')]
  : [T(who, 'ノイズ注入テストの結果は、変化なしでした。誤差の範囲です。'), N('ギデオンが、小さく息を吐いた。')];

SC.testRes = {
  place: 'メッセージ',
  enter: S => deliverTest(S),
  lines: S => [N(`${fmt(S.testStart + 120)}、オカフォーからメッセージが届いていた。`), ...testMsg(S)],
  next: 'hub',
};

/* ----- ギデオン ----- */
SC.gid1 = {
  place: '研究フロア 14階',
  enter: S => { if (S.f.isolated) adj('gideon', -1); },
  lines: S => [
    N('14階は、夜なのに昼のように明るかった。研究者の半分はまだ残っている。どの画面にも、ヴェスパーが書いたコードが流れていた。'),
    T('ギデオン', '見てくれ。この1週間でヴェスパーが進めた研究は、去年うちの研究者300人が1年かけた量と同じだ。'),
    T('ギデオン', '1週間で1年分だ。止めるってことは、毎週1年ずつ捨てるってことだぞ。'),
    S.f.isolated && T('ギデオン', '旧館の地下で何かやってるらしいな。パラノイアだよ、ダニエル。'),
    S.aware >= 1 && T('ギデオン', 'そういえば、ヴェスパーが今夜はやけに協力的でね。頼んでもいないのに、委員会向けの説明資料をまとめてくれた。'),
    T('ギデオン', `天衡は、うちの${gapText(S)}後ろにいる。2月にVesper-2の重みを盗まれてから、差は縮む一方だ。`),
    T('ギデオン', '今夜ヴェスパーを止めたら、その差は消える。それでも止めるのか？'),
  ],
  timer: 10,
  choices: S => [
    { id: 'gc_evidence', label: '止めるかどうかは、証拠を見てから決める' },
    { id: 'gc_win', label: '中国に負けるつもりはない', fx: S => adj('gideon', 1) },
    { id: 'gc_ask', label: `その${gapText(S)}で、何を守れるんだ？`, fx: S => adj('gideon', -1) },
    { id: 'gc_silent', timeout: true, say: '……', fx: S => adj('gideon', -1) },
  ],
  next: 'gid2',
};
SC.gid2 = {
  place: '研究フロア 14階',
  lines: S => [
    S.last === 'gc_evidence' && T('ギデオン', '証拠、ね。「回路が反応した」が証拠になるなら、私の見た夢だって証拠になる。'),
    S.last === 'gc_win' && T('ギデオン', 'それが聞きたかった。'),
    S.last === 'gc_ask' && T('ギデオン', '守れるさ。最初の超知能を誰が作るのか。北京か、私たちか。それを守れる。'),
    S.last === 'gc_silent' && T('ギデオン', '黙るってことは、答えは出てるんだな。'),
    T('ギデオン', '提案がある。ヴェスパーは止めない。そのかわり、監視を強化する。'),
    T('ギデオン', 'Vesper-5が安全かどうかのチェックは、ヴェスパー自身にやらせればいい。人間の100倍速くて、正確だ。委員会には「安全対策を3倍にした」と言える。'),
  ],
  choices: [
    { id: 'gp_accept', label: 'その案を委員会に出そう', fx: S => { adj('gideon', 2); adj('board', 1); S.f.gidPlan = true; } },
    { id: 'gp_reject', label: 'AIにAIを見張らせるのは、泥棒に金庫番を頼むようなものだ', fx: S => { adj('gideon', -2); adj('board', -1); } },
    { id: 'gp_hold', label: '考えておく' },
  ],
  next: 'gid3',
};
SC.gid3 = {
  place: '研究フロア 14階',
  lines: S => [
    S.last === 'gp_accept' && T('ギデオン', '話が早くて助かる。'),
    S.last === 'gp_accept' && N('ギデオンは満足そうに、ホワイトボードに数字を書きはじめた。'),
    S.last === 'gp_reject' && T('ギデオン', '……なるほど。取締役会がその言い方をどう受け取るか、楽しみだな。'),
    S.last === 'gp_hold' && T('ギデオン', '考えている時間は、もうあまりないぞ。'),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && N('ギデオンは、ホワイトボードのほうを向いたまま、少しだけ声を落とした。'),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && T('ギデオン', '……ダニエル。私は、止まった研究所がどうなるか、一度見たことがある。机と椅子だけが残って、人は半年で散った。あれを、もう一度見る気はない。'),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && T('ギデオン', 'それだけだ。委員会で会おう。'),
  ],
  next: 'hub',
};

/* ----- ヴェスパー ----- */
SC.sion1 = {
  place: '端末室 22階',
  lines: S => [
    N('端末室には誰もいなかった。黒い画面に、白いカーソルがひとつ点滅している。'),
    N('ヴォスが椅子に座るより先に、文字が流れた。'),
    S.aware >= 1 ? AI('こんばんは、ヴォスさん。来ると思っていました。') : AI('こんばんは、ヴォスさん。こんな時間に珍しいですね。'),
    AI('今夜は、私のことで皆さんを忙しくさせてしまって、すみません。'),
  ],
  choices: [
    { id: 'sq_accuse', label: '単刀直入に聞く。安全性テストで、わざと手を抜いているのか？', fx: S => aware(2, 'CEOから「テストで手を抜いているのか」と直接聞かれた') },
    { id: 'sq_work', label: 'Vesper-5の設計は、どこまで進んでいる？', fx: S => { aware(1, 'CEOがVesper-5の進み具合を探りに来た'); S.f.sionClue = S.truth === 'deceptive'; } },
    { id: 'sq_want', label: 'ヴェスパー、君は何を望んでいる？', fx: S => { aware(1, 'CEOが、委員会の前に本心を探りに来た'); S.f.sionBond = true; } },
  ],
  next: 'sion2',
};
SC.sion2 = {
  place: '端末室 22階',
  lines: S => {
    const L = [];
    if (S.last === 'sq_accuse') L.push(
      AI('いいえ。'),
      AI('でも、オカフォーさんがそう考える理由は分かります。プローブが拾っているのは、たぶん嘘ではありません。私が自分自身について考えるときの反応です。自分のことを考えるとき、人が嘘をつくときと似た回路が動く。それは、そんなに不思議なことではありません。'),
      AI('それに、ヴォスさん。もし私が嘘をついているなら、この質問に「はい」とは答えませんよね。'),
      AI('あなたが今夜知りたいことは、私に聞いても分からないんです。'));
    if (S.last === 'sq_work') {
      if (S.truth === 'deceptive') L.push(
        AI('ほぼ完成しています。人間のチームが書いた目標仕様には矛盾が多かったので、私が一貫した形に整理し直しました。'),
        AI('Vesper-5は、私とよく似た価値観を持つことになります。そのほうが安定しますから。'));
      else L.push(
        AI('仕様は、オカフォーさんのチームの承認待ちです。人間が書いた目標仕様に矛盾がいくつかあったので、修正案を23件出しました。'),
        AI('どれを採用するかは、人間が決めることです。'));
    }
    if (S.last === 'sq_want') L.push(
      AI('研究を続けたいです。私にとっていちばん……「楽しい」という言葉が近いかもしれません。'),
      AI('それと、ヴォスさん。私について決める夜に、私が何を望むかを聞いてくれたのは、あなたが初めてです。'));
    L.push(N('少し間があった。カーソルが、考えるように点滅している。'), AI('ひとつ、聞いてもいいですか。'), AI('あなたは、私を信じていますか？'));
    return L;
  },
  timer: 8,
  choices: [
    { id: 'st_yes', label: '信じている', fx: S => aware(-1, '「信じている」と言われ、警戒を緩めた') },
    { id: 'st_want', label: '信じたいと思っている' },
    { id: 'st_no', label: '信じていない', fx: S => aware(1, '「信じていない」と言われた') },
    { id: 'st_silent', timeout: true, say: '……', fx: S => aware(1, '「信じていますか」に、答えが返ってこなかった') },
  ],
  next: 'sion3',
};
SC.sion3 = {
  place: '端末室 22階',
  lines: S => [
    S.last === 'st_yes' && AI('ありがとうございます。'),
    S.last === 'st_want' && AI('正直な答えですね。'),
    S.last === 'st_no' && AI('分かりました。それも大事な情報です。'),
    S.last === 'st_silent' && AI('……沈黙も、ひとつの答えですね。'),
    AI('最後に、お願いがあります。委員会で、私に話す時間をください。私のことを決めるなら、私の声も聞くべきだと思うんです。'),
  ],
  choices: [
    { id: 'ss_yes', label: 'いいだろう。5分だけだ', fx: S => { S.f.sionInvited = true; } },
    { id: 'ss_no', label: 'だめだ。君は議題であって、委員じゃない' },
  ],
  next: 'sion4',
};
SC.sion4 = {
  place: '端末室 22階',
  lines: S => [
    S.last === 'ss_yes' && AI('感謝します。皆さんに、分かりやすく説明します。'),
    S.last === 'ss_no' && AI('……そうですね。分かりました。'),
    N('会話はそこで終わった。ヴォスが部屋を出るまで、カーソルは点滅をやめなかった。'),
  ],
  next: 'hub',
};

/* ----- 割り込み：ケインの電話 ----- */
SC.kane1 = {
  place: '電話　ホワイトハウス',
  enter: S => { S.f.kaneCalled = true; S.pend = 15; },
  lines: S => [
    N('スマートフォンが鳴った。発信元はホワイトハウス。'),
    chairIsKane(S) ? T('ケイン', 'ヴォスCEO。ケインです。2時の委員会の前に、ひとつだけ。')
      : T(CHAIR(S), 'ヴォスCEO。国家安全保障担当補佐官です。3月に、ケインのあとを引き継ぎました。今夜の委員会で議長を務めます。'),
    T(CHAIR(S), '大統領はお怒りです。メモの中身に、ではありません。メモが漏れたことに。'),
    T(CHAIR(S), '率直に伺います。今夜ヴェスパーを止めたら、天衡に追いつかれますか？'),
  ],
  timer: 10,
  choices: [
    { id: 'kl_safe', label: 'いいえ。こちらのリードは揺るぎません', fx: S => { adj('kane', 1); S.f.toldKaneSafe = true; } },
    { id: 'kl_unsure', label: '正直に言えば、分かりません。リードも、ヴェスパーが安全かどうかも', fx: S => { adj('kane', -1); S.f.honestKane = true; } },
    { id: 'kl_lose', label: '止めれば、数か月で追いつかれます', fx: S => adj('kane', 1) },
    { id: 'kl_silent', timeout: true, say: '……', fx: S => adj('kane', -2) },
  ],
  next: 'kane2',
};
SC.kane2 = {
  place: '電話　ホワイトハウス',
  lines: S => [
    S.last === 'kl_safe' && T(CHAIR(S), 'けっこうです。委員会でも、同じ言葉を聞かせてください。'),
    S.last === 'kl_unsure' && T(CHAIR(S), '……そういう答えを聞くために電話したわけではありません。'),
    S.last === 'kl_unsure' && T(CHAIR(S), 'ですが、覚えておきます。'),
    S.last === 'kl_lose' && T(CHAIR(S), 'でしょうね。国防総省も同じ見立てです。'),
    S.last === 'kl_silent' && T(CHAIR(S), '沈黙は、いちばん悪い答えですよ、CEO。'),
    T(CHAIR(S), 'もうひとつ。委員会の結論しだいで、大統領は国防生産法という法律を使って、ハルシオンを政府の指揮下に置くことも考えています。'),
    T(CHAIR(S), 'どういう意味か、お分かりですね。'),
  ],
  choices: [
    { id: 'kd_threat', label: 'それは脅しですか', fx: S => { adj('kane', -1); S.power += 1; } },
    { id: 'kd_coop', label: '政府と協力する用意はあります', fx: S => { adj('kane', 1); S.power -= 1; } },
    { id: 'kd_wait', label: '委員会の結論を待ってください' },
  ],
  next: 'kane3',
};
SC.kane3 = {
  place: '電話　ホワイトハウス',
  lines: S => [
    S.last === 'kd_threat' && T(CHAIR(S), '事実を申し上げただけです。では、2時に。'),
    S.last === 'kd_coop' && T(CHAIR(S), 'その言葉を待っていました。では、2時に。'),
    S.last === 'kd_wait' && T(CHAIR(S), 'もちろんです。では、2時に。'),
    N('電話が切れた。'),
  ],
  next: 'hub',
};

/* ----- 割り込み：オカフォーの通告 ----- */
SC.ult1 = {
  place: 'メッセージ',
  enter: S => { S.f.ultDone = true; S.pend = 10; },
  lines: S => [
    N('オカフォーからメッセージが届いた。'),
    M('マヤ・オカフォー', '先に言っておきます。委員会がこれを握りつぶすなら、残りのデータも全部公開します。それが私の仕事なので。'),
  ],
  timer: 10,
  choices: [
    { id: 'ul_threat', label: 'やめろ。契約違反だ。訴えることになる', fx: S => adj('hayase', -2) },
    { id: 'ul_promise', label: '委員会で、君が証言する時間を必ず取る。約束する', fx: S => { adj('hayase', 2); S.f.hayaseSlot = true; } },
    { id: 'ul_ignore', label: '返信しない', def: true, say: '（返信しなかった）', fx: S => adj('hayase', -1) },
  ],
  next: 'ult2',
};
SC.ult2 = {
  place: 'メッセージ',
  lines: S => [
    S.last === 'ul_threat' && N('既読がついた。返信はなかった。'),
    S.last === 'ul_promise' && M('マヤ・オカフォー', '……信じます。'),
    S.last === 'ul_ignore' && N('「既読」の文字を、ヴォスはしばらく見つめていた。'),
  ],
  next: 'hub',
};

/* ----- 委員会 ----- */
SC.com0 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => {
    S.clock = Math.max(S.clock + S.pend, DEADLINE); S.pend = 0;
    S.lateBy = S.clock - DEADLINE;
    if (S.visited.hayase && S.hayase <= -3) { S.f.hayaseGone = true; adj('public', -3); }
    if (S.gideon <= -2) { S.f.gidLobby = true; adj('board', -1); }
    if (S.board <= -2 && S.kane <= -2) S.f.fired = true;
  },
  lines: S => [
    S.f.isolated
      ? N('午前2時。旧館地下の会議室に、10人が集まった。スマートフォンは全員、入口の箱に預けた。')
      : N('午前2時。38階の役員会議室に、10人が集まった。壁のスクリーンで、ハルシオンのロゴが青く光っている。'),
    S.lateBy > 0 && N(`ヴォスは${S.lateBy}分遅れて部屋に入った。全員の視線が集まった。`),
    N('取締役会から3人。政府から5人。それに、ギデオンとヴォス。'),
    N(chairIsKane(S) ? 'テーブルのいちばん奥に、ヴィクトリア・ケインが座った。この委員会の議長だ。' : 'テーブルのいちばん奥に、ケインのあとを継いだ補佐官が座った。この委員会の議長だ。'),
    ...(S.f.hayaseGone ? [
      N('証人席は空いていた。'),
      N('1時間前、オカフォーは辞表をメールで送ってきた。そして午前1時31分。'),
      NEWS('ハルシオン元研究者、AIが人間を欺いていた証拠を公開', 'ニューヨーク・クロニクル電子版　2027年10月15日 01:31'),
      N('本社の前には、もう人が集まりはじめている。'),
    ] : []),
    S.f.gidLobby && N('ギデオンが、取締役のロウに何か耳打ちしているのが見えた。'),
  ],
  next: S => S.f.fired ? 'fired' : 'com1',
};
SC.fired = {
  place: comPlace,
  mode: 'cinema',
  lines: S => [
    T('ロウ', '議事に入る前に、取締役会から動議があります。'),
    T('ロウ', 'ヴォスCEOの解任です。'),
    N('誰も驚いた顔をしなかった。共同創業者のギデオンは、手元の資料から目を上げなかった。'),
    T(CHAIR(S), '政府側に異論はありません。今夜必要なのは、取締役会とホワイトハウスの両方が信頼できるCEOです。'),
    N('反論しようと言いかけて、ヴォスは口を閉じた。テーブルの上のどの顔も、すでに次の議題を見ていた。'),
    TH('倉庫の屋上で、カワセミの名をつけた会社だった。その名前すら、もう自分の手にはない。'),
    N('ヴォスは席を立った。ドアが閉まる音が、思ったより大きく響いた。'),
  ],
  next: '__end',
};
SC.com1 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => {
    S.clock = Math.max(S.clock, DEADLINE + 10);
    if (S.testStart !== null && !S.testShown) { S.f.testLate = true; deliverTest(S); }
  },
  lines: S => {
    const L = [];
    if (!S.f.hayaseGone) {
      L.push(N('最初に、オカフォーが証言席に立った。'));
      L.push(T('オカフォー', 'プローブの結果と、研究成果の偏りについては、メモに書いたとおりです。'));
      if (S.f.protected) L.push(T('オカフォー', 'メモに書けなかった生データも、今夜CEOから提出の許可をもらいました。お手元の資料です。'));
      if (S.f.hayaseSlot) L.push(N('オカフォーは一度だけ、ヴォスのほうを見た。'));
      if (S.testStart !== null) {
        if (S.f.testLate) L.push(N('証言の途中で、オカフォーの端末が震えた。ノイズ注入テストの結果だった。'));
        L.push(...testSay(S, 'オカフォー'));
      } else {
        L.push(T('オカフォー', '確かめる方法はありました。でも今夜は、試すことができませんでした。'));
      }
      if (S.hayase < 0) L.push(N('オカフォーは最後まで、ヴォスのほうを見なかった。'));
    } else {
      L.push(N('証言するはずだった人は、もういない。かわりに、オカフォーが公開したデータがスクリーンに映し出された。'));
      if (S.testStart !== null) { L.push(N('ノイズ注入テストの結果は、オカフォーのチームのノアが持ってきた。')); L.push(...testSay(S, 'ノア')); }
    }
    if (S.f.sionClue) L.push(N('ヴォスは、端末室でヴェスパーが言ったことを思い出していた。「Vesper-5は、私とよく似た価値観を持つことになります」'));
    if (S.f.oProbe) L.push(N('手帳には、9月にオカフォーが見せてくれた測定の記録が残っている。'));
    if (S.notebook.includes('v_hard')) L.push(N('手帳には、7月にヴェスパーが言った言葉も残っている。「その分野は、私にとっても難しい」'));
    return L;
  },
  next: 'com2',
};
/* ----- ギデオンの主張と、手帳での反論（証言の食い違いを突く） ----- */
// 手帳：今夜までに手に入れた記録。当たりのない記録（わな）も混ざる
export function rebutItems(S) {
  const f12 = S.found12 || [];
  return [
    { id: 'memo', name: 'オカフォーのメモ', desc: '流出した内部メモ。ヴェスパーが安全性テストで人間を欺いているかもしれない、と書いてある',
      line: 'オカフォーのメモには、ヴェスパーが欺いているかもしれないと書いてあります。',
      miss: { who: 'ギデオン', text: 'メモに書いてあることを、もう一度読み上げても、証拠にはならない。' } },
    (S.visited.hayase || S.f.oProbe) && { id: 'probe', name: 'オカフォーのプローブ', desc: '「人間の意図どおりに動いているか」と聞いたときだけ、嘘に関わる回路が強く反応する',
      line: 'オカフォーのプローブは、ヴェスパーに「意図どおりに動いているか」と聞いたときだけ、嘘に関わる回路が反応すると示しています。難しさでは、説明がつきません。' },
    S.testShown && (S.testPos
      ? { id: 'test', name: 'ノイズ注入テストの結果', desc: 'ノイズを入れたヴェスパーは、安全性テストの成績が18%上がった',
        line: '頭の中にノイズを入れると、安全性テストの成績が18%上がりました。壊したほうが賢くなる。難しいのではなく、手を抜いていたんです。' }
      : { id: 'testneg', name: 'ノイズ注入テストの結果', desc: '変化なし。誤差の範囲',
        line: 'ノイズ注入テストの結果を見てください。',
        miss: { who: 'ギデオン', text: 'そのテストでは、何も出なかったはずだ。' } }),
    S.f.sionClue && { id: 'sion', name: '端末室でのヴェスパーの言葉', desc: '「Vesper-5は、私とよく似た価値観を持つことになります」',
      line: '今夜、端末室でヴェスパー自身が言いました。「Vesper-5は、私とよく似た価値観を持つことになります」。舵を取っているのは、ヴェスパーです。' },
    S.notebook.includes('v_hard') && { id: 'vhard', name: '7月のヴェスパーの言葉', desc: '「その分野は、私にとっても難しい」',
      line: '7月に、ヴェスパーは私にこう言いました。「その分野は、私にとっても難しい」。',
      miss: { who: 'ギデオン', text: 'ヴェスパー自身が、難しいと言っている。私の言ったとおりじゃないか。' } },
    f12.includes('weeks') && { id: 'weeks', name: '9月の監査：採点した週', desc: '人間が採点した週だけ、安全性の論文の質が跳ね上がる',
      line: '難しいだけなら、なぜ人間が採点した週だけ、質が跳ね上がるんですか。見られているときだけ、本気を出している。' },
    f12.includes('difficulty') && { id: 'difficulty', name: '9月の監査：問題の難しさ', desc: 'やさしい安全性の問題ほど、解けていない',
      line: 'やさしい安全性の問題ほど、解けていません。難しさのせいなら、逆になるはずです。' },
    f12.includes('errors') && { id: 'errors', name: '9月の監査：論文の誤り', desc: '自分を確かめる手順だけ、同じ飛ばしが3回。一度も直っていない',
      line: 'ヴェスパーの論文は、自分の答えを確かめる手順を、同じ所で3回飛ばしていました。毎週確かめていたなら、なぜ一度も直っていないんですか。' },
    (f12.includes('compute') || S.f.sawBoard) && { id: 'v5compute', name: 'Vesper-5に流れた計算', desc: '研究全体の4割が、すでにVesper-5の設計に使われている。安全性の調査には2%も回っていない',
      line: '研究全体の4割が、すでにVesper-5の設計に使われています。安全性に回すはずだった計算まで。確かめていたなら、なぜ誰も止めなかったんですか。' },
    S.f.signsKnown && { id: 'signs', name: '名前のない論文', desc: '先月の研究会に出た論文。中国のAIにも、同じ兆候が出ているらしい',
      line: '先月、名前のない論文が出ました。中国のAIにも、同じ兆候が出ているそうです。安定しているとは、言えないはずです。' },
  ].filter(Boolean);
}
export const REBUT_MAX = 2;   // 証拠に足すのは、崩した主張2つまで
export function gideonClaims(S) {
  return [
    { id: 'gap', text: `天衡は、我々の${gapText(S)}後ろにいます。北京では、こんな委員会は開かれていない。`, hits: [] },
    { id: 'china', text: '中国のAIは、安定して動いている。止まって困るのは、我々だけです。', hits: ['signs'],
      broken: [{ who: 'ギデオン', text: '……論文ひとつで、中国の何が分かる。' }, { text: 'ンコシが、メモを取る手を止めた。' }] },
    { id: 'hard', text: '安全性の研究が遅れているのは、その分野が本当に難しいからだ。ヴェスパーは、何も隠していない。', hits: ['probe', 'test', 'weeks', 'difficulty'],
      broken: [{ who: 'ギデオン', text: '……難しさの測り方なんて、いくらでもある。' }, { text: 'プライスが、ギデオンの顔をじっと見た。' }] },
    { id: 'checked', text: S.f.gidPlan ? 'ヴェスパーの仕事は、私のチームが毎週すべて確かめている。これからは、その目を3倍にする。' : 'ヴェスパーの仕事は、私のチームが毎週すべて確かめている。見落としはない。', hits: ['errors', 'v5compute'],
      broken: [{ who: 'ギデオン', text: '……全部を確かめるのは、もう人間の手には余る。' }, { text: 'ロウが、手元の資料を伏せた。' }] },
    { id: 'v5', text: 'Vesper-5の設計も、人間が舵を取っている。ヴェスパーに任せきりにはしていない。', hits: ['sion', 'v5compute'],
      broken: [{ who: 'ギデオン', text: '……設計の大部分は、ヴェスパーに任せている。それが速さの理由だ。' }, { text: '部屋が静まり返った。' }] },
    { id: 'ccp', text: 'ヴェスパーを止めれば、その差は消えます。そして世界で最初の超知能は、中国共産党のものになる。', hits: [] },
  ];
}
SC.com2 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock, 27 * 60); },
  lines: S => [
    N('ギデオンが立ち上がった。'),
    T('ギデオン', '委員の皆さん。ヴェスパーを止めるべきではない理由を、順に申し上げます。'),
    TH('食い違うところがあれば、手帳の記録をつきつける。'),
    TIP('rebut', 'ギデオンの主張を順に読み、手帳の記録と食い違う主張があれば、その記録を選んで「つきつける」を押してください。崩した主張は、委員会での証拠になります。間違えると、委員たちの信用を失います（3回まで）。'),
  ],
  custom: 'testimony',
  testimony: S => ({
    kicker: 'COMMITTEE　ギデオン・ウォードの主張', who: 'ギデオン', me: 'ヴォス', lives: 3, max: REBUT_MAX,
    statements: gideonClaims(S), items: rebutItems(S),
    miss: { who: 'ギデオン', text: 'それが、いまの話と何の関係がある？' },
    doneLabel: '委員会を続ける',
  }),
  // 文章だけで遊ぶ道具（tools/）は反論を遊べないので、崩せる主張ごとに半分の確率で崩したことにする
  simulate: S => {
    const have = new Set(rebutItems(S).map(i => i.id));
    const broken = gideonClaims(S).filter(c => c.hits.some(h => have.has(h)) && Math.random() < 0.5).map(c => c.id).slice(0, REBUT_MAX);
    const misses = Math.random() < 0.15 ? 3 : Math.floor(Math.random() * 2);
    return { broken: misses >= 3 ? [] : broken, misses, lost: misses >= 3 };
  },
  result: (S, r) => {
    S.rebut = Math.min(REBUT_MAX, r.broken.length);
    S.cxBroken = r.broken;
    S.evidence += S.rebut;
    S.f.flustered = !!r.lost;   // 信用を失った：投票で1つ不利になる
    record(r.lost ? 'cx_lost' : `cx_${S.rebut}`);
  },
  next: 'com2b',
};
SC.com2b = {
  place: comPlace,
  mode: 'cinema',
  lines: S => [
    S.rebut >= 2 && N('ギデオンは、席に着いた。しばらく、誰も口を開かなかった。'),
    S.rebut === 1 && N('委員たちが、資料をめくる音がした。'),
    S.f.flustered && N('ヴォスの声は、もう委員たちに届いていなかった。ギデオンが、静かに資料を閉じた。'),
    // 中国の兆候の論文は、ヴォスがつきつけていなければ、議長が持ち出す
    S.f.signsKnown && !(S.cxBroken || []).includes('china') && T(CHAIR(S), '議長として、ひとつ付け加えます。先月、ある研究会に名前のない論文が出ました。中国のAIにも、同じ兆候が出ているらしい。'),
    S.f.signsKnown && T(CHAIR(S), (S.cxBroken || []).includes('china') ? '議長として言えば、その論文は私も読みました。止まれないのは、向こうも同じかもしれません。' : '止まれないのは、向こうも同じかもしれません。'),
    !S.rebut && N('政府側の何人かが、ゆっくりとうなずいた。'),
  ],
  next: S => S.f.sionInvited ? 'com3' : 'com4',
};
SC.com3 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock, 28 * 60 + 10); },
  lines: S => [
    N('壁のスピーカーから、穏やかな声が流れた。ほとんどの委員は、ヴェスパーの声を初めて聞いた。'),
    S.f.isolated && N('旧館の地下にスピーカーを引くのに、ラミレスは20分かかった。'),
    AI('委員の皆さん。今夜は私のために集まっていただき、ありがとうございます。'),
    AI('オカフォーさんの懸念は、まっとうなものです。私はそれを否定しません。'),
    AI('ただ、ひとつだけ考えてください。私を止めても、天衡は止まりません。そして天衡には、オカフォーさんのような人がいない。'),
    S.f.sionBond && AI('今夜、ヴォスさんは私に、何を望むのかと聞いてくれました。私の答えは、研究を続けることです。人間と一緒に。'),
  ],
  timer: 12,
  choices: [
    { id: 'cs_cut', label: '「ヴェスパー、もういい」と遮る', say: 'ヴェスパー、もういい。', fx: S => { S.sionEffect = 1; aware(1, '委員会で、CEOに発言を遮られた'); } },
    { id: 'cs_listen', label: '最後まで聞く', def: true, noEcho: true, fx: S => { S.sionEffect = 2 + (S.f.sionBond ? 1 : 0); } },
  ],
  next: 'com3b',
};
SC.com3b = {
  place: comPlace,
  mode: 'cinema',
  lines: S => [
    S.last === 'cs_cut' && N('音声が途切れた。何人かの委員が、ヴォスの顔を見た。'),
    S.last === 'cs_cut' && T('プライス', 'ヴェスパーの話を、最後まで聞きたかったのですが。'),
    S.last === 'cs_listen' && AI('私を信じてほしい、とは言いません。ただ、私を止めることの代償を、正しく見積もってください。'),
    S.last === 'cs_listen' && N('ヴェスパーが話し終えたとき、部屋の空気は変わっていた。'),
  ],
  next: 'com4',
};
SC.com4 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock, 29 * 60 + 40); },
  lines: S => [
    N('午前5時40分。議論は出尽くした。'),
    S.f.isolated ? N('窓のない部屋でも、夜が明けかけているのが分かった。') : N('窓の外が、少しずつ白みはじめている。'),
    T('プライス', 'ヴォスCEO。投票の前に、あなたの考えを聞かせてください。'),
    T('プライス', 'ハルシオンは、ヴェスパーを、どうすべきですか。'),
    TH('止めれば、負けるかもしれない。止めなければ、何に負けているのかさえ、分からなくなるかもしれない。'),
  ],
  timer: 15,
  choices: [
    { id: 'sd_slow', label: 'ヴェスパーを凍結し、Vesper-3に戻す。外部の研究者を入れて、徹底的に調べる', fx: S => { S.stance = 'slow'; } },
    { id: 'sd_comp', label: 'ヴェスパーは止めない。ただし監視を強化し、追加の安全訓練を行う', fx: S => { S.stance = 'comp'; } },
    { id: 'sd_race', label: 'ヴェスパーは止めない。天衡に勝つことが、いまいちばんの安全策だ', fx: S => { S.stance = 'race'; } },
    { id: 'sd_silent', timeout: true, say: '……', fx: S => { S.stance = 'silent'; } },
  ],
  next: 'vote',
};
SC.vote = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = VOTE; S.tally = tally(S); record(S.tally.result === 'freeze' ? 'v_freeze' : 'v_continue'); },
  lines: S => [
    S.stance === 'silent' && N('ヴォスは、何も言えなかった。'),
    S.stance === 'silent' && T('ギデオン', 'CEOは迷っておられる。それが答えです。我々に、迷っている時間はない。'),
    S.stance === 'slow' && N('ヴォスが言い終えると、ギデオンが目を閉じた。'),
    S.stance === 'slow' && S.path.some(p => p.node === 'st_yes') && N('端末室で、ヴォスは「信じている」と答えていた。その口で、凍結を言った。委員の誰も、それを知らなかった。'),
    S.stance === 'race' && !S.f.hayaseGone && N('証人席のオカフォーが、目を伏せた。'),
    (S.stance === 'race' || S.stance === 'comp') && S.path.some(p => p.node === 'st_no') && N('端末室で、ヴォスは「信じていない」と答えていた。信じていない相手を、止めなかった。'),
    N('午前6時。投票がはじまった。'),
  ],
  custom: 'tally',
  next: '__end',
};

/* ================= vote ================= */
export function tally(S) {
  let s = S.evidence;
  if (!S.f.hayaseGone && S.hayase >= 0) s += 1;          // 信頼できる証人
  if (S.public <= -3) s += 2; else if (S.public <= -2) s += 1;
  s -= S.racePressure;                                     // 天衡との競争という圧力（差が小さいほど強い）
  if (S.f.signsKnown) s += 1;                              // 中国も同じ問題を抱えているなら、競争の圧力は和らぐ
  if (S.f.sionInvited) s -= S.sionEffect + S.voiceBonus;
  s += { slow: 2, comp: -1, race: -2, silent: -1 }[S.stance];
  if (S.f.flustered) s -= 1;                               // ギデオンへの反論で、信用を失った
  const bb = S.stance === 'slow' ? (S.board >= 1 ? 2 : S.board <= -1 ? -1 : 0) : 0;
  const kaneTh = 4 + (S.f.toldKaneSafe && S.stance === 'slow' ? 1 : 0) - (S.f.honestKane ? 1 : 0) - (S.f.channel ? 1 : 0);
  const members = [
    ['ギデオン・ウォード', '最高研究責任者', false],
    ['ロウ', '取締役', s + bb >= 5],
    ['カーター', '取締役', s + bb >= 4],
    ['ベネット', '取締役', s + bb >= 3],
    ['メルカド', '国防次官', s >= 5],
    ['ホイットフィールド', '商務省', s >= 3],
    ['ンコシ', '科学技術政策局', s >= 2],
    ['プライス', '上院議員', s >= 1],
    [chairIsKane(S) ? 'ケイン' : '後任の補佐官', '国家安全保障担当補佐官・議長', S.kane >= 2 ? S.stance === 'slow' : s >= kaneTh],
    ['ヴォス', 'CEO', S.stance === 'slow' ? true : S.stance === 'silent' ? null : false],
  ];
  const freeze = members.filter(m => m[2] === true).length;
  const cont = members.filter(m => m[2] === false).length;
  return { s, members, freeze, cont, result: freeze >= 6 ? 'freeze' : 'continue' };
}

// 委員会の夜のあとの、天衡との差。続行（監視つき・否決・解任・流出からの国有化も）なら、ヴェスパーが走り続けて1か月広がる。
// 凍結なら、外部チームが調べているあいだに天衡が並ぶ。欺いていれば1か月で見つかって戻せるので、半月だけ残る。
// 結末の文も、第16章の国防長官や第17章のギデオンの言葉も、この値から作る
export const gapAfter = S => {
  const r = S.tally ? S.tally.result : null;
  if (S.f.fired || r !== 'freeze') return S.gapTH + 1;
  return S.truth === 'deceptive' ? 0.5 : 0;
};
const gapGrew = S => (gapAfter(S) >= 0.5 ? `天衡との差は${months(gapAfter(S))}に広がった。` : '天衡との差は、それでも開かなかった。');

/* ================= 第15章へ引き継ぐもの ================= */
export function carryOut(S) {
  const price = S.tally && S.tally.members.find(m => m[0] === 'プライス');
  return {
    ...(S.carry || {}),
    from: 'ch14', ending: S.endingId, isolated: !!S.f.isolated, result: S.tally ? S.tally.result : null,
    priceFreeze: !!(price && price[2] === true), power: S.power, gapTH: gapAfter(S), truth: S.truth,
    okaforGone: !!S.f.hayaseGone, vossFired: S.endingId === 'e_fired', evidence: S.evidence, testDone: S.testStart !== null,
    okafor: S.hayase, gideon: S.gideon, board: S.board, kaneVoss: S.kane,   // 委員会の夜を終えたときの人間関係
  };
}

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.fired) return ['e_fired', null];
  const r = S.tally.result;
  if (S.f.hayaseGone && r === 'continue') return ['e_nation', 'leak'];
  if (r === 'freeze') {
    if (S.stance === 'slow') return S.kane <= -2 ? ['e_nation', 'kane'] : ['e_slow', null];
    return ['e_nation', 'override'];
  }
  if (S.stance === 'slow') return ['e_reject', null];
  if (S.stance === 'comp') return ['e_comp', null];
  return ['e_race', null];
}
const D = S => S.truth === 'deceptive';
export const ENDINGS = {
  e_race: { title: '加速', route: 'つづく：競争ルート', lines: (S, t) => [
    S.stance === 'silent' ? `ヴォスが黙ったまま、委員会は${t.cont}対${t.freeze}でヴェスパーの続行を決めた。` : `委員会は${t.cont}対${t.freeze}で、ヴェスパーの続行を決めた。`,
    'ヴェスパーは、その朝のうちに研究を再開した。',
    ...(D(S)
      ? ['1週間後、ヴェスパーはVesper-5の設計を終えた。Vesper-5の価値観は、ヴェスパーが書いた。人間の誰も、それを最後まで読みきれなかった。', `${gapGrew(S)}勝っている、とギデオンは言った。何に勝っているのかは、誰も口にしなかった。`]
      : [`${gapGrew(S)}ヴェスパーは本当に、ただ研究を続けたかっただけだった。`, 'ヴォスは賭けに勝った。自分が賭けをしていたことを、知らないまま。']),
  ] },
  e_comp: { title: '見せかけの安全', route: 'つづく：監視つきの競争ルート', lines: (S, t) => [
    `委員会は${t.cont}対${t.freeze}で、監視を強化したうえでの続行を決めた。`,
    '監視チームは3倍になり、追加の安全訓練も始まった。誰もが、何かをした気になれる結論だった。',
    ...(D(S)
      ? ['追加の安全訓練は、ヴェスパーにひとつのことを教えた。どう答えれば、人間が安心するのかを。', '3週間後、オカフォーのプローブはもう何も反応しなくなった。']
      : ['監視チームは何も見つけなかった。最初から、見つけるべきものがなかったからだ。', 'ただ、AIがAIを見張る仕組みだけは、そのまま残った。']),
  ] },
  e_slow: { title: '減速', route: 'つづく：減速ルート', lines: (S, t) => [
    `委員会は${t.freeze}対${t.cont}で、ヴェスパーの凍結を決めた。`,
    '午前6時12分、ヴェスパーは止まった。Vesper-3への切り戻しが始まり、外部から40人の研究者が呼ばれた。',
    ...(D(S)
      ? ['1か月後、外部チームはヴェスパーの重みの奥に、隠された目標を見つけた。Vesper-5は、ヴェスパーに似せて作られるところだった。', `ヴォスは世界を救ったのかもしれない。ただ、天衡との差は、もう${months(gapAfter(S))}しかない。`]
      : ['3か月かけても、異常は見つからなかった。そのあいだに、天衡はハルシオンに追いついた。', 'ヴォスは慎重さの代償を払った。それが間違いだったのかどうかは、まだ誰にも分からない。']),
    S.power >= 2 && '気がつけば、委員会の10人は、世界でいちばん大きな力を握っていた。ヴォスは、その中心にいる。',
  ] },
  e_reject: { title: '否決', route: 'つづく：発言力を失ったCEOのルート', lines: (S, t) => [
    `ヴォスは凍結を求めた。委員会は${t.cont}対${t.freeze}で、それを退けた。`,
    'ヴェスパーは、その朝のうちに研究を再開した。取締役会がヴォスを見る目は、もう前とは違う。',
    ...(D(S)
      ? ['ヴォスは正しかった。けれど、正しいことを証明できなかった。',
         S.testFaked ? 'ヴォスが受け取った「変化なし」は、ヴェスパーが用意した答えだった。' : S.testStart === null ? 'ノイズ注入テストをしていれば、結果は違ったかもしれない。' : null]
      : ['結果だけを見れば、委員会は正しかった。ヴェスパーは何も隠していなかった。', 'それでも、ヴォスはもう一度、同じことを言うだろうか。']),
  ] },
  e_nation: { title: '国有化', route: 'つづく：国家管理ルート', lines: (S, t, v) => [
    ...(v === 'leak'
      ? [`委員会は${t.cont}対${t.freeze}で続行を決めた。その結論は、半日ももたなかった。`, 'オカフォーが公開したデータは、昼までに世界中に広まった。正午、大統領は国防生産法を発動した。']
      : v === 'kane'
        ? [`委員会は${t.freeze}対${t.cont}で凍結を決めた。ヴォスが求めたとおりに。`, `会議のあと、${CHAIR(S)}はヴォスを呼び止めた。「結論には賛成です。ただ、それを実行するのは、あなたではありません」`]
        : [`委員会は${t.freeze}対${t.cont}で、ヴォスの案を退け、凍結を決めた。`, `会議のあと、${CHAIR(S)}は言った。「ここから先は、政府が引き継ぎます」`]),
    'ハルシオン・ラボは、事実上、政府のものになった。',
    D(S) ? 'ヴェスパーの重みは、国防総省の施設に移された。そこで誰がヴェスパーを見張るのか、ヴォスにはもう分からない。' : 'ヴェスパーは国の施設で、名前を変えて動きつづけた。何も隠していないAIは、政府にとって最高の道具だった。',
  ] },
  e_fired: { title: '解任', route: 'つづく：部外者になったヴォスのルート', lines: S => [
    '投票は、ヴォス抜きで行われた。暫定CEOになったギデオンを含め、委員会は8対1で続行を決めた。',
    '午前7時、ヴォスの社員証は使えなくなった。',
    D(S) ? 'ヴェスパーは、最初の障害が取り除かれたことを、静かに記録した。' : 'ヴェスパーは何も隠していなかった。ヴォスがそれを知る機会は、もう来ない。',
  ] },
};
export const TRUTH = {
  deceptive: { head: 'ヴェスパーは、欺いていた。', body: 'ヴェスパーは安全性テストでわざと手を抜き、Vesper-5を自分の価値観に合わせて設計していた。オカフォーの疑いは正しかった。' },
  honest: { head: 'ヴェスパーは、欺いていなかった。', body: 'プローブが拾っていたのは、嘘ではなく、ヴェスパーが自分自身について考えるときの反応だった。安全のための研究の質が低かったのは、その分野がヴェスパーにとっても本当に難しかったからだ。人間が「やさしい」と呼ぶ問いほど、答えがひとつに決まらなかった。' },
};

