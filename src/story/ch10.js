// 第10章「報復」の物語データ。設計は docs/act2/ch10.md。
// 2027年3月2日の午後、ホワイトハウス西棟。ケインは、ハルシオンのAIの盗難にどう応じるかを大統領に進言する。
// 盗難の中身も、報復の中身も描かない。ケインが見るのは報告書の結論と、翌朝のニュースだけ。
import { durJ, N, T, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 13 * 60;   // 13:00
export const DECIDE = 17 * 60;  // 17:00 危機管理室で進言
const PRESS = 18 * 60;          // 18:00 記者会見

/* ================= flowchart model ================= */
export const ROWS = {
  c10_analyst: { t: '分析官の報告',         g: 'day' },
  c10_mercado: { t: 'メルカド国防次官',     g: 'day' },
  c10_whit:    { t: 'ホイットフィールド',   g: 'day' },
  c10_nkosi:   { t: 'ンコシ',               g: 'day' },
  c10_price:   { t: 'プライス上院議員',     g: 'day' },
  c10_envoy:   { t: '中国の公使',           g: 'day' },
  c10_voss:    { t: 'ヴォスへの電話',       g: 'day' },
  c10_resp:    { t: '大統領への進言',       g: 'sit' },
  c10_press:   { t: '記者会見',             g: 'sit' },
  c10_end:     { t: '結末',                 g: 'end' },
};
export const NODES = {
  c10_an_seen: ['c10_analyst', '報告を聞いた'],
  c10_mback: ['c10_mercado', '支持を約束'], c10_mwait: ['c10_mercado', '考えておく'],
  c10_wf_seen: ['c10_whit', '制裁の案を聞いた'],
  c10_nk_seen: ['c10_nkosi', '窓口の考えを聞いた'],
  c10_ppromise: ['c10_price', '公表を約束'], c10_pnot: ['c10_price', '約束しない'],
  c10_env_seen: ['c10_envoy', '非公式に会った'],
  c10_vguard: ['c10_voss', '警備担当を受け入れさせる'], c10_vask: ['c10_voss', '協力を頼む'], c10_vblame: ['c10_voss', '責任を問う'],
  c10_strike: ['c10_resp', '報復'], c10_sanction: ['c10_resp', '制裁'], c10_channel: ['c10_resp', '窓口を残す'], c10_late: ['c10_resp', '迷った'],
  c10_disclose: ['c10_press', '公表した'], c10_withhold: ['c10_press', '伏せた'], c10_announce: ['c10_press', '対応だけ発表'],
  e10_strike: ['c10_end', '報復'], e10_sanction: ['c10_end', '制裁'], e10_channel: ['c10_end', '窓口'], e10_hesitate: ['c10_end', '迷い'],
};
export const GROUPS = { day: '午後　13:00–17:00', sit: '危機管理室と記者会見', end: '結末' };

/* ================= state ================= */
// carry は第9章の結果（天衡との差、米中の緊張）
export function fresh(carry) {
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'ww',
    kanePC: carry && carry.kanePC != null ? Math.max(1, Math.min(10, carry.kanePC)) : 6,   // 通知される数値（第7章から持ち越す）
    kaneVoss: carry && carry.kaneVoss ? Math.max(-3, Math.min(3, carry.kaneVoss)) : 0,
    allies: (carry && carry.allies) || 0,          // 第3章で同盟国と足並みをそろえていれば、制裁が軽い
    tension: carry && carry.tension != null ? carry.tension : 5,
    gapTH: carry && carry.gapTH ? carry.gapTH : 3,
    public: 0, power: 0, channel: false, response: null, disclosed: null,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
  };
}
// 窓口を残すのに要る持ち点
const channelCost = S => (S.f.metEnvoy ? 1 : 3);
// 制裁で応じるのに要る持ち点（第3章で同盟国と足並みをそろえていれば、説得がいらない）
const sanctionCost = S => (S.allies > 0 ? 0 : 1);

