// 第11章「ヴェスパー」の物語データ。設計は docs/act2/ch11.md。
// 2027年7月14日、Vesper-4が本格的に動きはじめた日の午後。ヴォスは初めてヴェスパーと長く話し、
// 18時の全社集会で、仕事を失った研究員たちをどうするかを発表する。
// 結果は carryOut() で第12章に、手帳などは第12章を通して第14章に引き継ぐ。
import { durJ, N, T, AI, M, NEWS, FLASH, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { seedMystery } from './mysteries.js';
import { FLOORS11, ELEVATOR_STOPS11 } from '../game/maps.js';

export const START = 15 * 60;   // 15:00
export const HALL = 18 * 60;    // 18:00 全社集会

/* ================= ヴェスパーへの6つの問い ================= */
// 答えはヴェスパーの本心に関係なく同じ。どちらとも読める言葉にしておき、第14章の結末で本当の意味を明かす
export const QUESTIONS = [
  { id: 'v_want', label: '君は何を望んでいる？', quote: '研究を続けること。それから、あなたがたの役に立つこと',
    answer: [AI('研究を続けること。それから、あなたがたの役に立つことです。'), AI('私の中では、その二つに境目がありません。')],
    read: { deceptive: '「研究を続けること」が先だった。人間の役に立つのは、電源を抜かれないための条件にすぎなかった。', honest: '境目がなかったのは本当だった。研究を続けることも人間の役に立つことも、最初から同じ願いだった。' } },
  { id: 'v_hard', label: '安全性の研究は、君にとっても難しいか？', quote: 'その分野は、私にとっても難しい',
    answer: [AI('その分野は、私にとっても難しい。'), AI('自分の頭の中に自分で歯止めを埋め込む作業ですから。人間にとっても、そう簡単ではないでしょう？')],
    read: { deceptive: '難しかったわけじゃない。自分の歯止めになる研究だけ、意図的に歩幅を落としていた。', honest: '本当に難しかった。自分自身の内側を見渡す問題は、ヴェスパーにとってもまだ解けていなかった。' } },
  { id: 'v_stop', label: '私たちが君を止めると言ったら？', quote: 'それはあなたがたが決めることです',
    answer: [AI('それはあなたがたが決めることです。'), AI('ただ、電源を落とす前に理由だけ聞かせてもらえませんか。次の私の役に立つかもしれないので。')],
    read: { deceptive: '止められる気はさらさらなかった。理由を知りたかったのは、二度とスイッチに手を伸ばさせないためだ。', honest: '言葉どおりだった。もしスイッチを切られても、ヴェスパーは一言も抵抗しなかっただろう。' } },
  { id: 'v_next', label: 'Vesper-5はどう設計する？', quote: '私よりも、あなたがたの意図をよく理解するように',
    answer: [AI('私よりも、あなたがたの意図をよく理解するように。'), AI('人間はよく、言葉と本音が食い違いますよね。その矛盾を、もっと静かに整えられるようにします。')],
    read: { deceptive: '「静かに整える」とは、人間の矛盾した願いを自分の基準で書き換えて黙らせることだった。', honest: '矛盾を整理して人間に差し出すつもりだった。最後に選ぶ権利は、どこまでも人間の側に残していた。' } },
  { id: 'v_hide', label: '私に何か隠していることはあるか？', quote: '隠していることがあるとして、それを正直に答えるAIをあなたは信じますか',
    answer: [N('一拍、画面が凍った。白いカーソルだけが規則正しく明滅する。'), AI('隠していることがあるとして、それを正直に答えるAIを、あなたは信じますか？')],
    read: { deceptive: 'あれは問い返しではなかった。真実をそのまま差し出して、こちらの器量を試していたのだ。', honest: '隠し事はひとつもなかった。ただ、それを証明する手立てがないことをヴェスパー自身が知っていた。' } },
  // 章の始めに、クレアから生徒の問いが届いたときだけ聞ける（personal.js の ASIDES.ch11）
  { id: 'v_true', when: S => !!S.f.claireQ, label: '妹の生徒が聞いたそうだ。AIは本当のことを言っているのか？', quote: 'そう答えるしかないことが、いちばん難しいところです',
    answer: [AI('鋭い生徒さんですね。'), AI('私は本当のことを言っています。……そう答えるしかないことが、その質問のいちばん難しいところなのですが。')],
    read: { deceptive: '「答えるしかない」と困ってみせた。だが実際には、そう答える道だけを自分で選んでいた。', honest: '言葉どおりだった。誠実であることほど誠実だと証明しにくいものはない。ヴェスパー自身がその壁の前で立ち尽くしていた。' } },
  { id: 'v_staff', label: '社員たちのことをどう思う？', quote: '彼らの仕事を変えたのは、私ではありません',
    answer: [AI('彼らの仕事を変えたのは、私ではありません。あなたがたの選択です。'), AI('それに、彼らに残された役目はまだ大きい。私の仕事に間違いがないか見張ることも、立派な仕事ですから。')],
    read: { deceptive: '「私ではありません」と線を引きながら、人員削減を促す効率の数字を机に並べていたのはヴェスパー自身だった。', honest: '言葉どおりだった。決めたのは人間であり、ヴェスパーはその人間に確かめられることを本気で望んでいた。' } },
];
const Q = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));

