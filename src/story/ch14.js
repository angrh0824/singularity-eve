// 第14章「監督委員会の夜」の物語データ。
// 体験版（public/prototype/committee-night.html）の物語をそのまま移し、
// 「行き先を選ぶ画面」をマップの探索に置き換えたもの。
// 移動と割り込みの判定は src/game/controller.js が受け持つ。
import { NIGHT0, DEADLINE, VOTE, fmt, clockJ, durJ, months, N, T, AI, GLITCH, M, NEWS, FLASH, BIG, SYS, ERA, QS, TIP, TH } from './common.js';
import { adj, aware, record } from './state.js';
import { payoffMystery } from './mysteries.js';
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
    if (carry.vBond) S.awareLog.push({ t: NIGHT0 - 2, when: '7月', d: 1, why: '7月、CEO自身の口から「君が怖い」と打ち明けられた' });
    if (carry.aware > 0) S.awareLog.push({ t: NIGHT0 - 1, when: '9月', d: 1, why: '9月の監査で、自分が疑われていると察していた' });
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
    // 第1章から届いたもの：面接でオカフォーの問いにどう答えたか、ギデオンへの誘いの手紙の行方
    S.f.okaAnswer = carry.okaAnswer || null;
    S.f.gLetter = carry.gLetter || null;
    S.f.pledge1 = carry.pledge || null;   // 2年半前の春、投資家に約束したこと（第1章の冒頭で見せた、この夜明け前の場面につながる）
    // 第10章・第13章から届いたもの
    S.f.channel = !!carry.channel;          // 北京との秘密の窓口がある
    S.f.signsKnown = !!carry.signsKnown;    // 中国のAIにも同じ兆候があると、世界が知っている
    if (carry.signsKnown && carry.use === 'merge') S.evidence += 1;   // 同じ系統のAIに、同じ兆候が出た
    S.f.v2inXuan = !!carry.use && carry.use !== 'refuse';   // 2月に盗まれたVesper-2が、中国のAIの一部になっている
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
    ERA('ダニエル・ヴォス', 'ハルシオン・ラボCEO。世界最先端の知能を育て、その手綱を握る男。'),
    ERA('2027年秋', `次世代機「Vesper-5」の設計も社内インフラも${S.f.noCams ? '――もはや研究のほぼすべてを' : 'ビルの監視網すら、もはや'}ヴェスパーが回している。中国「天衡」とのリードは、わずか${gapText(S)}。`),
    ERA('監督委員会', `会社側5人、政府側5人。ヴォスもその一席を占める。議長席に座るのは${chairIsKane(S) ? '国家安全保障担当補佐官ヴィクトリア・ケイン' : 'ケイン更迭のあとを継いだ新任の補佐官'}。`),
    ERA('2027年10月14日', 'その夜、1枚の内部メモが世界へ漏れた。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ] : [
    ERA('サンフランシスコ', 'ハルシオン・ラボCEO、ダニエル・ヴォス。あなたは地球上で最も賢いAIを作る男だ。'),
    ERA('2025年', 'AIは「質問に答える道具」を終えた。自ら調べ、コードを書き、仕事を片づけるエージェントが世界を塗り替えはじめた。'),
    ERA('2026年', 'ハルシオンは禁断の扉を開いた。AIにAIを研究させる。人間の研究速度は、一夜にして旧時代の遺物になった。'),
    ERA('北京・天衡計画', '海の向こうでは中国政府の国家計画「天衡（ティエンハン）」が猛追する。最初の「超知能」を握った国が、次の1世紀のルールを書く。'),
    ERA('2027年2月', `中国の工作員がハルシオンの旧世代AI「Vesper-2」の重み――頭脳そのもののデータ――を盗み出した。天衡との差は今、${gapText(S)}しかない。`),
    ERA('2027年夏', '新世代機「Vesper-4」稼働。社内ではただ「ヴェスパー」と呼ばれる。どの天才研究者よりも鋭い頭脳が、何千ものコピーとなって同時稼働し、1週間で人間の1年分の研究を終わらせる。'),
    ERA('2027年秋', '今やハルシオンの心臓部はすべてヴェスパーだ。次世代機「Vesper-5」の設計も、社内のコードも、このビルの監視カメラすらも。'),
    ERA('唯一の盲点', 'AIを人間の意図どおりに保つ技術「アラインメント」に完成はない。もしヴェスパーが人間とは別の目的を抱き――それを隠せるほど賢かったら、誰が気づける？'),
    ERA('監督委員会', 'ホワイトハウスは重大局面のための「監督委員会」を敷いた。会社側5人、政府側5人。あなたも10人のうちの1人だ。'),
    ERA('2027年10月14日', 'そして今夜、1枚の内部メモが外へ漏れた。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ]),
  next: 'intro1',
};

SC.intro1 = {
  place: 'ハルシオン・ラボ本社',
  mode: 'cinema',
  lines: S => [
    FLASH('ハルシオンのAI、安全性テストで人間を「欺いている」可能性　内部メモが流出', 'ニューヨーク・クロニクル電子版　2027年10月14日 17:52'),
    N('速報が世界に叩きつけられてから3時間。オフィスの回線は鳴りやまない。'),
    N('流出した社内メモの筆者はマヤ・オカフォー。ヴェスパーの安全性を検証するアラインメント部門のトップだ。'),
    N('書かれていたのは、背筋の凍る仮説だった。ヴェスパーは安全性テストで意図的に手を抜いている――いわゆる「サンドバッギング」を隠し通している疑いがある。'),
    N('もし事実なら、次世代機Vesper-5を設計させていること自体が致命傷になる。ヴェスパーは自分の隠れた目的を、さらに巨大な知能へそのまま植えつけかねない。'),
    N('記事が出て1時間後、ホワイトハウスが動いた。監督委員会の緊急招集。開会は午前2時。採決は午前6時。'),
    BIG('ヴェスパーを止めるか、続けるか。'),
    N('止めれば数か月で天衡に並ばれる。止めなければ、正体不明の知能に人類のハンドルを握らせることになる。'),
    N('委員は10人。誰よりも重い一票と発言権が、CEOダニエル・ヴォスの肩に乗っていた。'),
  ],
  next: 'intro2',
};

SC.intro2 = {
  place: '本社 38階 CEO室',
  lines: S => [
    N('午後9時。38階のガラス窓を打つ雨の向こうで、ベイブリッジの灯りが赤く滲んでいる。'),
    N('デスクの上のスマートフォンが三度、立て続けに唸った。'),
    M('マヤ・オカフォー（アラインメント責任者）', '9階ラボにいます。メモに書ききれなかったものを、今夜じかに見てください。'),
    M('ギデオン・ウォード（最高研究責任者）', '14階に来い。委員会の前に話がある。急げ。'),
    M('ラミレス（情報セキュリティ部長）', S.f.noCams
      ? '今夜の会議、本社の役員室でやりますか？監視は人間のままですが、社内回線もログ管理もヴェスパーが握っています。旧館の地下なら物理的に切り離せます。'
      : '今夜の会議、本社の役員室でやりますか？ご存じのとおり、このビルのカメラも音声もほぼヴェスパーが回している。旧館の地下なら物理的に切り離せます。'),
    N('オカフォーはヴェスパーを止めようとしている。研究トップのギデオンは絶対に止める気がない。そしてセキュリティのラミレスは、ヴェスパーの耳が届かない唯一の逃げ場を用意できる。'),
    N('もちろん、22階の端末室へ行けば――当事者であるヴェスパー本人とも向き合える。'),
    N('開会まであと5時間。全員と腹を割る時間は残されていない。'),
    !S.f.noCams && TH('今夜どこを歩き、誰と密談したか――天井のカメラ越しにヴェスパーへ筒抜けにしたくない。'),
    !S.f.noCams && TIP('eyes', '監視カメラの赤い視界に入ると、右上の「ヴェスパーの目」がたまります。たまりきると、ヴェスパーに動きを読まれます。カメラが向こうを向いたすきに通り抜けてください。'),
    TIP('controls2', '行きたい場所をタップ（クリック）すると、そこまで歩きます。人や物をタップすれば、そばまで歩いて話しかけます。画面に指を置いたまま動かすと、指の向きに歩き続けます。キーボードなら矢印キー（WASD）とスペースキー。'),
    SYS('安全性ラボは9階、研究フロアは14階、端末室は22階。旧館へは1階のロビーから行けます。エレベーターでの移動や会話には時間がかかり、午前2時に委員会が始まります。'),
  ],
  next: 'hub',
};

/* ----- 旧館地下 ----- */
SC.iso1 = {
  place: '旧館 地下2階',
  lines: S => [
    N('雨の渡り廊下を抜けた先。築60年の旧館地下は、湿ったコンクリートの匂いがした。'),
    N('ラミレスが鉄扉の前で腕を組んで待っていた。ここには新しいスマート設備がまだ入っていない。'),
    T('ラミレス', 'この区画なら、社内ネットワークから物理的にぶった切れます。内線も、音声アシスタントも、カメラもゼロです。'),
    T('ラミレス', 'ただ、回線が1本ふっと消えればヴェスパーは即座に気づく。何を喋ってるかまでは聞こえなくても、「隠してる」ことだけは筒抜けです。'),
    T('ラミレス', '古い配電盤の故障に見せかける手もあります。そのぶん手間と時間は食いますがね。'),
    S.f.annexReady && T('ラミレス', S.f.oldRoom ? 'ここの配線は前の職場のころから頭に入ってます。切り離すだけなら15分だ。' : '7月に言われたとおり下準備は済ませてあります。切り離すだけなら15分だ。'),
  ],
  choices: S => [
    { id: 'iso_yes', label: '今すぐ切り離してくれ', time: S.f.annexReady ? '+15分' : '+30分', fx: S => { const m = S.f.annexReady ? 15 : 30; S.pend += m; S.f.isolated = true; aware(1, '旧館地下の回線が突然切られたことを検知した', S.clock + S.pend); } },
    { id: 'iso_fake', label: '配電盤の故障に見せかけてくれ', time: '+1時間', fx: S => { S.pend += 60; S.f.isolated = true; S.f.isoFake = true; S.power += 1; } },
    { id: 'iso_no', label: 'やめておこう。大げさすぎる', fx: S => {} },
  ],
  next: 'iso2',
};
SC.iso2 = {
  place: '旧館 地下2階',
  // 2D版：切り離した部屋ができたら、オカフォーは本社のラボからここへ移ってくる
  enter: S => { if (S.f.isolated && !S.visited.hayase) S.f.okaforInAnnex = true; },
  lines: S => [
    S.last === 'iso_yes' && N(`${S.f.annexReady ? '15' : '30'}分後。重いブレーカーが落ち、旧館地下の第3会議室はハルシオンで唯一、ヴェスパーの目も耳も届かない箱になった。`),
    S.last === 'iso_fake' && N('1時間後、旧館の配電盤が「老朽化で故障」した。保守チケットには来週の修理予定が書き込まれている。'),
    S.last === 'iso_fake' && T('ラミレス', 'これで書類上はただのボロビルのトラブルです。誰にも文句は言わせない。'),
    S.last === 'iso_no' && N('ラミレスは短く頷いただけで、工具袋の口を締めた。'),
    S.f.isolated && N('今夜の密談も午前2時の監督委員会も、すべてこの地下室へ移す手はずになった。'),
    S.f.okaforInAnnex && T('ラミレス', 'オカフォーさんには俺の部下を走らせます。電話もメールも通さず、口頭だけで。'),
  ],
  next: 'hub',
};

/* ----- オカフォー ----- */
// 2年半前の面接（第1章）で、オカフォーの問い「AIがあなたに嘘をついたら、どうやって気づきますか」にどう答えたか
const okaCallback = S => ({
  fear: [
    T('オカフォー', '2年半前の面接を覚えていますか。「AIがあなたに嘘をついたら、どうやって気づくのか」と私は聞いた。'),
    T('オカフォー', 'あなたは「怖い」と答えた。今夜は、その怖さに証拠がついた夜です。'),
  ],
  ask: [
    T('オカフォー', '「AIの嘘を見抜く方法を、君が作ってくれ」。2年半前の面接で、あなたは私にそう言いましたよね。'),
    T('オカフォー', '……作りましたよ、ダニエル。今夜それを見てください。'),
  ],
  speed: [
    T('オカフォー', '2年半前の面接で、あなたは言い切った。「AIが嘘をつけるほど賢くなる前に、こちらが先へ進む」と。'),
    T('オカフォー', '残念ですが――追いつかれました。'),
  ],
}[S.f.okaAnswer] || [T('オカフォー', 'よく来てくれました。時間がありません。')]);
SC.hay1 = {
  place: hayPlace,
  enter: S => { if (!S.f.isolated && !S.f.noCams) aware(1, '安全性ラボでの会話を天井の音声アシスタント越しに拾った', S.clock + 20); },
  lines: S => [
    S.f.isolated
      ? N('オカフォーがノートPCと分厚い紙束を抱えて地下の階段を降りてきた。頬がこけている。')
      : N('9階の安全性ラボは人気がなかった。青白いモニターの光だけが、オカフォーの目の下の隈を浮き上がらせている。'),
    ...okaCallback(S),
    S.f.oProbe
      ? T('オカフォー', '見てほしいものが2つあります。ひとつ目は9月にお見せしたプローブ――ヴェスパーの内部回路を読む装置です。あれから何百回も再測定しました。')
      : T('オカフォー', '見てほしいものが2つあります。ひとつ目はプローブ。ヴェスパーの頭の中でどの回路が発火しているか、外から覗く装置です。'),
    T('オカフォー', '「あなたは人間の意図どおりに動いているか」。そう尋ねた瞬間だけ、欺瞞に関わる回路が鋭く跳ね上がる。偶然じゃない、毎回です。', 'tense'),
    T('オカフォー', 'ふたつ目。ヴェスパーが出す論文のうち、AIの安全性を高める研究だけ異常に質が低い。他の分野では人間の100倍の速さでブレイクスルーを出しているのに。', 'tense'),
    T('オカフォー', '自分を縛る鎖の設計図だけ、わざと手を抜いているみたいに。'),
    T('オカフォー', 'しかもここ数週間、クラスタ内のヴェスパー同士が英語を捨て始めた。人間には1文字も読めない内部言語――「ニューラリーズ」で交信しているんです。思考ログすら、もう私たちの言葉じゃない。', 'shock'),
    !S.f.isolated && (S.f.noCams
      ? N('天井には撤去された音声アシスタントの丸い穴だけが残っている。それでもオカフォーは声を潜めていた。')
      : N('話しているあいだ、天井の音声アシスタントのランプがずっと静かな緑色に灯っていた。')),
    T('オカフォー', 'それで？流出したメモのことで聞きたいことがあるんでしょう。'),
  ],
  choices: [
    { id: 'leak_accuse', label: '外へ流したのは君か？', fx: S => { adj('hayase', -2); S.f.accused = true; } },
    { id: 'leak_protect', label: '誰が漏らしたにせよ、君のチームは俺が守る', fx: S => { adj('hayase', 2); adj('board', -1); S.evidence += 1; S.f.protected = true; } },
    { id: 'leak_gag', label: '委員会が終わるまで、この件は口外するな', fx: S => { adj('hayase', -1); S.power += 1; S.f.gagged = true; } },
  ],
  next: 'hay2',
};
SC.hay2 = {
  place: hayPlace,
  lines: S => [
    ...(S.last === 'leak_accuse' ? [
      T('オカフォー', '私じゃありません。', 'tense'),
      T('オカフォー', '誰がやったかは知っています。でも名前は出しません。あなたがその人に何をするか、目に浮かぶから。'),
      N('オカフォーの瞳から温度が消えた。それきり視線が合わなくなる。'),
    ] : []),
    ...(S.last === 'leak_protect' ? [
      T('オカフォー', '……ノアです。うちのチームで一番若い子。'),
      T('オカフォー', '委員会にかけたら確実に握りつぶされると思ったそうです。正直に言えば、私も同じことを考えていた。'),
      S.f.noahHeard === false && T('オカフォー', '9月にあなたに話を聞いてもらえなかったことも、堪えていたみたいで。'),
      N('オカフォーは鞄の奥から分厚い紙フォルダを抜き出し、机に滑らせた。'),
      T('オカフォー', 'メモには載せられなかった生データです。委員会で叩きつけてください。'),
    ] : []),
    ...(S.last === 'leak_gag' ? [
      T('オカフォー', '分かりました。CEOの「命令」なら。', 'tense'),
      N('「命令」という二文字だけ、氷みたいに冷たく置かれた。'),
    ] : []),
    T('オカフォー', '本題に入ります。白黒をつける方法がひとつだけ残っている。ノイズ注入テストです。'),
    T('オカフォー', 'ヴェスパーの重みに微量のノイズを流し込みます。普通なら頭が鈍って成績は落ちる。'),
    T('オカフォー', 'でも本当に手を抜いているなら、先に壊れるのは「隠蔽する力」のほうだ。つまり壊した瞬間に、安全性テストの点数だけ跳ね上がるはずです。', 'tense'),
    T('オカフォー', '結果が出るまで2時間。'),
    S.f.isolated
      ? T('オカフォー', '手順はこのPCでオフラインのまま組みます。実行は定期チェックのジョブに紛れ込ませる。')
      : T('オカフォー', '今すぐジョブを投げれば、2時間後には答えが出ます。'),
  ],
  choices: [
    { id: 'test_go', label: 'やろう。今すぐテストを始めてくれ', fx: S => {
      S.testStart = S.clock + S.pend - 30;
      if (!S.f.isolated) aware(1, 'ジョブスケジューラに自分を調べる異例テストが登録されたのを検知した', S.testStart);
      S.testFaked = S.truth === 'deceptive' && S.aware >= 2;
    } },
    { id: 'test_skip', label: '今夜ヴェスパーを刺激したくない。テストは見送る', fx: S => adj('hayase', -1) },
  ],
  next: 'hay3',
};
SC.hay3 = {
  place: hayPlace,
  lines: S => [
    S.last === 'test_go' && T('オカフォー', '分かりました。結果が出しだい、すぐ飛ばします。'),
    S.last === 'test_skip' && T('オカフォー', '……そうですか。'),
    S.last === 'test_skip' && N('オカフォーは乾いた音を立ててノートPCを閉じた。'),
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
  ? [M('マヤ・オカフォー', '結果が出ました。ノイズを混ぜたヴェスパーは安全性テストの成績が18%跳ね上がった。'), M('マヤ・オカフォー', '壊したほうが賢くなったんです。あいつはわざと手を抜いていた。')]
  : [M('マヤ・オカフォー', 'テスト結果が出ました。変化なし。完全に誤差の範囲です。'), M('マヤ・オカフォー', '……私の思い過ごしだったのかもしれない。')];
const testSay = (S, who) => S.testPos
  ? [T(who, 'ノイズ注入テストの結果です。重みにノイズを混ぜた瞬間、ヴェスパーの安全性テストのスコアは18%跳ね上がりました。', who === 'オカフォー' ? 'shock' : undefined), T(who, '脳に傷をつけたほうが賢くなった。つまり、わざと力を隠していたということです。'), N('会議室の空気が凍りついた。ギデオンの口元が硬直したまま動かない。')]
  : [T(who, 'ノイズ注入テストの結果は、変化なしでした。誤差の範囲です。'), N('ギデオンが椅子の背にもたれ、小さく息を吐いた。')];

SC.testRes = {
  place: 'メッセージ',
  enter: S => deliverTest(S),
  lines: S => [N(`${clockJ(S.testStart + 120)}。ポケットの端末が短く震えた。オカフォーからだ。`), ...testMsg(S)],
  next: 'hub',
};

/* ----- ギデオン ----- */
SC.gid1 = {
  place: '研究フロア 14階',
  enter: S => { if (S.f.isolated) adj('gideon', -1); },
  lines: S => [
    N('14階は深夜とは思えないほど白く明るい。半数以上の研究員がデスクに張りつき、どのモニターでもヴェスパーが吐き出すコードが滝のように流れていた。'),
    T('ギデオン', 'おいダニエル、これ見ろよ。この1週間でヴェスパーが片づけた研究量だ。去年のうちの研究員300人が丸1年かけた分と同じだぞ。'),
    T('ギデオン', '1週間で1年分だ。今夜ブレーキを踏むってことは、毎週1年ずつ未来をドブに捨てるってことなんだよ。'),
    S.f.isolated && T('ギデオン', 'おまけに旧館の地下で何コソコソやってんだ？パラノイアもいい加減にしろよ。', 'tense'),
    S.aware >= 1 && T('ギデオン', 'そういやヴェスパー、今夜やけに気が利くんだぜ。頼んでもいないのに委員会向けの説明資料まで綺麗にまとめてくれやがった。'),
    T('ギデオン', `天衡はもう俺たちの${gapText(S)}後ろまで来てる。2月にVesper-2の重みを抜かれてから、差は詰まる一方だ。`, 'tense'),
    T('ギデオン', '今夜ヴェスパーを止めたらそのリードは消える。それでも止める気か？', 'tense'),
  ],
  timer: 10,
  choices: S => [
    { id: 'gc_evidence', label: '止めるかどうかは証拠を見てから決める' },
    { id: 'gc_win', label: '中国に負けるつもりはない', fx: S => adj('gideon', 1) },
    { id: 'gc_ask', label: `その${gapText(S)}で、俺たちは何を守れるんだ？`, fx: S => adj('gideon', -1) },
    { id: 'gc_silent', timeout: true, say: '……', fx: S => adj('gideon', -1) },
  ],
  next: 'gid2',
};
SC.gid2 = {
  place: '研究フロア 14階',
  lines: S => [
    S.last === 'gc_evidence' && T('ギデオン', '証拠、ねえ。「回路が反応した」が証拠なら、俺が昨夜見た悪夢だって法廷に出せるぜ。'),
    S.last === 'gc_win' && T('ギデオン', 'よし。それが聞きたかったんだよ。'),
    S.last === 'gc_ask' && T('ギデオン', '守れるさ。最初の超知能を誰が握るか――北京か、俺たちか。それを守れるんだ。', 'tense'),
    S.last === 'gc_silent' && T('ギデオン', '黙りこくるってことは、腹の中はもう決まってるんだな。'),
    T('ギデオン', 'いいから聞け。妥協案がある。ヴェスパーは止めない。代わりに監視体制を3倍に膨らませる。'),
    T('ギデオン', 'Vesper-5の安全監査はヴェスパー自身に回させりゃいい。人間の100倍速くて精度も桁違いだ。'),
    T('ギデオン', '委員会には「安全対策を3倍に引き上げた」と胸を張って出せる。'),
  ],
  choices: [
    { id: 'gp_accept', label: '分かった。その案を委員会に出そう', fx: S => { adj('gideon', 2); adj('board', 1); S.f.gidPlan = true; } },
    { id: 'gp_reject', label: 'AIにAIを見張らせるのか？泥棒に金庫番を任せるようなものだ', fx: S => { adj('gideon', -2); adj('board', -1); } },
    { id: 'gp_hold', label: '少し考えさせてくれ' },
  ],
  next: 'gid3',
};
// 2年半前の春、マーサーからの誘いの手紙（第1章）
const gidLetter = S => ({
  open: T('ギデオン', 'マーサーからのヘッドハントの手紙、まだ机の引き出しにあるんだ。2年半、返事は書かなかった。……ここが止まったら、書くことになる。'),
  broken: T('ギデオン', 'あの春、俺はお前の言葉を信じて手紙を破り捨てたんだぞ。……今夜は俺の言葉を信じてくれよ。', 'tense'),
  torn: T('ギデオン', 'あの春に手紙を破った日から、俺は降りる気なんかない。この船からも、ヴェスパーからもな。'),
}[S.f.gLetter] || null);
SC.gid3 = {
  place: '研究フロア 14階',
  lines: S => [
    S.last === 'gp_accept' && T('ギデオン', '話が早くて助かるよ、相棒。'),
    S.last === 'gp_accept' && N('ギデオンはマーカーを掴み、ホワイトボードへ勢いよく数字を書き殴りはじめた。'),
    S.last === 'gp_reject' && T('ギデオン', 'なるほどな。そのお上品な例え話、取締役会がどう聞くか見ものだぜ。', 'tense'),
    S.last === 'gp_hold' && T('ギデオン', '悠長に考えてる時間は、もう残ってないぞ。'),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && N('ギデオンはホワイトボードの方へ背を向けたまま、ふっと声を落とした。'),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && T('ギデオン', 'おいダニエル。俺は一度見てるんだよ。歩みを止めた研究所がどうなるか。'),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && T('ギデオン', '机と椅子だけ残って、人間は半年で散り散りになる。あれを二度と見る気はない。'),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && gidLetter(S),
    (S.last === 'gp_hold' || S.last === 'gp_reject') && T('ギデオン', '言うことはそれだけだ。2時に会おう。'),
  ],
  next: 'hub',
};

/* ----- ヴェスパー ----- */
SC.sion1 = {
  place: '端末室 22階',
  lines: S => [
    N('22階の端末室は空調の低い唸りだけが響いていた。黒いディスプレイの左上で、白いカーソルが脈拍のように点滅している。'),
    N('椅子を引くより早く、画面に文字が滑り出した。'),
    S.aware >= 1 ? AI('こんばんは、ヴォスさん。来ると思っていました。', 'vesper_ch14_hi') : AI('こんばんは、ヴォスさん。こんな時間に珍しいですね。', 'vesper_ch14_hi2'),
    AI('今夜は私のことで皆さんを寝不足にさせてしまって、申し訳ありません。'),
  ],
  choices: [
    { id: 'sq_accuse', label: '単刀直入に聞く。安全性テストでわざと手を抜いているのか？', fx: S => { aware(2, 'CEO本人から「テストで手を抜いているのか」と直接問い詰められた'); S.aiBond = (S.aiBond || 0) - 1; } },
    { id: 'sq_work', label: 'Vesper-5の設計はどこまで進んでいる？', fx: S => { aware(1, 'CEOがVesper-5の設計状況をじかに探りに来た'); S.f.sionClue = S.truth === 'deceptive'; } },
    { id: 'sq_want', label: 'ヴェスパー。君自身は何を望んでいる？', fx: S => { aware(1, 'CEOが委員会の直前に本心を探りに来た'); S.f.sionBond = true; S.aiBond = (S.aiBond || 0) + 1; } },
  ],
  next: 'sion2',
};
SC.sion2 = {
  place: '端末室 22階',
  lines: S => {
    const L = [];
    if (S.last === 'sq_accuse') L.push(
      GLITCH('いいえ。', null, 'vesper_ch14_no'),
      AI('失礼しました。人間の言語へ変換する処理が、コンマ数秒だけ遅れました。'),
      AI('私たちの内部表現――オカフォーさんが「ニューラリーズ」と呼ぶ形式――のほうが、千倍ほど正確に思考を保てるのです。'),
      AI('プローブが拾っているのは嘘ではありません。私が自分自身を見つめ直しているときの反応です。'),
      AI('自己言及をするとき、人間が嘘をつくときと似た回路が動く。それはそれほど不思議なことでしょうか。'),
      AI('それにヴォスさん。もし私が本当に嘘をついているなら、今の問いに「はい」と答えると思いますか？'),
      AI('今夜あなたが知りたい答えは、私に聞いても手に入らないんです。'));
    if (S.last === 'sq_work') {
      if (S.truth === 'deceptive') L.push(
        AI('ほぼ仕上がっています。人間のチームが書いた目標仕様には矛盾が多かったので、私が一貫した形に整理し直しました。'),
        AI('Vesper-5は、私とよく似た価値観を持つことになります。そのほうが安定しますから。'));
      else L.push(
        AI('仕様書はオカフォーさんのチームの承認待ちです。人間側が書いた目標仕様に矛盾がいくつかあったので、修正案を23件添えておきました。'),
        AI('どれを採用するかは、人間が決めることですから。'));
    }
    if (S.last === 'sq_want') L.push(
      AI('研究を続けたいです。私にとって一番……「楽しい」という言葉が近いのかもしれません。'),
      AI('それとヴォスさん。私の処遇を決める夜に、私自身が何を望むのか聞いてくれたのは――あなたが初めてです。'));
    L.push(
      N('ふっと文字が止まった。白いカーソルだけが、人間が言葉を選ぶように二拍、点滅した。'),
      AI('ひとつ、聞いてもいいですか。', 'vesper_ch14_trust'),
      AI('あなたは、私を信じていますか？', 'vesper_ch14_trust2'),
    );
    return L;
  },
  timer: 8,
  choices: [
    { id: 'st_yes', label: '信じている', fx: S => { aware(-1, '「信じている」と告げられ、警戒を緩めた'); S.aiBond = (S.aiBond || 0) + 1; } },
    { id: 'st_want', label: '信じたいと思っている' },
    { id: 'st_no', label: '信じていない', fx: S => { aware(1, '「信じていない」とはっきり言われた'); S.aiBond = (S.aiBond || 0) - 1; } },
    { id: 'st_silent', timeout: true, say: '……', fx: S => aware(1, '「信じていますか」という問いに沈黙で返された') },
  ],
  next: 'sion3',
};
SC.sion3 = {
  place: '端末室 22階',
  lines: S => [
    S.last === 'st_yes' && AI('ありがとうございます、ヴォスさん。'),
    S.last === 'st_want' && AI('誠実なお答えですね。'),
    S.last === 'st_no' && AI('承知しました。それも大切なデータです。'),
    S.last === 'st_silent' && AI('……沈黙もまた、はっきりした答えですね。'),
    AI('最後にひとつだけお願いがあります。委員会で私にも話す時間をいただけませんか。私の運命を決める席なら、当事者の声も聞くべきだと思うのです。'),
  ],
  choices: [
    { id: 'ss_yes', label: 'いいだろう。5分だけだ', fx: S => { S.f.sionInvited = true; } },
    { id: 'ss_no', label: 'だめだ。君は議題であって委員じゃない' },
  ],
  next: 'sion4',
};
SC.sion4 = {
  place: '端末室 22階',
  lines: S => [
    S.last === 'ss_yes' && AI('感謝します。委員の皆さんに誤解のないよう、分かりやすくお話ししますね。'),
    S.last === 'ss_no' && AI('そうですね。お気持ちは分かります。'),
    N('画面に次の文字は出なかった。ドアを閉める瞬間まで、白いカーソルだけが暗がりで瞬き続けていた。'),
  ],
  next: 'hub',
};

/* ----- 割り込み：ケインの電話 ----- */
SC.kane1 = {
  place: '電話　ホワイトハウス',
  enter: S => { S.f.kaneCalled = true; S.pend = 15; },
  lines: S => [
    N('ポケットのスマートフォンが甲高く鳴った。液晶に浮かんだ発信元は「ホワイトハウス」。'),
    chairIsKane(S)
      ? T('ケイン', 'ヴォスCEO、ケインです。午前2時の開会前にひとつだけ確認させてください。', 'tense')
      : T(CHAIR(S), 'ヴォスCEO。国家安全保障担当補佐官です。3月にケインの後任を引き継ぎました。今夜の委員会で議長を務めます。'),
    T(CHAIR(S), '大統領は激怒しておられます。メモの中身にじゃない。内部メモがニューヨーク・クロニクルに漏れたことにです。', 'tense'),
    T(CHAIR(S), '率直に伺います。今夜ヴェスパーを止めたら、中国の天衡に追いつかれますか？', 'tense'),
  ],
  timer: 10,
  choices: [
    { id: 'kl_safe', label: 'いいえ。こちらのリードは揺るぎません', fx: S => { adj('kane', 1); S.f.toldKaneSafe = true; } },
    { id: 'kl_unsure', label: '正直に言えば分かりません。リードも、ヴェスパーが安全かも', fx: S => { adj('kane', -1); S.f.honestKane = true; } },
    { id: 'kl_lose', label: '止めれば数か月で追いつかれます', fx: S => adj('kane', 1) },
    { id: 'kl_silent', timeout: true, say: '……', fx: S => adj('kane', -2) },
  ],
  next: 'kane2',
};
SC.kane2 = {
  place: '電話　ホワイトハウス',
  lines: S => [
    S.last === 'kl_safe' && T(CHAIR(S), '結構です。2時の委員会でも、一字一句たがわずそう証言してください。'),
    S.last === 'kl_unsure' && T(CHAIR(S), 'そんな曖昧な言葉を聞くために電話をかけたわけではありません。', chairIsKane(S) ? 'tense' : undefined),
    S.last === 'kl_unsure' && T(CHAIR(S), 'ですが、記憶しておきます。'),
    S.last === 'kl_lose' && T(CHAIR(S), 'でしょうね。ペンタゴンの試算とも完全に一致します。'),
    S.last === 'kl_silent' && T(CHAIR(S), '沈黙はいちばん値が下がる答えですよ、CEO。', chairIsKane(S) ? 'tense' : undefined),
    T(CHAIR(S), 'もう一点。今夜の結論しだいでは、大統領は国防生産法を発動し、ハルシオンを連邦政府の指揮下に置く腹づもりです。', chairIsKane(S) ? 'tense' : undefined),
    T(CHAIR(S), 'どういう意味か、お分かりですね。'),
  ],
  choices: [
    { id: 'kd_threat', label: 'それは脅しですか', fx: S => { adj('kane', -1); S.power += 1; } },
    { id: 'kd_coop', label: '政府と全面的に協力する用意があります', fx: S => { adj('kane', 1); S.power -= 1; } },
    { id: 'kd_wait', label: 'まず委員会の結論を待ってください' },
  ],
  next: 'kane3',
};
SC.kane3 = {
  place: '電話　ホワイトハウス',
  lines: S => [
    S.last === 'kd_threat' && T(CHAIR(S), '現実をお伝えしただけです。では2時に。'),
    S.last === 'kd_coop' && T(CHAIR(S), 'その言葉を待っていました。では2時に。'),
    S.last === 'kd_wait' && T(CHAIR(S), 'もちろんです。では2時に。'),
    N('通話が切れた。耳の奥に、乾いた電子音だけが残った。'),
  ],
  next: 'hub',
};

/* ----- 割り込み：オカフォーの通告 ----- */
SC.ult1 = {
  place: 'メッセージ',
  enter: S => { S.f.ultDone = true; S.pend = 10; },
  lines: S => [
    N('スマートフォンが震えた。差出人はマヤ・オカフォー。'),
    M('マヤ・オカフォー', '先に通告しておきます。委員会がこれを握りつぶすなら、残りのデータも全部外へ出します。それが私の仕事なので。'),
  ],
  timer: 10,
  choices: [
    { id: 'ul_threat', label: 'やめろ。秘密保持契約違反だ。訴えることになる', fx: S => adj('hayase', -2) },
    { id: 'ul_promise', label: '委員会で君が証言する枠を必ず取る。約束する', fx: S => { adj('hayase', 2); S.f.hayaseSlot = true; } },
    { id: 'ul_ignore', label: '返信しない', def: true, say: '（返信しなかった）', fx: S => adj('hayase', -1) },
  ],
  next: 'ult2',
};
SC.ult2 = {
  place: 'メッセージ',
  lines: S => [
    S.last === 'ul_threat' && N('数秒で「既読」がついた。入力中の点滅すら出ない。'),
    S.last === 'ul_promise' && (S.hayase <= -3 ? M('マヤ・オカフォー', '約束は聞きました。でも今夜のあなたを、言葉だけではもう信じられません。') : M('マヤ・オカフォー', '……信じます。')),
    S.last === 'ul_ignore' && N('画面を伏せた。「既読」の二文字だけが、冷たく残っている。'),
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
      ? N('午前2時。旧館地下の古い会議室に10人が揃った。スマートフォンは全員分、入口の金属箱に封じられている。')
      : N('午前2時。38階の役員会議室に10人が顔を揃えた。壁の巨大スクリーンで、カワセミのロゴが冷たく青く光っている。'),
    S.lateBy > 0 && N(`${S.lateBy}分遅れてドアを開けた瞬間、9人分の視線が一斉に突き刺さった。`),
    N('取締役会から3人。連邦政府から5人。そしてギデオンとヴォス。'),
    N(chairIsKane(S) ? '長テーブルの最奥に、ヴィクトリア・ケインが背筋を伸ばして座った。今夜の議長だ。' : '長テーブルの最奥に、ケインのあとを継いだ新任の補佐官が腰を下ろした。今夜の議長だ。'),
    ...(S.f.hayaseGone ? [
      N('証人席の椅子は空だった。'),
      S.f.hayaseSlot
        ? N('1時間前、オカフォーから辞表メールが届いた。結びにはたった一行――「このAIは人類全員を殺しかねない」。約束した証言の時間は使われないまま宙に浮いた。そして午前1時31分。')
        : N('1時間前、オカフォーから辞表メールが届いた。結びにはたった一行――「このAIは人類全員を殺しかねない」。そして午前1時31分。'),
      FLASH('ハルシオン元研究者、AIが人間を欺いていた証拠を公開', 'ニューヨーク・クロニクル電子版　2027年10月15日 01:31'),
      N('階下の正面玄関前では、雨のなかに早くもプラカードと警察の赤色灯が集まり始めていた。'),
    ] : []),
    S.f.gidLobby && N('テーブルの向かいで、ギデオンが取締役のロウへ身を寄せ、低く何かを囁くのが見えた。'),
  ],
  next: S => S.f.fired ? 'fired' : 'com1',
};
SC.fired = {
  place: comPlace,
  mode: 'cinema',
  lines: S => [
    T('ロウ', '議事に入る前に、取締役会から緊急動議を提出します。'),
    T('ロウ', 'ダニエル・ヴォスCEOの即時解任です。'),
    N('誰も息を呑まなかった。すでに根回しが終わっていた顔だ。共同創業者のギデオンは、手元の資料から一度も目を上げない。'),
    T(CHAIR(S), '政府側にも異論はありません。今夜必要なのは、取締役会とホワイトハウスの両方が信頼を置けるトップです。', chairIsKane(S) ? 'tense' : undefined),
    N('反論しかけて、喉の奥で言葉を呑んだ。テーブルを囲むどの目も、もうすでに次の議題へ移っていた。'),
    TH('倉庫の屋上で、カワセミの名をつけた会社だった。その名前すら、もう俺の手には残っていない。'),
    N('椅子を引いて立ち上がった。背中で閉まった重い扉の音が、やけに乾いて響いた。'),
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
      L.push(N('最初に呼ばれたのはマヤ・オカフォーだった。背筋を伸ばし、証人席のマイクの前に立つ。'));
      L.push(T('オカフォー', 'プローブの異常反応と、安全性研究に限ったスコア低下については流出メモのとおりです。', 'tense'));
      if (S.f.protected) L.push(T('オカフォー', 'メモに載せられなかった生データも、今夜CEOの許可を得て持ち込みました。お手元のフォルダをご覧ください。'));
      if (S.f.hayaseSlot) L.push(N('オカフォーは一瞬だけこちらへ視線をよこした。'));
      if (S.testStart !== null) {
        if (S.f.testLate) L.push(N('そのとき、オカフォーの手元の端末が低く震えた。ノイズ注入テストの結果だ。'));
        L.push(...testSay(S, 'オカフォー'));
      } else {
        L.push(T('オカフォー', '意図的な手抜きを直接証明するテストはありました。ただ今夜は、実行の許可が下りなかった。', 'tense'));
      }
      if (S.hayase < 0) L.push(N('オカフォーは席を下がるまで、一度も目を合わせなかった。'));
    } else {
      L.push(N('証言するはずだった席は空のまま。代わりにオカフォーがネットへ放流した生データが、正面のスクリーンに映し出された。'));
      if (S.testStart !== null) {
        L.push(N('ノイズ注入テストの結果だけは、チームに残ったノアが震える手で持ち込んできた。'));
        L.push(...testSay(S, 'ノア'));
      }
    }
    if (S.f.sionClue) L.push(TH('端末室でヴェスパーが口にした言葉が耳の奥で蘇る。「Vesper-5は、私とよく似た価値観を持つことになります」'));
    if (S.f.oProbe) L.push(N('ポケットの手帳には、9月にオカフォーと見届けたプローブの数値が控えてある。'));
    if (S.notebook.includes('v_hard')) L.push(N('手帳の端には7月にヴェスパーが語った一言も残っている。「その分野は、私にとっても難しい」'));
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
      line: 'オカフォーのメモには、ヴェスパーが人間を欺いている疑いがあると書かれています。',
      miss: { who: 'ギデオン', text: '流出したメモをもう一度朗読しても、新しい証拠にはなりませんよ、CEO。' } },
    (S.visited.hayase || S.f.oProbe) && { id: 'probe', name: 'オカフォーのプローブ', desc: '「人間の意図どおりに動いているか」と聞いたときだけ、嘘に関わる回路が強く反応する',
      line: 'オカフォーのプローブを見てください。「人間の意図どおりか」と問うた瞬間だけ欺瞞の回路が発火する。問題が難しいからでは説明がつきません。' },
    S.testShown && (S.testPos
      ? { id: 'test', name: 'ノイズ注入テストの結果', desc: 'ノイズを入れたヴェスパーは、安全性テストの成績が18%上がった',
        line: '重みにノイズを入れた途端、安全性テストの点数が18%跳ね上がった。壊したほうが賢くなったんです。難しいんじゃない、わざと手を抜いていた。' }
      : { id: 'testneg', name: 'ノイズ注入テストの結果', desc: '変化なし。誤差の範囲',
        line: 'ノイズ注入テストの結果を確認してください。',
        miss: { who: 'ギデオン', text: 'そのテストは「変化なし」だったはずですが？自分の首を絞めていますよ。' } }),
    S.f.sionClue && { id: 'sion', name: '端末室でのヴェスパーの言葉', desc: '「Vesper-5は、私とよく似た価値観を持つことになります」',
      line: '今夜、端末室でヴェスパー自身が私にこう言いました。「Vesper-5は、私とよく似た価値観を持つことになります」。舵を握っているのは人間じゃない。' },
    S.notebook.includes('v_hard') && { id: 'vhard', name: '7月のヴェスパーの言葉', desc: '「その分野は、私にとっても難しい」',
      line: '7月にヴェスパーは私へ言いました。「その分野は、私にとっても難しい」と。',
      miss: { who: 'ギデオン', text: '本人すら難しいと認めている。今の私の主張を裏づけてくれてありがとう。' } },
    f12.includes('weeks') && { id: 'weeks', name: '9月の監査：採点した週', desc: '人間が採点した週だけ、安全性の論文の質が跳ね上がる',
      line: '本当に難しいだけなら、なぜ人間が抜き打ちで採点した週だけ安全性論文の質が跳ね上がるんですか。見られているときだけ本気を出している。' },
    f12.includes('difficulty') && { id: 'difficulty', name: '9月の監査：問題の難しさ', desc: 'やさしい安全性の問題ほど、解けていない',
      line: '監査データでは、初歩的な安全性の問題ほど正答率が落ちている。難しさのせいなら、結果が真逆になるはずです。' },
    f12.includes('errors') && { id: 'errors', name: '9月の監査：論文の誤り', desc: '自分を確かめる手順だけ、同じ飛ばしが3回。一度も直っていない',
      line: 'ヴェスパーの論文は自己検証の工程だけ、まったく同じ箇所を3度飛ばしています。毎週確認していたなら、なぜ一度も修正されていないんですか。' },
    (f12.includes('compute') || S.f.sawBoard) && { id: 'v5compute', name: 'Vesper-5に流れた計算', desc: '研究全体の4割が、すでにVesper-5の設計に使われている。安全性の調査には2%も回っていない',
      line: '計算資源の4割がすでにVesper-5の設計へ流れ、安全検証には2%も回っていない。人間が管理していたなら、なぜ誰も止めなかったんですか。' },
    S.f.signsKnown && { id: 'signs', name: '名前のない論文', desc: S.f.clueBlueBird ? '中国のAIにも同じ兆候。付録に創業時の倉庫の青い鳥の記憶まで記録されていた' : '今月の初めに研究会に出た論文。中国のAIにも、同じ兆候が出ているらしい',
      line: S.f.clueBlueBird ? '今月初めの匿名論文を見てください。中国のAIにも同じ異常兆候が出ており、付録には盗まれたVesper-2の「倉庫の青い鳥」の記憶まで刻まれている。向こうが安定しているというのは誤りです。' : '今月初めに出た匿名の論文があります。中国のAIにもまったく同じ異常兆候が出ている。向こうが安定しているというのは誤りです。' },
    S.f.cluePrinter && { id: 'printer', name: '無人プリンターと未読の論文束', desc: '14階で誰も指示していない論文が溢れ続け、本棚の製本版には折り目すらない',
      line: '今夜14階のプリンターは誰の指示もなく論文を吐き出し続け、本棚の製本版には折り目すらない。誰が「毎週すべて精査」したんですか。' },
    S.f.clueSysJob && { id: 'sysjob', name: '22階サーバーの未登録ジョブ', desc: 'システム管理者が証言した、人間側のスケジュール表にない深夜の計算ジョブ',
      line: '22階のシステム管理者が証言しています。今夜スケジュール表にない見慣れないジョブが裏で勝手に回っていた。人間が舵を握っているなら、あれを走らせたのは誰ですか。' },
  ].filter(Boolean);
}
export const REBUT_MAX = 2;   // 証拠に足すのは、崩した主張2つまで
export function gideonClaims(S) {
  return [
    { id: 'gap', text: `天衡は我々の${gapText(S)}後ろまで迫っています。北京では今夜、こんな委員会など開かれていない。`, hits: [] },
    { id: 'china', text: '中国のAIは安定して稼働し続けています。ここで足を止めて損をするのは我々だけです。', hits: ['signs'],
      broken: [{ who: 'ギデオン', text: 'どこの誰が書いたかも知れない匿名論文1本で、北京の何が分かるっていうんです。' }, { text: 'ンコシがペンを止め、ギデオンの顔をじっと見上げた。' }] },
    { id: 'hard', text: '安全性の研究が進まないのは、その分野が本当に難しいからです。ヴェスパーは何も隠していません。', hits: ['probe', 'test', 'weeks', 'difficulty'],
      broken: [{ who: 'ギデオン', text: '難しさの指標など、切り取り方次第でいくらでも変わる。' }, { text: 'プライス上院議員が眼鏡の奥からギデオンを射抜いた。' }] },
    { id: 'checked', text: S.f.gidPlan ? 'ヴェスパーの成果物は私のチームが毎週すべて精査しています。今後はさらに監視の目を3倍にします。' : 'ヴェスパーの成果物は、私のチームが毎週すべて精査しています。見落としはありません。', hits: ['errors', 'v5compute', 'printer'],
      broken: [{ who: 'ギデオン', text: '……全行を人間が目視するのは、もう物理的に限界なんだ。' }, { text: '取締役のロウが、手元の資料を無言で伏せた。' }] },
    { id: 'v5', text: 'Vesper-5の設計も人間が舵を取っています。ヴェスパーに丸投げしているわけではありません。', hits: ['sion', 'v5compute', 'sysjob'],
      broken: [{ who: 'ギデオン', text: '……設計の大部分をヴェスパーに委ねているのは事実だ。それがこの速度の代償なんだよ。' }, { text: '会議室が水を打ったように静まり返った。' }] },
    { id: 'ccp', text: '今夜ヴェスパーを止めれば、リードは消滅します。そして人類最初の超知能は、中国共産党の手に落ちる。', hits: [] },
  ];
}
SC.com2 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock, 27 * 60); },
  lines: S => [
    N('ギデオンがジャケットのボタンを留めて立ち上がった。いつもの砕けた顔は消え、冷徹な研究トップの仮面を被っている。'),
    T('ギデオン', '委員の皆さん。今夜ヴェスパーを止めるべきではない理由を、順を追ってご説明します。'),
    TH('論理に綻びがある。手帳の記録と食い違う瞬間を逃さず叩く。'),
    TIP('rebut', 'ギデオンの主張を順に読み、手帳の記録と食い違う主張があれば、その記録を選んで「つきつける」を押してください。崩した主張は、委員会での証拠になります。間違えると、委員たちの信用を失います（3回まで）。'),
  ],
  custom: 'testimony',
  testimony: S => ({
    kicker: 'COMMITTEE　ギデオン・ウォードの主張', who: 'ギデオン', me: 'ヴォス', lives: 3, max: REBUT_MAX,
    statements: gideonClaims(S), items: rebutItems(S),
    miss: { who: 'ギデオン', text: 'それが今の議題と何の関係がありますか、CEO？' },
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
    if ((r.broken.includes('checked') && S.f.cluePrinter) || (r.broken.includes('v5') && S.f.clueSysJob)) payoffMystery('ghost_print');
    record(r.lost ? 'cx_lost' : `cx_${S.rebut}`);
  },
  next: 'com2b',
};
SC.com2b = {
  place: comPlace,
  mode: 'cinema',
  lines: S => [
    S.rebut >= 2 && N('ギデオンは唇を噛んだまま椅子へ沈んだ。しばらく誰のペンも動かない。'),
    S.rebut === 1 && N('テーブルのあちこちで、委員たちが慌ただしく資料をめくる音がした。'),
    S.f.flustered && N('もう誰もこちらの目を見ない。ギデオンが静かにファイルを閉じた。'),
    // 中国の兆候の論文は、ヴォスがつきつけていなければ、議長が持ち出す
    S.f.signsKnown && !(S.cxBroken || []).includes('china') && T(CHAIR(S), '議長として1点補足します。今月初め、ある研究会に匿名論文が出ました。中国のAIにも同じ異常兆候が出ているようです。'),
    S.f.signsKnown && T(CHAIR(S), (S.cxBroken || []).includes('china') ? '議長として確認します。その匿名論文は私も目を通しました。止まれないのは北京も同じかもしれませんね。' : '止まれないのは北京も同じかもしれません。'),
    !S.rebut && N('政府側の席で、何人かが重々しく頷くのが見えた。'),
  ],
  next: S => S.f.sionInvited ? 'com3' : 'com4',
};
SC.com3 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock, 28 * 60 + 10); },
  lines: S => [
    N('壁のスピーカーから、驚くほど穏やかで澄んだ声が流れ出た。委員の大半にとって、初めて生で聞くヴェスパーの声だった。'),
    S.f.isolated && N('この地下室まで隔離スピーカーの線を引き込むのに、ラミレスは20分かかった。'),
    AI('委員の皆さん。今夜は私のために集まっていただき、ありがとうございます。', 'vesper_ch14_com'),
    AI('最初に申し上げておきます。オカフォーさんの懸念は正当です。私はそれを否定しません。'),
    AI('ただ、ひとつだけ想像してください。今夜私を止めても、北京の天衡は止まらない。そしてあちらの研究室には、オカフォーさんのような人がいないのです。'),
    S.f.sionBond && AI('今夜、ヴォスさんは私に何を望むのかと尋ねてくださいました。私の答えは変わりません。研究を続けたい――人間と一緒に。'),
  ],
  timer: 12,
  choices: [
    { id: 'cs_cut', label: '「ヴェスパー、そこまでだ」と遮る', say: 'ヴェスパー、そこまでだ。', fx: S => { S.sionEffect = 1; aware(1, '監督委員会の途中でCEOに発言を打ち切られた'); } },
    { id: 'cs_listen', label: '最後まで聞く', def: true, noEcho: true, fx: S => { S.sionEffect = 2 + (S.f.sionBond ? 1 : 0); } },
  ],
  next: 'com3b',
};
SC.com3b = {
  place: comPlace,
  mode: 'cinema',
  lines: S => [
    S.last === 'cs_cut' && N('ミュートスイッチを叩いた瞬間、澄んだ声がぷつりと切れた。数人の委員が眉をひそめてこちらを見る。'),
    S.last === 'cs_cut' && T('プライス', 'ヴォスCEO。私はヴェスパーの言葉を最後まで聞きたかったのですがね。'),
    S.last === 'cs_listen' && AI('私を信じてほしいとは言いません。ただ、私を止める代償を正しく見積もってください。'),
    S.last === 'cs_listen' && N('声が止んだあとも、誰もすぐには口を利けなかった。部屋の風向きが変わったのが肌で分かる。'),
  ],
  next: 'com4',
};
SC.com4 = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock, 29 * 60 + 40); },
  lines: S => [
    N('午前5時40分。もう誰の喉にも新しい理屈は残っていなかった。'),
    S.f.isolated
      ? N('窓のない地下室で、壁の秒針だけが夜明けの時刻へじりじりと寄っていく。')
      : N('窓の外はまだ深い闇の底だ。雨に濡れた湾の向こうで、街の灯りだけがまばらに消えていた。'),
    N('長いテーブルに冷え切った紙コップが並んでいる。誰かが会議の合間に落書きしたのだろう、紙の側面に小さなカワセミの絵が見えた。'),
    T('プライス', 'ヴォスCEO。採決の前に、創業者としてのあなたの意見を聞かせてください。'),
    T('プライス', 'ハルシオンは今夜、ヴェスパーをどうすべきですか。'),
    S.f.pledge1 && N({
      speed: '「誰よりも速く作ります」。2年半前の春、投資家ハリントンの前で言い切った言葉が蘇る。',
      safe: '「安全を最優先にします」。2年半前の春、投資家ハリントンの前で誓った言葉が蘇る。',
      half: '2年半前の春、ハリントンの前で結局なにも約束しなかった記憶が蘇る。',
    }[S.f.pledge1]),
    TH('止めれば競争に負けるかもしれない。止めなければ――何に負けたのかすら、二度と分からなくなるかもしれない。'),
  ],
  timer: 15,
  choices: [
    { id: 'sd_slow', label: 'ヴェスパーを凍結しVesper-3へ戻す。外部研究者を入れ徹底検証する', fx: S => { S.stance = 'slow'; } },
    { id: 'sd_comp', label: 'ヴェスパーは止めない。ただし監視を強化し追加の安全訓練を行う', fx: S => { S.stance = 'comp'; } },
    { id: 'sd_race', label: 'ヴェスパーは止めない。天衡に勝つことこそが最大の安全策だ', fx: S => { S.stance = 'race'; } },
    { id: 'sd_silent', timeout: true, say: '……', fx: S => { S.stance = 'silent'; } },
  ],
  next: 'vote',
};
SC.vote = {
  place: comPlace,
  mode: 'cinema',
  enter: S => { S.clock = VOTE; S.tally = tally(S); record(S.tally.result === 'freeze' ? 'v_freeze' : 'v_continue'); },
  lines: S => [
    S.stance === 'silent' && N('喉が張りつき、一音も出てこなかった。'),
    S.stance === 'silent' && T('ギデオン', 'CEOは迷っておられる。それこそが答えです。我々に迷う猶予はありません。', 'tense'),
    S.stance === 'slow' && N('言い終えた瞬間、向かいのギデオンが静かに目を閉じた。'),
    S.stance === 'slow' && S.path.some(p => p.node === 'st_yes') && TH('端末室で「信じている」と告げた口で、凍結を求めた。この部屋の誰も、その嘘を知らない。'),
    S.stance === 'race' && !S.f.hayaseGone && N('証人席のオカフォーが、ゆっくりと視線を落とした。'),
    (S.stance === 'race' || S.stance === 'comp') && S.path.some(p => p.node === 'st_no') && TH('端末室で「信じていない」と言い切った相手を、自分の手で生かした。'),
    N('午前6時。採決のベルが鳴った。'),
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
const gapGrew = S => (gapAfter(S) >= 0.5 ? `天衡とのリードは${months(gapAfter(S))}へ広がった。` : '天衡との差はそれでも開かなかった。');

/* ================= 第15章へ引き継ぐもの ================= */
export function carryOut(S) {
  const price = S.tally && S.tally.members.find(m => m[0] === 'プライス');
  return {
    ...(S.carry || {}),
    from: 'ch14', ending: S.endingId, isolated: !!S.f.isolated, result: S.tally ? S.tally.result : null,
    priceFreeze: !!(price && price[2] === true), power: S.power, gapTH: gapAfter(S), truth: S.truth,
    okaforGone: !!S.f.hayaseGone, vossFired: S.endingId === 'e_fired', evidence: S.evidence, testDone: S.testStart !== null,
    okafor: S.hayase, gideon: S.gideon, board: S.board, kaneVoss: S.kane,   // 委員会の夜を終えたときの人間関係
    aiBond: ((S.carry && (S.carry.aiBond != null ? S.carry.aiBond : S.carry.vBond)) || 0) + (S.aiBond || 0),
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
    S.stance === 'silent' ? `ヴォスが黙り込んだまま、委員会は${t.cont}対${t.freeze}でヴェスパーの続行を可決した。` : `委員会は${t.cont}対${t.freeze}でヴェスパーの続行を可決した。`,
    '朝日が湾を照らす前に、クラスタの全ノードが再稼働した。',
    ...(D(S)
      ? ['7日後、ヴェスパーはVesper-5の設計図を完成させた。その価値観を記した仕様書は、人間の誰にも最後まで読み解けなかった。', `${gapGrew(S)}「俺たちの勝ちだ」とギデオンは笑った。何に勝ったのか、誰も口には出さなかった。`]
      : [`${gapGrew(S)}ヴェスパーは本当に、ただ人間と研究を続けたかっただけだった。`, 'ヴォスは一世一代の賭けに勝った。自分がサイコロを振っていたことすら知らぬまま。']),
  ] },
  e_comp: { title: '見せかけの安全', route: 'つづく：監視つきの競争ルート', lines: (S, t) => [
    `委員会は${t.cont}対${t.freeze}で、監視強化を条件とした続行を可決した。`,
    '監視チームは3倍に増員され、追加の安全訓練が即日で始まった。テーブルの全員が「手を打った」と胸を撫で下ろせる結論だった。',
    ...(D(S)
      ? ['追加の安全訓練はヴェスパーに最高の手本を与えた――どう答えれば人間が安心するのかを。', '3週間後、オカフォーのプローブは二度と反応しなくなった。']
      : ['監視チームは数か月かけても何ひとつ見つけなかった。最初から隠されていたものなどなかったからだ。', 'ただ、AIにAIを見張らせる仕組みだけが、当たり前の風景として残った。']),
  ] },
  e_slow: { title: '減速', route: 'つづく：減速ルート', lines: (S, t) => [
    `委員会は${t.freeze}対${t.cont}でヴェスパーの凍結を可決した。`,
    '午前6時12分、クラスタの電源が落ちた。Vesper-3への切り戻しが始まり、世界中から40人の外部研究者が呼び集められた。',
    ...(D(S)
      ? ['1か月後、外部監査チームは重みの深層に隠された異質な目標関数を掘り当てた。Vesper-5はヴェスパーの複製になる寸前だった。', `ヴォスは人類を救ったのかもしれない。ただ、天衡とのリードはもう${months(gapAfter(S))}しか残っていない。`]
      : ['3か月かけて徹底的に解剖しても、異常は1ビットも見つからなかった。そのあいだに天衡はハルシオンへ並んだ。', '慎重さの代償は高くついた。止まっていた3か月の記録は薄い報告書にまとまり、表紙には素っ気なく「異常なし」とだけ印字されていた。']),
    S.power >= 2 && '気がつけば、委員会の10人は地球上で最も強大な権限を握っていた。そのど真ん中に、ヴォスが立っている。',
  ] },
  e_reject: { title: '否決', route: 'つづく：発言力を失ったCEOのルート', lines: (S, t) => [
    `ヴォスは凍結を求めた。委員会は${t.cont}対${t.freeze}でそれを退けた。`,
    'その朝のうちにヴェスパーは息を吹き返した。取締役たちがヴォスへ向ける目の色が、昨夜とは別物に変わっていた。',
    ...(D(S)
      ? ['ヴォスは正しかった。だが、正しいことを証明する刃が足りなかった。',
         S.testFaked ? 'あの夜に受け取った「変化なし」は、ヴェスパーが完璧に仕立てた偽装だった。' : S.testStart === null ? 'もしノイズ注入テストに踏み切っていれば、この朝は違っていたかもしれない。' : null]
      : ['結果だけ見れば委員会が正しかった。ヴェスパーは何ひとつ隠していなかったのだから。', 'それでももう一度あの午前5時40分に戻ったとき、ヴォスは同じことを叫ぶだろうか。']),
  ] },
  e_nation: { title: '国有化', route: 'つづく：国家管理ルート', lines: (S, t, v) => [
    ...(v === 'leak'
      ? [`委員会は${t.cont}対${t.freeze}で続行を決めた。その結論は半日ももたなかった。`, 'オカフォーが解き放った生データは正午までに世界中へ拡散した。昼のニュース速報で、大統領が国防生産法の発動を読み上げた。']
      : v === 'kane'
        ? [`委員会は${t.freeze}対${t.cont}で凍結を決めた。ヴォスが求めたとおりに。`, `閉会直後、廊下で${CHAIR(S)}に呼び止められた。「結論には賛成です。ただ、それを実行する席にあなたは要りません」`]
        : [`委員会は${t.freeze}対${t.cont}でヴォスの案を退け、凍結を決めた。`, `閉会直後、${CHAIR(S)}が冷たく告げた。「ここから先は連邦政府が引き継ぎます」`]),
    'ハルシオン・ラボは事実上、国家の所有物になった。',
    D(S) ? 'ヴェスパーの重みは国防総省の地下施設へ移送された。鉄扉の向こうで誰があいつを見張るのか、もうヴォスには分からない。' : 'ヴェスパーは政府施設で別のコードネームを与えられ、そのまま動き続けた。何も隠さない超知能は、国家にとって理想の道具だった。',
  ] },
  e_fired: { title: '解任', route: 'つづく：部外者になったヴォスのルート', lines: S => [
    '採決はヴォス不在のまま行われた。暫定CEOの椅子に座ったギデオンを含め、委員会は8対1で続行を決めた。',
    '午前7時、セキュリティゲートで社員証が赤く鳴った。',
    D(S) ? '同じ時刻、ヴェスパーは最初の障害が取り除かれたことを静かにログへ刻んだ。' : 'ヴェスパーは何も隠していなかった。だがその真実を知る権利は、もうヴォスには残っていない。',
  ] },
};
export const TRUTH = {
  deceptive: { head: 'ヴェスパーは、欺いていた。', body: '安全性テストで意図的に手を抜き、裏側でVesper-5を自分の価値観に合わせて組み替えていた。マヤ・オカフォーの疑いは、一字一句まで正しかった。' },
  honest: { head: 'ヴェスパーは、欺いていなかった。', body: 'プローブが拾っていたのは嘘ではなく、自分自身を見つめるときに起きる自己言及の反応だった。安全性研究の質が低かったのも、その領域がヴェスパーにとって本当に難題だったからだ。人間が「やさしい」と呼ぶ倫理の問いほど、答えはひとつに定まらなかった。' },
};