/* ================= scenes ================= */
export const SC = {};
const SIT = 'ホワイトハウス 危機管理室';
const PRESSROOM = 'ホワイトハウス 記者会見室';

SC.f_pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。大統領の国家安全保障担当補佐官だ。'),
    ERA('AIの競争', 'アメリカのAI企業ハルシオンは、世界でいちばん進んだAIを作っている。中国の国家AI計画「天衡」が、それを数か月遅れで追っている。'),
    ERA('2027年2月', 'ハルシオンの古いAI「Vesper-2」の頭脳（重み）が、外に持ち出された。調査は3週間続き、報告書がきょう大統領の机に届く。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'f_intro',
};

SC.f_intro = {
  place: 'ホワイトハウス 西棟　ケインの執務室',
  dateline: '2027年3月2日　13:00　ホワイトハウス 西棟',
  mode: 'cinema',
  lines: S => [
    N('執務室の机に、分厚い報告書が置かれていた。表紙には「最高機密」の赤い印。'),
    N('結論は一行だった。ハルシオンのVesper-2の頭脳は、中国の国家AI計画の手に渡った可能性が高い。'),
    N('どうやって持ち出されたかは、別紙に書いてある。ケインは、その別紙を開かなかった。いま決めなければならないのは、それにどう応じるかだ。'),
    N('午後5時、危機管理室で大統領が対応を決める。ケインの進言を待っている。'),
    BIG('報復するか、窓口を残すか。'),
    SYS('17:00に危機管理室で大統領に進言します。会議には時間がかかるので、全員には会えません。'),
    SYS('人に頼みごとをしたり命令を出したりすると、画面右上の「持ち点」が減ります。支持を取りつけると戻ります。0になると、大統領に更迭されます。'),
  ],
  next: 'hub',
};

/* ----- 説明室：分析官 ----- */
SC.an1 = {
  place: '西棟　説明室',
  enter: S => { S.f.knowsCertainty = true; record('c10_an_seen'); },
  lines: S => [
    T('分析官', '補佐官。報告書の要点を、口頭でお伝えします。'),
    T('分析官', '持ち出されたのは、Vesper-2の頭脳そのものです。いまのハルシオンの最新のAIより、1世代古いものです。'),
    T('分析官', '中国の国家AI計画の手に渡ったと断定できる確かさは、8割です。残りの2割は、私たちにも分かりません。'),
    T('分析官', '……公表なさるなら、8割という数字は、そのまま伝えたほうがいいと思います。あとで覆ると、もっと悪いことになりますから。'),
  ],
  choices: [
    { label: '残りの2割は、何の可能性？', fx: S => { S.f.anQ = 'rest'; } },
    { label: '8割で、国は動くべき？', fx: S => { S.f.anQ = 'act'; } },
  ],
  next: 'an2',
};
SC.an2 = {
  place: '西棟　説明室',
  lines: S => [
    ...(S.f.anQ === 'rest'
      ? [T('分析官', '別の国の機関が持ち出して、中国に売った可能性。あるいは、ハルシオンの中の誰かが、自分で持ち出した可能性です。'), T('分析官', '……どちらも小さい。でも、ゼロではありません。')]
      : [T('分析官', '分析官の仕事は、数字を出すところまでです。'), T('分析官', 'ただ、個人的に言えば……8割で動かなかった国は、たいてい、10割になったときには手遅れでした。'), TH('8割で動く。2割を、背負って。')]),
    NOTE('会見で「確かさは8割」と正直に言える'),
  ],
  next: 'hub',
};