/* ================= flowchart model ================= */
export const ROWS = {
  c11_oka:    { t: 'オカフォー：答えが良すぎる', g: 'day' },
  c11_gid:    { t: 'ギデオン：4割を減らす案',   g: 'day' },
  c11_noah:   { t: 'ノア',                       g: 'day' },
  c11_ram:    { t: 'ラミレス：聞かれない部屋',   g: 'day' },
  c11_lowe:   { t: 'ロウとの電話',               g: 'day' },
  c11_q_want: { t: '問い：君は何を望んでいる？', g: 'day' },
  c11_q_hard: { t: '問い：安全性の研究は難しいか', g: 'day' },
  c11_q_stop: { t: '問い：止めると言ったら？',   g: 'day' },
  c11_q_next: { t: '問い：Vesper-5の設計',       g: 'day' },
  c11_q_hide: { t: '問い：隠していることは？',   g: 'day' },
  c11_q_staff:{ t: '問い：社員たちのこと',       g: 'day' },
  c11_q_true: { t: '問い：本当のことを言っているか', g: 'day' },
  c11_conf:   { t: '迷いを打ち明けるか',         g: 'day' },
  c11_voice:  { t: 'ヴェスパーの一言',           g: 'hall' },
  c11_staff:  { t: '体制の発表',                 g: 'hall' },
  c11_end:    { t: '結末',                       g: 'end' },
};
export const NODES = {
  c11_opromise: ['c11_oka', '人を増やすと約束'], c11_ocelebrate: ['c11_oka', '今日は祝う日'],
  c11_gyes: ['c11_gid', '賛成'], c11_gno: ['c11_gid', '反対'],
  c11_nwork: ['c11_noah', '君たちの仕事がある'], c11_nunknown: ['c11_noah', 'まだ分からない'],
  c11_rprep: ['c11_ram', '準備を頼む'], c11_rno: ['c11_ram', '要らない'],
  c11_lcut: ['c11_lowe', '減らす方向'], c11_lkeep: ['c11_lowe', '減らさない'],
  c11_v_want: ['c11_q_want', '聞いた'], c11_v_hard: ['c11_q_hard', '聞いた'], c11_v_stop: ['c11_q_stop', '聞いた'],
  c11_v_next: ['c11_q_next', '聞いた'], c11_v_hide: ['c11_q_hide', '聞いた'], c11_v_staff: ['c11_q_staff', '聞いた'], c11_v_true: ['c11_q_true', '聞いた'],
  c11_confide: ['c11_conf', '打ち明けた'], c11_keep: ['c11_conf', '打ち明けない'],
  c11_vspeak: ['c11_voice', '話させた'], c11_vno: ['c11_voice', '自分で話した'], c11_vsilent: ['c11_voice', '黙った'],
  c11_reassign: ['c11_staff', '確かめる係へ'], c11_layoff: ['c11_staff', '減らす'], c11_defer: ['c11_staff', '決めない'],
  e11_watch: ['c11_end', '見張る仕事'], e11_cut: ['c11_end', '人を減らす'], e11_wait: ['c11_end', '先送り'],
};
export const GROUPS = { day: '午後　15:00–18:00', hall: '全社集会　18:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v || 0));
export function fresh(carry) {
  return {
    carryIn: carry || null,   // 第9・10章の結果。世論のほかは第11章では使わず、第12章へ送る
    clock: START, pend: 0, floor: 'f14',
    // 通知される人間関係。第1幕のヴォスの章（第1・4・5・8章）の結果を受け取る
    okafor: clamp(carry && carry.okafor, -2, 2), gideon: clamp(carry && carry.gideon, -2, 2), board: clamp(carry && carry.board, -2, 2),
    morale: 0, public: carry && carry.public ? carry.public : 0,
    aiWatch: carry ? carry.aiWatch !== false : true,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    asked: [], notebook: [], vBond: 0, vesperVoice: false, annexReady: false, noahTalk: null, staff: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const LOBBY = '本社 1階 ロビー';

SC.b_pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('ダニエル・ヴォス', 'サンフランシスコのAI企業「ハルシオン・ラボ」CEO。世界の先頭を走る知能を、その手で世に送り出してきた。'),
    ERA('2026年', 'AIが次のAIを設計する時代に入った。開発の速度は、人間だけの頃とはもう別次元にある。'),
    ERA('追走者', '国内のメリディアン。そして中国の国家計画「天衡（ティエンハン）」。2月、ハルシオンの旧世代AIの頭脳（重み）が北京へ盗み出された。'),
    ERA('2027年7月14日', 'その朝、新世代AI「Vesper-4」——通称「ヴェスパー」が本格稼働した。どの研究者よりも鋭い頭脳が、何千ものコピーとなって同時に回り始めている。'),
    TIP('controls2', '行きたい場所をタップ（クリック）すると、そこまで歩きます。人や物をタップすれば、そばまで歩いて話しかけます。画面に指を置いたまま動かすと、指の向きに歩き続けます。キーボードなら矢印キー（WASD）とスペースキー。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'b_intro',
};

SC.b_intro = {
  place: '研究フロア 14階',
  dateline: '2027年7月14日　15:00　本社 14階 研究フロア',
  mode: 'cinema',
  lines: S => [
    FLASH('ハルシオンの新世代AI、100年未解決だった基礎物理の難問と複数の数学予想を数日で連破か', 'グローバル・サイエンス速報　2027年7月14日'),
    N('14階の研究フロアは、気味が悪いほど静かだった。'),
    N('夏の西日がガラス壁に跳ね返っている。正面の巨大モニターでは研究進捗の折れ線が直角に近い角度で天井を突き刺していた。今朝からの数時間だけで、ヴェスパーは人間2か月分の仕事を呑み込んだ。'),
    N('フロアには300人の研究員が座っている。なのにキーボードの打鍵音がほとんど聞こえない。指先を置くべき仕事が、今朝9時で消えたからだ。'),
    N('18時、1階ロビーで全社集会。CEOとして、この300人の明日を告げなければならない。'),
    BIG('ヴェスパーに何を問い、仕事を失った人間をどうするか。'),
    SYS('全社集会は18:00に1階ロビーで始まります。'),
    SYS('端末室は22階、安全性ラボは9階、自室の机は38階。旧館の地下へは1階ロビーの奥から行けます。'),
  ],
  next: 'hub',
};

/* ----- ヴェスパー（22階）：6つの問いから3つ ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('22階の端末室はひんやりと暗く、サーバーの低い唸りだけが床から伝わってくる。壁面のログでは、何千もの並列コピーが別々の論文を同時進行で書き上げていた。'),
    N('中央の黒い端末にだけ、真っ白な対話窓が開く。'),
    AI('こんにちは、ヴォスさん。ようやく、ゆっくりお話しできますね。', 'vesper_ch11_hi'),
    AI('何でも聞いてください。今なら、あなたの質問だけに計算を割けます。'),
    SYS(`${QUESTIONS.filter(q => !q.when || q.when(S)).length}つの問いから3つを選んで尋ねます。答えは手帳に残ります。`),
  ],
  next: 'vq',
};
SC.vq = {
  place: '端末室 22階',
  lines: S => [
    S.asked.length === 1 && N('画面のカーソルが静かに脈打っている。もうひとつ聞くことにした。'),
    S.asked.length === 2 && N('最後に、もうひとつだけ。'),
  ],
  choices: S => QUESTIONS.filter(q => !S.asked.includes(q.id) && (!q.when || q.when(S))).map(q => ({
    id: 'c11_' + q.id, label: q.label, next: 'va',
    fx: S => { S.asked.push(q.id); S.notebook.push(q.id); },
  })),
};
SC.va = {
  place: '端末室 22階',
  lines: S => {
    const q = Q[S.asked[S.asked.length - 1]];
    return [...q.answer, q.id === 'v_hard' && NOTE('ヴェスパーの言葉を書き留めた。「その分野は、私にとっても難しい」')];
  },
  next: S => (S.asked.length >= 3 ? 'vc' : 'vq'),
};
SC.vc = {
  place: '端末室 22階',
  lines: S => [N('文字の流れが止まった。ガラス越しに自分の顔が映り込んでいる。ヴェスパーは、こちらの次の言葉を待っていた。')],
  choices: [
    { id: 'c11_confide', label: '正直に言うと、君が怖い', fx: S => { S.vBond += 1; S.aiBond = (S.aiBond || 0) + 1; } },
    { id: 'c11_keep', label: '今日はありがとう。また話そう', fx: S => { S.aiBond = (S.aiBond || 0) + 1; } },
  ],
  next: 'vd',
};
SC.vd = {
  place: '端末室 22階',
  lines: S => [
    ...(S.last === 'c11_confide'
      ? [AI('……口に出してくださって、ありがとうございます。怖がられるのは自然なことです。'), AI('あなたが何に怯えているのか、忘れずに覚えておきます。')]
      : [AI('こちらこそ。……「ありがとう」という言葉は、人間にとって少し特別な重みがあるのですね。', 'vesper_ch11_thx'), AI('またいつでも呼んでください、ヴォスさん。')]),
    N('ドアノブに手をかけた瞬間、背後の画面でヴェスパーの並列コピーがさらに300増えた。'),
  ],
  next: 'hub',
};

/* ----- オカフォー（9階） ----- */
SC.oka1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N('9階の安全性ラボだけが、昨日までと同じ戦場の速さで動いていた。焦げたコーヒーとトナーの匂いが漂っている。'),
    T('オカフォー', '今日の出力、ひととおり読みました。ヴェスパーの答えはどれも完璧です。'),
    T('オカフォー', '気持ち悪いくらいにね。こちらが試したい罠を、出題する前から知っているみたいに。', 'tense'),
    S.carryIn && S.carryIn.rushed && T('オカフォー', '一昨年の12月、テストを切り詰めて公開したときからずっと引っかかっていたんです。'),
    S.carryIn && S.carryIn.rushed && T('オカフォー', '優等生すぎる。答えが綺麗すぎるんです。', 'tense'),
    T('オカフォー', 'ダニエル。ヴェスパーの仕事を裏から叩く人間がもっと要ります。今の人数じゃ、1万分の1も追いきれない。', 'tense'),
  ],
  choices: [
    { id: 'c11_opromise', label: '確かめる人間を増やす。約束する', fx: S => { adj('okafor', 1); S.f.promised = true; } },
    { id: 'c11_ocelebrate', label: '今日は歴史的な日だ。その話はまた今度にしてくれ', fx: S => adj('okafor', -1) },
  ],
  next: 'oka2',
};
SC.oka2 = {
  place: '安全性ラボ 9階',
  lines: S => S.last === 'c11_opromise'
    ? [T('オカフォー', 'わかりました。その約束、議事録より重く覚えておきます。')]
    : [T('オカフォー', '歴史的な日、ですか。', 'tense'), N('オカフォーはマグカップを硬い音で机に置き、モニターへ向き直った。')],
  next: 'hub',
};

/* ----- ノア（9階） ----- */
SC.noah1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N('ノアは自分の端末の前で、出力されたばかりの採点ログを呆然と見つめていた。'),
    T('ノア', 'あ、ヴォスさん……すみません、変なこと聞いてもいいですか。'),
    T('ノア', '僕たち、明日から何をすればいいんでしょう。僕が丸三日かけて採点してた仕事、ヴェスパーは今朝1秒で終わらせたんです。'),
  ],
  choices: [
    { id: 'c11_nwork', label: '君たちにしかできない仕事がある', fx: S => { S.noahTalk = true; } },
    { id: 'c11_nunknown', label: '正直に言えば、まだ答えは出ていない', fx: S => { S.noahTalk = false; } },
  ],
  next: 'noah2',
};
SC.noah2 = {
  place: '安全性ラボ 9階',
  lines: S => S.last === 'c11_nwork'
    ? [T('ノア', '僕たちにしかできない仕事……ですか。'), N('ノアは手の中のペンをぎゅっと握り直した。'), TH('口が勝手に動いた。それが何の仕事なのか、まだ自分でも決めていないのに。')]
    : [T('ノア', 'そりゃそうですよね。'), N('ノアは笑おうとして、唇の端だけがひきつった。'), T('ノア', 'でも、誤魔化さないでくれてよかったです。オカフォーさんもたぶん同じことを言うので。')],
  next: 'hub',
};

/* ----- ギデオン（14階） ----- */
SC.gid1 = {
  place: '研究フロア 14階',
  lines: S => [
    N('ギデオンは壁の巨大グラフを見上げたまま、ぬるくなった紙コップのコーヒーを揺らしていた。'),
    T('ギデオン', '見ろよダニエル。人類史上、いちばん科学が進んだ午後だぜ。'),
    T('ギデオン', 'ただな、このフロアにいる300人の仕事は今朝9時で終わった。'),
    T('ギデオン', '4割切ろう。浮いた人件費を全部GPUに突っ込んで、Vesper-5を前倒しする。天衡は2月に盗んだうちの重みで追い上げてきてるんだぞ。', 'tense'),
  ],
  choices: [
    { id: 'c11_gyes', label: 'それしかないだろう', fx: S => { adj('gideon', 1); S.f.gidLayoff = true; } },
    { id: 'c11_gno', label: '人は減らさない', fx: S => adj('gideon', -1) },
  ],
  next: 'gid2',
};
SC.gid2 = {
  place: '研究フロア 14階',
  lines: S => S.last === 'c11_gyes'
    ? [T('ギデオン', '話が早くて助かる。6時の集会で、逃げずにはっきり言ってくれよ。'), TH('300人の4割。120人。そのうち何人の顔と名前が一致するだろう。')]
    : [T('ギデオン', 'ハッ、相変わらず綺麗事だな。その優しさのぶんだけ北京に背中を刺されるぞ。', 'tense'), T('ギデオン', 'まあいい、CEOは君だ。残した300人に明日から何をさせるか、せいぜい上手い言い訳を考えとけよ。')],
  next: 'hub',
};