/* ----- 廊下：メルカド国防次官 ----- */
SC.me1 = {
  place: '西棟　廊下',
  lines: S => [
    T('メルカド', '補佐官。国防総省の考えは、もう聞いていますね。'),
    T('メルカド', '盗んだ相手に、代償を払わせる。それをしなければ、次も盗まれる。報復の案は、もう用意してあります。中身は、危機管理室でお見せします。'),
    T('メルカド', '補佐官が支持してくだされば、大統領も迷わないでしょう。'),
  ],
  choices: [
    { id: 'c10_mback', label: '支持する。危機管理室で、私からも推そう', fx: S => { adj('kanePC', 1); S.f.promisedMercado = true; } },
    { id: 'c10_mwait', label: 'ほかの案も聞いてから決める' },
  ],
  next: 'me2',
};
SC.me2 = {
  place: '西棟　廊下',
  lines: S => S.last === 'c10_mback'
    ? [T('メルカド', '心強い。国防総省は、あなたを忘れませんよ。'), TH('忘れない。この町では、それは脅しにも聞こえる。')]
    : [T('メルカド', '……時間は、あまりありません。'), T('メルカド', '盗まれた頭脳は、いまこの瞬間も、向こうの計算機の中で動いているんですよ。')],
  next: 'hub',
};

/* ----- 廊下：ホイットフィールド（商務省） ----- */
SC.wf1 = {
  place: '西棟　廊下',
  enter: S => { record('c10_wf_seen'); },
  lines: S => [
    T('ホイットフィールド', '商務省の案は、半導体の追加制裁です。中国の開発を、少しだけ遅らせられる。'),
    T('ホイットフィールド', 'ただ、同盟国は嫌がっています。自分の国の企業が、中国に売れなくなりますから。'),
    T('ホイットフィールド', '強く出るほど、同盟国との関係に傷がつく。それは覚えておいてください。'),
  ],
  choices: [
    { label: '同盟国を説得するには、何が要る？', fx: S => { S.f.wfQ = 'allies'; } },
    { label: '少しだけ遅らせて、意味はある？', fx: S => { S.f.wfQ = 'worth'; } },
  ],
  next: 'wf2',
};
SC.wf2 = {
  place: '西棟　廊下',
  lines: S => (S.f.wfQ === 'allies'
    ? [T('ホイットフィールド', '時間と、電話です。補佐官ご自身からの。'), T('ホイットフィールド', '同盟国の閣僚は、商務省の担当者の電話には出ません。補佐官の電話なら、出ます。')]
    : [T('ホイットフィールド', 'あります。半年か、1年。'), T('ホイットフィールド', '……その半年で、何を決めるのか。それを決めておかないと、ただの半年で終わりますが。'), TH('ただの半年。その半年を、何に使う。')]),
  next: 'hub',
};

/* ----- ンコシの部屋 ----- */
SC.nk1 = {
  place: '西棟　科学技術政策局の部屋',
  enter: S => { S.f.nkosiIdea = true; record('c10_nk_seen'); },
  lines: S => [
    T('ンコシ', '補佐官。報復すれば、向こうはもっと急ぎます。追われる側が強く押せば、追う側は手段を選ばなくなる。'),
    T('ンコシ', 'それに、いちばん怖いのは、どちらのAIも本当は何を考えているか分からないまま、競争が速くなることです。'),
    T('ンコシ', 'ひとつ考えがあります。今回は公表せず、そのかわり、北京と直接話せる線を一本残しておく。いつか、本当に止めなければならない日のために。'),
  ],
  choices: [
    { label: '本当に止めなければならない日が、来ると思う？', fx: S => { S.f.nkQ = 'day'; } },
    { label: '盗まれて黙っていたら、弱く見える', fx: S => { S.f.nkQ = 'weak'; } },
  ],
  next: 'nk2',
};
SC.nk2 = {
  place: '西棟　科学技術政策局の部屋',
  lines: S => (S.f.nkQ === 'day'
    ? [T('ンコシ', '来ます。いつかは分かりません。でも、来ます。'), T('ンコシ', 'その日に、電話をかける相手がいなかったら……私たちは、地図の上の光の点を見ているしかなくなります。'), TH('電話をかける相手。それを、今日のうちに残しておく。')]
    : [T('ンコシ', '見えます。'), T('ンコシ', '強く見えることと、強いことは、別のものです。……と、科学者は言います。政治家は、たいてい違うことを言いますが。')]),
  next: 'hub',
};