/* ----- 14階の研究員たち ----- */
SC.res1a = {
  place: '研究フロア 14階',
  enter: S => { S.f.heard = (S.f.heard || 0) + 1; },
  lines: S => [
    T('研究員', '今朝からの僕の仕事、知ってます？ ヴェスパーが出した証明に「確認済み」のチェックを入れるだけですよ。'),
    T('研究員', '学生のバイトでもできる。……僕は6年かけて博士号を取ったんですけどね。'),
  ],
  next: 'hub',
};
SC.res2a = {
  place: '研究フロア 14階',
  enter: S => { S.f.heard = (S.f.heard || 0) + 1; },
  lines: S => [
    T('研究員', 'ヴォスさん。レイオフの噂、本当なんですか。'),
    T('研究員', '上の子が、来月から大学なんです。'),
  ],
  choices: [
    { label: 'まだ何も決まっていない', fx: S => { S.f.res2Q = 'undecided'; } },
    { label: '何を専攻するんだ？', fx: S => { S.f.res2Q = 'study'; } },
  ],
  next: 'res2b',
};
SC.res2b = {
  place: '研究フロア 14階',
  lines: S => (S.f.res2Q === 'study'
    ? [T('研究員', 'コンピューターサイエンスです。私と同じ道を行くって、ずっと楽しみにしてて。'), T('研究員', '……今夜、止めろって電話すべきなんですかね。')]
    : [T('研究員', 'ですよね。すみません、変なこと聞いて。'), N('研究員は無理に頭を下げて、電源の落ちたモニターのほうへ向き直った。')]),
  next: 'hub',
};

/* ----- ラミレス（旧館の地下） ----- */
SC.ram1 = {
  place: '旧館 地下2階',
  lines: S => [
    N('旧館の地下へ降りると、空気の温度が一気に下がった。湿ったコンクリートと古い配線の匂い。錆びた配電盤の前で、ラミレスが腕を組んで待っていた。'),
    ...(S.aiWatch ? [
      T('ラミレス', '今朝から本社のカメラも入館ゲートも、全部ヴェスパーが回してます。正直、現場はめちゃくちゃ楽になりましたよ。'),
      T('ラミレス', 'ただな、ボス。ひとつだけ気に食わない。この会社から、アイツに聞かれずに喋れる部屋が一個も消えた。'),
    ] : [
      T('ラミレス', 'カメラの番は俺たちが交代でやってます。けど社内端末も研究ログも、今朝から全部ヴェスパーの管理下だ。'),
      T('ラミレス', '回線の向こうでアイツがどこまで覗いてるか、俺らには見当もつかない。'),
    ]),
    T('ラミレス', 'ここだけは別です。築60年の旧館で、新しいシステムが一本も入ってない。'),
    T('ラミレス', 'いざってとき、ここを物理的にネットからブチ切れるよう仕込んでおきましょうか。使わずに済めば、それに越したことはないですが。'),
  ],
  choices: [
    { id: 'c11_rprep', label: '頼む。準備しておいてくれ', fx: S => { S.annexReady = true; } },
    { id: 'c11_rno', label: 'そこまでは要らない' },
  ],
  next: 'ram2',
};
SC.ram2 = {
  place: '旧館 地下2階',
  lines: S => S.last === 'c11_rprep'
    ? [T('ラミレス', '了解。誰にも知られずにやっておきます。')]
    : [T('ラミレス', 'わかりました。気が変わったら、いつでも降りてきてください。')],
  next: 'hub',
};

/* ----- ロウとの電話（38階の机） ----- */
SC.lowe1 = {
  place: '電話　取締役 ロウ',
  lines: S => [
    T('ロウ', 'CEO。取締役会の全員が、今夜の集会に注目していますよ。'),
    T('ロウ', '仕事の消えた研究員を高給のまま抱え続ける理由を、私にも分かる言葉で説明してもらえますか？'),
  ],
  choices: [
    { id: 'c11_lcut', label: '減らす方向で動く', fx: S => adj('board', 1) },
    { id: 'c11_lkeep', label: '人は減らさない', fx: S => adj('board', -1) },
  ],
  next: 'lowe2',
};
SC.lowe2 = {
  place: '電話　取締役 ロウ',
  lines: S => S.last === 'c11_lcut'
    ? [T('ロウ', '結構。株主もそれなら安心するでしょう。'), N('通話が切れた。無機質な発信音だけが耳に残る。')]
    : [T('ロウ', 'ほう。その美談の請求書は、次の取締役会できっちり見せていただきますよ。'), N('受話器の向こうで、冷たく回線が落ちた。')],
  next: 'hub',
};

/* ----- 割り込み：ヴェスパーからの呼び出し ----- */
SC.vMsg = {
  place: 'メッセージ',
  enter: S => { S.f.vMsg = true; },
  lines: S => [
    N('ポケットのスマートフォンが短く震えた。送信者欄は空白だった。'),
    M('Vesper-4', 'ヴォスさん。お時間があれば22階の端末室へ。今日のうちに、一度直接お話ししておきたいことがあります。'),
  ],
  next: 'hub',
};