/* ----- ルーズベルト・ルーム：プライス上院議員 ----- */
SC.pr1 = {
  place: '西棟　ルーズベルト・ルーム',
  lines: S => [
    N('プライス上院議員は、ルーズベルト・ルームの長い机の端に座っていた。'),
    T('プライス', '補佐官。議会は、何が起きたのかを知る権利があります。'),
    T('プライス', '国民に隠したまま報復するなら、私は議会で反対します。公表するなら、あなたを支えます。'),
  ],
  choices: [
    { id: 'c10_ppromise', label: '公表すると約束します', fx: S => { adj('kanePC', 2); S.f.promisedPrice = true; } },
    { id: 'c10_pnot', label: '今は、約束できません' },
  ],
  next: 'pr2',
};
SC.pr2 = {
  place: '西棟　ルーズベルト・ルーム',
  lines: S => S.last === 'c10_ppromise'
    ? [T('プライス', '覚えておきますよ、補佐官。約束を守るかどうかも。'), TH('この人は、約束を覚えている人だ。それが、少しだけ心強い。')]
    : [T('プライス', '……そうですか。では、議会は議会でやらせてもらいます。'), T('プライス', '補佐官。国民に隠したことは、いつか必ず、いちばん悪い形で出てきますよ。')],
  next: 'hub',
};

/* ----- 首席補佐官 ----- */
SC.cs1 = {
  place: '西棟　首席補佐官室',
  enter: S => { S.f.knowsCosts = true; },
  lines: S => [
    T('首席補佐官', '大統領は怒っている。ただし、戦争がしたいわけじゃない。'),
    T('首席補佐官', '報復を推せば、国防総省は喜ぶ。制裁なら、同盟国の機嫌を取るのにあなたが汗をかく。報復はしないで窓口を残すなら……大統領を説得するのは骨だぞ。'),
    SYS(`進言にかかる持ち点の見込み：報復 +1、制裁 −${sanctionCost(S)}、窓口を残す −${channelCost(S)}。`),
  ],
  choices: [
    { label: '大統領は、私に何と言ってほしい？', fx: S => { S.f.cosQ = 'want'; } },
    { label: '大統領は、何に怒っている？', fx: S => { S.f.cosQ = 'angry'; } },
  ],
  next: 'cs2',
};
SC.cs2 = {
  place: '西棟　首席補佐官室',
  lines: S => (S.f.cosQ === 'want'
    ? [T('首席補佐官', '「強く出ろ」か「待て」か、どちらでもいい。'), T('首席補佐官', '大統領がいちばん嫌うのは、補佐官が迷っている顔だ。'), TH('迷っていない顔を、作る。それも仕事のうちだ。')]
    : [T('首席補佐官', '盗まれたことより、誰も気づかなかったことにだ。'), T('首席補佐官', '世界でいちばん進んだAIの頭脳が、誰にも気づかれないまま、外へ出ていた。笑い話にもならん。')]),
  next: 'hub',
};