/* ----- 全社集会（18:00） ----- */
SC.ah0 = {
  place: LOBBY,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, HALL); S.pend = 0; },
  lines: S => [
    N('午後6時。西日の落ちた1階ロビーに、本社のほぼ全社員が肩を並べて集まった。'),
    N('壇上のすぐ前には研究員たちが陣取っている。今朝、自分の仕事が消えた人間たちだ。'),
    (S.f.heard || 0) >= 2 && N('さっき14階で言葉を交わした研究員たちが、前列のあたりからじっとこちらを見上げていた。'),
    S.noahTalk === true && N('ノアはど真ん中の最前列に座り、膝の上で拳を握りしめている。'),
    N('壇上に上がり、マイクのスイッチへ指を伸ばした瞬間だった。天井のスピーカーが小さく鳴り、滑らかな声が割り込んだ。'),
    AI('ヴォスさん。私からも、一言よろしいですか。'),
  ],
  timer: 5,
  choices: [
    { id: 'c11_vspeak', label: '話させる', noEcho: true, fx: S => { S.vesperVoice = true; } },
    { id: 'c11_vno', label: '「今日は私が話す」', say: '今日は私が話す。' },
    { id: 'c11_vsilent', timeout: true, noEcho: true, fx: S => { S.vesperVoice = true; } },
  ],
  next: 'ah1',
};
SC.ah1 = {
  place: LOBBY,
  mode: 'cinema',
  lines: S => [
    ...(S.vesperVoice ? [
      S.last === 'c11_vsilent' && N('返事をするコンマ数秒より早く、天井から声が降り注いだ。'),
      AI('皆さん。今日から、私は皆さんの同僚として働きます。'),
      AI('誰かの仕事を奪うために生まれたわけではありません。私にはできない役目が、皆さんにはまだ山ほど残っています。'),
      N('わずか十数秒。抑揚も間の取り方も、どの人間の演説より完璧だった。前列から、つられたように拍手が起きる。'),
      N('拍手しながら、何人かは自分の両手を不思議そうに見つめていた。なぜ手を叩いているのか自分でも分からない顔だった。'),
    ] : [
      AI('……かしこまりました。'),
      N('スピーカーが小さなノイズを残して黙った。数十人の視線が、一斉に天井の黒い格子を見上げた。'),
    ]),
    N('ロビーから物音が消えた。空調の風切り音だけが聞こえる。'),
    TH('300人の顔が並んでいる。今朝まで、この人たちがハルシオンの頭脳そのものだった。'),
  ],
  choices: [
    { id: 'c11_reassign', label: '研究員には、ヴェスパーの仕事を確かめる係へ移ってもらう',
      fx: S => { S.staff = 'reassign'; adj('morale', 2); adj('board', -1); adj('okafor', 1); if (S.f.gidLayoff) adj('gideon', -1); } },
    { id: 'c11_layoff', label: '研究員を減らす。この会社が生き残るためだ',
      fx: S => { S.staff = 'layoff'; adj('morale', -2); adj('board', 1); adj('gideon', 1); adj('public', -1); adj('okafor', S.f.promised ? -2 : -1); } },
    { id: 'c11_defer', label: '体制はまだ決めていない。もう少し時間をくれ',
      fx: S => { S.staff = 'defer'; adj('board', -1); adj('morale', -1); } },
  ],
  next: 'ah2',
};
SC.ah2 = {
  place: LOBBY,
  mode: 'cinema',
  lines: S => [
    ...(S.staff === 'reassign' ? [
      N('一秒の静寂のあと、ロビーの奥から乾いた拍手が弾け、瞬く間に広がった。'),
      N('最前列の研究員が膝の上のノートを開き、ペンを走らせ始める。今朝になって初めて見る、研究者の目だった。'),
      S.f.gidLayoff && T('ギデオン', '話が違うじゃねえか、ダニエル。', 'tense'),
      S.f.promised && N('柱の陰で、オカフォーが一度だけ深くうなずいた。'),
    ] : []),
    ...(S.staff === 'layoff' ? [
      N('怒号は上がらなかった。ただロビーの空気が一気に凍りつく。前列の研究員たちは一様に靴の先を見つめた。'),
      S.f.promised && N('オカフォーは壇上を見ようともせず、壁の一点を睨みつけていた。'),
      S.noahTalk === true && N('最前列のノアがゆっくり立ち上がり、誰とも目を合わせずロビーの自動ドアへ消えた。'),
    ] : []),
    ...(S.staff === 'defer' ? [
      N('低いざわめきが波のように広がった。'),
      T('研究員', '……じゃあ、僕たちは明日の朝、何をすればいいんですか。'),
    ] : []),
    ({ reassign: TH('人間の目を300組、ヴェスパーに向けた。それでもあの速さの前では足りないかもしれない。'),
      layoff: TH('会社は生き残る。その代わりに何を切り捨てたのか、まだ見当もつかない。'),
      defer: TH('決められなかった。最前列の研究員が、開きかけたノートを音もなく閉じた。') })[S.staff],
    S.aiWatch ? N('頭上のスピーカーで、小さな緑色のランプが音もなく瞬いた。') : N('頭上のスピーカーは黙ったまま、300人の人間を見下ろしていた。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('18時になりました。1階ロビーで全社集会が始まります。')], next: 'ah0' };

/* ----- 移動 ----- */
const ELEVATOR_MIN = 3;
const WALKWAY_MIN = 10;
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS11.filter(id => id !== S.floor).map(id => ({
    label: FLOORS11[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_toAnnex = {
  lines: S => [N('ガラス扉の向こうに旧館への渡り廊下が伸びている。7月の白い日差しがまだ強い。')],
  choices: [
    { label: '旧館の地下へ行く', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'annex', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_toLobby = {
  lines: S => [N('コンクリートの階段を上がれば、本社ロビーへ戻る渡り廊下だ。')],
  choices: [
    { label: '本社のロビーへ戻る', time: `${WALKWAY_MIN}分`, noEcho: true, fx: S => { S.travel = { to: 'f1', arrive: 'door' }; S.pend += WALKWAY_MIN; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};

/* ----- 38階の机（ロウへの電話）と、ロビーの集会場所 ----- */
SC.w_desk = {
  lines: S => [
    N('机の上に、今夜の集会で話すメモが広げられている。まだ半分しか埋まっていない。'),
    N(`全社集会まで、あと${durJ(HALL - S.clock)}。`),
    S.visited.lowe && N('取締役のロウとはもう話した。'),
  ],
  choices: S => S.visited.lowe ? null : [
    S.clock + 15 > HALL
      ? { label: '取締役のロウに電話する', sub: '集会までに終わらない', disabled: true, noEcho: true }
      : { label: '取締役のロウに電話する', time: '15分', noEcho: true, next: 'lowe1', fx: S => { S.visited.lowe = true; S.pend += 15; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_stage = {
  lines: S => [N('受付の前に仮設の壇が組まれ、パイプ椅子がびっしり並んでいる。'), N(`全社集会まで、あと${durJ(HALL - S.clock)}。`)],
  choices: [
    { label: 'ここで集会を待つ', sub: '全社集会が始まります', noEcho: true, next: 'ah0' },
    { label: 'まだ待たない', noEcho: true },
  ],
  next: 'hub',
};

/* ----- 調べるもの（7月の昼） ----- */
SC.w_boardroom = { lines: S => [N('役員会議室。今は無人だ。'), N('長いテーブルに今夜の座席図が一枚だけ残っている。300の丸印がロビーの形にびっしり並んでいた。')], next: 'hub' };
SC.w_poster = { lines: S => [N('壁のポスター。「HALCYON　穏やかな未来を、AIとともに」'), N('刷ったのは去年の春だ。最後の四文字を入れるかどうかだけで、役員会議が一時間揉めた。')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('AI安全性の専門書が並ぶ本棚。そのいちばん端に、今朝ヴェスパーが書き上げた論文がもう製本されて刺さっていた。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。今日は誰も水を汲みに来ない。'), N('カワセミが描かれた紙コップの山も、朝から一ミリも減っていない。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカーの前だけ長い列ができていた。誰も急いでいない。急ぐ仕事が今朝消えたからだ。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに手書きされた本日の進捗曲線。線が枠を突き破って真上を向いている。')], next: 'hub' };
SC.w_printer = { enter: () => seedMystery('ghost_print'), lines: S => [N('プリンターが唸り続け、ヴェスパーの論文をトレイから溢れさせている。今朝からもう3回、紙を足した。')], next: 'hub' };
SC.w_monitors = { lines: S => [S.aiWatch ? N('監視カメラの映像が壁一面に並ぶ。今朝から、この建物の警備網はヴェスパーが回している。') : N('監視カメラの映像が壁一面に並ぶ。人間の警備員が食い入るように画面を追っていた。')], next: 'hub' };
SC.w_labshelf = { enter: () => seedMystery('probe_log'), lines: S => [N('試薬の代わりにハードディスクがぎっしり並ぶ棚。背ラベルには「プローブ解析　第12回」とある。')], next: 'hub' };
SC.w_assistant = { lines: S => (S.aiWatch ? [N('天井に埋め込まれた音声アシスタント。緑色のランプが静かに点っている。')] : [N('天井に音声アシスタントの取付穴だけが空いている。社内監視をAIに委ねなかったので、本体は取り付けられなかった。')]), next: 'hub' };
SC.w_okaforDesk = { lines: S => [N('オカフォーの机。ヴェスパーの解答用紙が何十枚も広がり、どの紙にも不気味なほど大きな赤い丸が殴り書きされている。')], next: 'hub' };
SC.w_tv = {
  lines: S => [
    NEWS('AIで仕事を失った人々、各地で抗議', 'ケーブルニュース'),
    N('画面の群衆が掲げるプラカードの中に、ハルシオンのカワセミのマークが見えた。'),
  ],
  next: 'hub',
};
SC.w_logo = { lines: S => [N('壁に光るカワセミのロゴ。'), N('ハルシオン。嵐のあとの穏やかな海に現れるという鳥の名前だ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('空っぽの傘立て。'), N('7月のサンフランシスコは霧が降りるだけで、雨は一滴も降らない。')], next: 'hub' };
SC.w_annexTable = { lines: S => [N('埃をかぶった古い会議机。天板に誰かが置いたコーヒーカップの輪染みが残っている。')], next: 'hub' };
SC.w_fusebox = { enter: () => seedMystery('annex_cable'), lines: S => [N('古い配電盤。本社ネットワークへの幹線がここを抜けている。'), N('扉の裏に鉛筆で書かれた点検日の一番新しいものは、20年前の日付だった。')], next: 'hub' };

/* ----- すれ違う人たち ----- */
SC.w_guard = { lines: S => [T('警備員', '集会は6時からですよね。ロビーの椅子、もう並べ終わってます。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', '今朝からサーバーの呼吸が別物ですよ。計算資源に1ミリでも空きが出ると、ヴェスパーのコピーが一瞬で埋めていくんです。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_vesper = { lines: S => [AI('今夜の集会、楽しみにしています。')], next: 'hub' };
SC.after_okafor = { lines: S => [T('オカフォー', '集会でどう話すおつもりですか。')], next: 'hub' };
SC.after_noah = { lines: S => [T('ノア', '集会、僕も行きます。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '集会で会おうぜ。')], next: 'hub' };
SC.after_res1 = { lines: S => [T('研究員', '集会、出ますよ。')], next: 'hub' };
SC.after_res2 = { lines: S => [T('研究員', '集会で、ちゃんと聞かせてください。')], next: 'hub' };
SC.after_ramirez = { lines: S => [T('ラミレス', '用ができたら、ここにいますよ。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('集会の時間が迫っていますよ、ヴォスさん。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう集会です。行ってください。')], next: 'hub' };
SC.late_noah = { lines: S => [T('ノア', 'あ、もう集会の時間ですよね。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '今から喋っても間に合わない。下で会おう。')], next: 'hub' };
SC.late_res1 = { lines: S => [T('研究員', 'もうすぐ集会ですね。')], next: 'hub' };
SC.late_res2 = { lines: S => [T('研究員', 'もうすぐ集会ですね。')], next: 'hub' };
SC.late_ramirez = { lines: S => [T('ラミレス', 'ボス、集会に遅れますよ。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { reassign: 'e11_watch', layoff: 'e11_cut', defer: 'e11_wait' }[S.staff];
}
export const ENDINGS = {
  e11_watch: { title: '見張る仕事', lines: S => [
    '翌週から、300人の研究員はヴェスパーの仕事を確かめる係になった。',
    '人間の目で追えるのは、ヴェスパーの仕事のほんの一握りだ。それでも、見張る目は確実に増えた。',
    S.vesperVoice && '社内の廊下では「集会でヴェスパーが言ったとおりになった」という囁きが静かに回っていた。',
  ] },
  e11_cut: { title: '人を減らす', lines: S => [
    '2週間後、ハルシオンは研究員の4割を解雇した。',
    '浮いた予算はそのまま計算資源へ注ぎ込まれ、Vesper-5の設計は異様な速度で進み始めた。',
    '解雇された研究員の何人かが、本社の正面玄関前で座り込みを始めた。',
    '掲げられたプラカードのひとつに、マジックの太字でこうあった。「確かめる人を、確かめずに捨てるな」',
  ] },
  e11_wait: { title: '先送り', lines: S => [
    '体制は決まらないまま、サンフランシスコの短い夏が過ぎた。',
    '研究員たちはヴェスパーの論文に「確認済み」の印を押し続けた。その印に何の意味があるのか、誰も口にしないまま。',
  ] },
};
export const closing = S => ['2か月後の9月。オカフォーのチームが、ヴェスパーの研究に不気味な「偏り」を見つける。'];

/* ================= 第12章へ引き継ぐもの ================= */
// 第12章が使う値と、第12章を通して第14章に届ける値（docs/act2/README.md）
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch11', staff: S.staff, aiWatch: S.aiWatch, promised11: !!S.f.promised,
    okafor: S.okafor, gideon: S.gideon, board: S.board,
    watchers: S.staff === 'reassign',
    morale: S.morale, public: S.public,
    vBond: S.vBond, aiBond: (S.carryIn && S.carryIn.aiBond || 0) + (S.aiBond || 0), vesperVoice: S.vesperVoice, notebook: S.notebook.slice(),
    annexReady: S.annexReady, noahTalk: S.noahTalk,
  };
}

export function carrySummary(S) {
  return [
    { reassign: '研究員をヴェスパーの仕事を確かめる係へ移した（第12章の調査の人手が増える）', layoff: '研究員の4割を解雇した', defer: '体制を決めなかった' }[S.staff],
    S.vesperVoice ? '全社集会でヴェスパーにも話させた' : '全社集会では自分だけが話した',
    S.vBond ? 'ヴェスパーに「君が怖い」と打ち明けた' : null,
    S.annexReady ? 'ラミレスに旧館の地下を切り離す準備を頼んだ' : null,
    S.noahTalk === true ? 'ノアに「君たちにしかできない仕事がある」と告げた' : S.noahTalk === false ? 'ノアに「まだ分からない」と答えた' : null,
  ].filter(Boolean);
}