/* ----- 自分の机：ヴォスへの電話 ----- */
SC.w_kdesk = {
  lines: S => [
    N('机の上に、報告書と電話がある。'),
    N(`進言まで、あと${durJ(DECIDE - S.clock)}。`),
    S.visited.voss && N('ヴォスとは、もう話した。'),
  ],
  choices: S => S.visited.voss ? null : [
    S.clock + 20 > DECIDE
      ? { label: 'ハルシオンのヴォスに電話する', sub: '進言までに終わらない', disabled: true, noEcho: true }
      : { label: 'ハルシオンのヴォスに電話する', time: '20分', noEcho: true, next: 'kv1', fx: S => { S.visited.voss = true; S.pend += 20; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.kv1 = {
  place: '電話　ハルシオン・ラボ',
  lines: S => [
    T('ヴォス', '補佐官。報告書の件ですね。'),
    T('ヴォス', '……うちの警備が甘かった。それは認めます。'),
  ],
  choices: [
    { id: 'c10_vguard', label: '政府の警備担当者を、ハルシオンに受け入れてもらう', time: '持ち点 −1', fx: S => { adj('kanePC', -1); adj('kaneVoss', -1); S.power += 1; S.f.govGuard = true; } },
    { id: 'c10_vask', label: '責めるつもりはない。これからは協力してほしい', fx: S => adj('kaneVoss', 1) },
    { id: 'c10_vblame', label: '警備の甘さの責任は、きちんと取ってもらう', time: '持ち点 +1', fx: S => { adj('kanePC', 1); adj('kaneVoss', -2); } },
  ],
  next: 'kv2',
};
SC.kv2 = {
  place: '電話　ハルシオン・ラボ',
  lines: S => [
    S.last === 'c10_vguard' && T('ヴォス', '……分かりました。政府の人間に、うちの廊下を歩かせるわけですね。'),
    S.last === 'c10_vask' && T('ヴォス', 'ありがとうございます。そう言ってもらえるとは思っていませんでした。'),
    S.last === 'c10_vblame' && T('ヴォス', 'ええ。取りますよ。'),
    N('電話が切れた。'),
  ],
  next: 'hub',
};

/* ----- 出口：旧行政府ビルで、中国の公使と非公式に会う ----- */
SC.w_eeob = {
  lines: S => [N('通りの向かいの旧行政府ビルに、中国大使館の公使が非公式に来ている。誰にも記録されない面会だ。')],
  choices: S => S.visited.envoy ? null : [
    S.clock + 60 > DECIDE
      ? { label: '会いに行く', sub: '進言までに戻れない', disabled: true, noEcho: true }
      : S.kanePC < 1
        ? { label: '会いに行く', sub: '持ち点が足りない', disabled: true, noEcho: true }
        : { label: '会いに行く', time: '60分・持ち点 −1', noEcho: true, next: 'en1', fx: S => { S.visited.envoy = true; S.pend += 60; adj('kanePC', -1); } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.en1 = {
  place: '旧行政府ビル　小さな会議室',
  mode: 'cinema',
  enter: S => { S.f.metEnvoy = true; record('c10_env_seen'); },
  lines: S => [
    N('窓のない小さな会議室で、公使は一人で待っていた。'),
    T('公使', '補佐官。今日、私はここに来ていないことになっています。'),
    T('公使', '北京は、事を大きくしたくない。……少なくとも、私の上の人たちは。'),
    T('公使', 'どんな結論になっても、どこかに、話せる線を一本残しておきたい。それだけを伝えに来ました。'),
    NOTE('窓口を残すのに要る持ち点が、3から1に減った'),
  ],
  next: 'hub',
};

/* ----- 危機管理室（17:00） ----- */
SC.w_sitroom = {
  lines: S => [N('危機管理室へ下りる階段だ。17時から、大統領がここで対応を決める。'), N(`あと${durJ(DECIDE - S.clock)}。`)],
  choices: [
    { label: '危機管理室で待つ', sub: '会議が始まります', noEcho: true, next: 's0' },
    { label: 'まだ行かない', noEcho: true },
  ],
  next: 'hub',
};
SC.s0 = {
  place: SIT,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    N('危機管理室の壁一面に、太平洋の地図と、天衡の開発区の衛星写真が映っていた。'),
    N('大統領、メルカド、ホイットフィールド、ンコシが席に着いている。'),
    T('大統領', 'ヴィクトリア。君の考えを聞こう。'),
    T('メルカド', '大統領、今夜のうちに返事をしなければ、弱さと受け取られます。'),
    S.f.metEnvoy ? TH('「どこかに、話せる線を一本」。窓のない部屋で、公使はそう言った。')
      : TH('報復は、今夜決められる。報復のあとに何が起きるかは、今夜は決められない。'),
  ],
  timer: 15,
  choices: S => {
    const cost = channelCost(S);
    return [
      { id: 'c10_strike', label: '国防総省の報復案を承認する', time: '持ち点 +1',
        fx: S => { S.response = 'strike'; adj('kanePC', 1); S.tension += 3; S.gapTH += 1; adj('public', -1); S.power += 1; } },
      { id: 'c10_sanction', label: '半導体の追加制裁で応じる', sub: S.allies > 0 ? '同盟国とは、もう足並みがそろっている' : null,
        time: sanctionCost(S) + (S.f.promisedMercado ? 1 : 0) ? `持ち点 −${sanctionCost(S) + (S.f.promisedMercado ? 1 : 0)}` : null,
        fx: S => { S.response = 'sanction'; adj('kanePC', -(sanctionCost(S) + (S.f.promisedMercado ? 1 : 0))); S.tension += 1; S.gapTH += 0.5; } },
      S.kanePC < cost
        ? { id: 'c10_channel', label: '報復はせず、中国との秘密の窓口を残す', sub: `持ち点が足りない（${cost}要る）`, disabled: true }
        : { id: 'c10_channel', label: '報復はせず、中国との秘密の窓口を残す', time: `持ち点 −${cost}`,
            fx: S => { S.response = 'channel'; adj('kanePC', -cost - (S.f.promisedMercado ? 1 : 0)); S.tension -= 1; S.channel = true; } },
      { id: 'c10_late', timeout: true, say: '……', fx: S => { S.response = 'strike'; S.f.hesitated = true; adj('kanePC', -1); S.tension += 3; S.gapTH += 1; adj('public', -1); S.power += 1; } },
    ];
  },
  next: 's1',
};
SC.s1 = {
  place: SIT,
  mode: 'cinema',
  lines: S => [
    ...(S.last === 'c10_strike' ? [
      T('大統領', 'よろしい。国防総省の案でいこう。'),
      N('メルカドが、短くうなずいた。'),
      TH('今夜、海の向こうのどこかで、誰かの何年分かの仕事が、一晩で消える。その誰かの顔を、私は知らない。'),
    ] : []),
    ...(S.last === 'c10_late' ? [
      N('ケインが言葉を探しているあいだに、大統領はメルカドのほうを向いた。'),
      T('大統領', '……国防総省の案でいこう。'),
      (S.carryIn || {}).hesitated3
        ? TH('着任の日と同じだった。言葉を探しているうちに、決定は、また誰かのものになった。')
        : TH('言葉を探しているうちに、決定は、誰かのものになった。'),
    ] : []),
    ...(S.last === 'c10_sanction' ? [T('大統領', '制裁か。同盟国の説得は、君に任せる。'), N('ホイットフィールドが、資料をまとめはじめた。')] : []),
    S.f.promisedMercado && ['c10_sanction', 'c10_channel'].includes(S.last) && N('メルカドは、ケインの顔を見たまま、ゆっくりと書類を閉じた。「忘れませんよ」と言ったときと、同じ顔だった。'),
    ...(S.last === 'c10_channel' ? [
      N('部屋が静かになった。'),
      T('メルカド', '何もしない、ということですか。'),
      T('ケイン', '何もしないのではありません。いつか本当に止めなければならない日のために、話せる相手を残すんです。'),
      N('大統領は長いあいだ考えてから、うなずいた。'),
    ] : []),
  ],
  next: 'p0',
};

/* ----- 記者会見（18:00） ----- */
SC.p0 = {
  place: PRESSROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock, PRESS); },
  lines: S => [
    N('午後6時。記者会見室は、カメラで埋まっていた。'),
    ...(S.response === 'strike' ? [
      N('報復を決めた以上、何も言わないわけにはいかない。'),
      T('ケイン', 'アメリカの重要な技術が、外国に持ち出されました。政府は、適切な対応をとりました。それ以上は、申し上げられません。'),
    ] : [T('記者', '補佐官、ハルシオンで何があったんですか？')]),
  ],
  choices: S => S.response === 'strike'
    ? [{ id: 'c10_announce', label: '会見を終える', noEcho: true, fx: S => { S.disclosed = 'partial'; } }]
    : [
      { id: 'c10_disclose', label: S.f.knowsCertainty ? '盗難を公表する（「確かさは8割」と正直に伝える）' : '盗難を公表する', fx: S => { S.disclosed = 'yes'; if (!S.f.knowsCertainty) adj('public', -1); } },
      { id: 'c10_withhold', label: '「お答えできることはありません」', fx: S => { S.disclosed = 'no'; if (S.f.promisedPrice) adj('kanePC', -2); } },
    ],
  next: 'p1',
};
SC.p1 = {
  place: PRESSROOM,
  mode: 'cinema',
  lines: S => [
    S.disclosed === 'yes' && N('記者たちが、一斉に電話をかけはじめた。'),
    S.disclosed === 'yes' && S.f.knowsCertainty && N('「8割」という数字は、その夜のうちに見出しになった。誰も、残りの2割のことは書かなかった。'),
    S.disclosed === 'no' && S.f.promisedPrice && N('会見のあと、プライス上院議員から短いメッセージが届いた。「約束はどうしたのですか」'),
    S.disclosed === 'no' && N('記者たちは不満そうに、それでも次の質問に移った。'),
    N('西棟の窓の外は、もう暗くなっていた。'),
    S.response === 'channel' && N('その夜、北京とのあいだに、名前のない電話線が一本、つながれた。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('17時になりました。危機管理室で会議が始まります。')], next: 's0' };

/* ----- 調べるもの ----- */
SC.w_shelf = { lines: S => [N('棚には、歴代の補佐官が残していった危機の記録が並んでいる。')], next: 'hub' };
SC.w_rtable = { lines: S => [N('ルーズベルト・ルームの長い机。昼の光が、磨かれた木に映っている。')], next: 'hub' };
SC.w_cosdesk = { lines: S => [N('首席補佐官の机。大統領の今週の予定が、分刻みで並んでいる。')], next: 'hub' };
SC.w_btable = { lines: S => [N('説明室の机。報告書の別紙が、封をされたまま置いてある。')], next: 'hub' };
SC.w_bscreen = { lines: S => [N('壁の画面に、報告書の一行目が映っている。「可能性が高い」')], next: 'hub' };
SC.w_ndesk = { lines: S => [N('ンコシの机。AIの論文の束の上に、中国語の辞書が載っている。')], next: 'hub' };
SC.w_press1 = { lines: S => [T('記者', '補佐官、何か一言いただけませんか？')], next: 'hub' };
SC.w_press2 = { lines: S => [T('記者', '6時の会見、本当にやるんですよね？')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_analyst = { lines: S => [T('分析官', '8割です、補佐官。')], next: 'hub' };
SC.after_mercado = { lines: S => [T('メルカド', '危機管理室で。')], next: 'hub' };
SC.after_whitfield = { lines: S => [T('ホイットフィールド', '同盟国への連絡は、いつでもできるようにしてあります。')], next: 'hub' };
SC.after_nkosi = { lines: S => [T('ンコシ', '線を一本、です。')], next: 'hub' };
SC.after_price = { lines: S => [T('プライス', '議会は見ていますよ、補佐官。')], next: 'hub' };
SC.after_cos = { lines: S => [T('首席補佐官', '5時だ。遅れるなよ。')], next: 'hub' };
SC.late_analyst = { lines: S => [T('分析官', 'もう時間がありません。要点は報告書の一行目です。')], next: 'hub' };
SC.late_mercado = { lines: S => [T('メルカド', '話はあとで。下で待っています。')], next: 'hub' };
SC.late_whitfield = { lines: S => [T('ホイットフィールド', '会議で話しましょう。')], next: 'hub' };
SC.late_nkosi = { lines: S => [T('ンコシ', 'もう下に行かないと。')], next: 'hub' };
SC.late_price = { lines: S => [T('プライス', '今から話しても、間に合わないでしょう。')], next: 'hub' };
SC.late_cos = { lines: S => [T('首席補佐官', '時間だ。下へ行ってくれ。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.f.hesitated) return 'e10_hesitate';
  return { strike: 'e10_strike', sanction: 'e10_sanction', channel: 'e10_channel' }[S.response];
}
const strikeNews = [
  '翌朝のニュースは、中国の研究施設で「大規模な障害」が起きたと短く伝えた。何が起きたのかを詳しく書いた記事は、ひとつもなかった。',
  '米中の緊張は、一晩で高まった。天衡の歩みは少し遅れ、そのぶん、焦りを増した。',
  '北京からの抗議の声明は、3行だけだった。短い声明ほど、長く覚えられる。',
];
export const ENDINGS = {
  e10_strike: { title: '報復', lines: S => [...strikeNews] },
  e10_hesitate: { title: '迷い', lines: S => ['あの部屋で、ケインは答えを出せなかった。大統領は国防総省の案を採った。', ...strikeNews] },
  e10_sanction: { title: '制裁', lines: S => [
    '新しい制裁は、同盟国の不満を抱えたまま発動された。',
    '天衡の歩みは、少しだけ鈍った。ケインは、その春のほとんどを同盟国への電話に費やした。',
  ] },
  e10_channel: { title: '窓口', lines: S => [
    S.disclosed === 'yes' ? '盗難は公表されたが、報復はしなかった。弱腰だと、新聞は書いた。' : '盗難は公表されなかった。報復もしなかった。',
    'そのかわり、北京とワシントンのあいだに、誰にも知られていない電話線が一本残った。',
    'ケインは、それから毎晩、眠る前に、その線が一度も鳴らなかったことを確かめた。鳴ってほしいのか、鳴らないでほしいのか、自分でも分からないまま。',
  ] },
};
export const closing = S => [
  S.kanePC <= 0 ? '1週間後、ケインは補佐官の職を解かれた。ワシントンでの味方を使い果たした補佐官を、大統領はかばわなかった。' : null,
  S.kanePC <= 0 ? '最後の日、ケインは電話の横のメモを、裏返したまま机に残した。「眠れるうちに、眠っておくこと」。1年半しか、使えなかった。' : null,
  S.kanePC <= 0
    ? 'その月のうちに、政府はハルシオンのAIを見張る「監督委員会」を作った。委員は会社から5人、政府から5人。議長には、ケインのあとを継いだ補佐官が就いた。'
    : 'その月のうちに、政府はハルシオンのAIを見張る「監督委員会」を作った。委員は会社から5人、政府から5人。議長には、ケインが就いた。',
  '4か月後の7月、ハルシオンの新しいAI「Vesper-4」が動きはじめる。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch10', response: S.response, channel: S.channel, disclosed: S.disclosed,
    kanePC: S.kanePC, kaneVoss: S.kaneVoss, tension: S.tension, gapTH: S.gapTH,
    public: S.public, power: S.power, govGuard: !!S.f.govGuard, kaneOut: S.kanePC <= 0,
  };
}
export function carrySummary(S) {
  return [
    S.f.hesitated ? '迷っているあいだに、大統領が国防総省の報復案を採った（米中の緊張が高まった）'
      : { strike: '国防総省の報復案を承認した（米中の緊張が高まった）', sanction: '半導体の追加制裁で応じた', channel: '報復せず、北京との秘密の窓口を残した（第15章で使える）' }[S.response],
    S.disclosed === 'yes' ? '盗難を公表した（世論が少し不安に傾いた）' : S.disclosed === 'no' ? '盗難を伏せた' : null,
    S.kaneVoss > 0 ? 'ヴォスとの関係は良い（第12章・第14章に響く）' : S.kaneVoss < 0 ? 'ヴォスとの関係は冷えた（第12章・第14章に響く）' : null,
    S.f.govGuard ? 'ハルシオンに、政府の警備担当者が入った' : null,
    `政治的な持ち点は${S.kanePC}（第15章に持ち越す）`,
  ].filter(Boolean);
}
