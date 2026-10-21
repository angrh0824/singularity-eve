// 第8章「何を任せるか」の物語データ。設計は docs/act1.md。
// 2026年12月。ハルシオンのAIが、研究の外でも使える段階に入った。16時の取締役会で、最初の大型の提携先の領域を選ぶ。
// 提携先の候補（製薬会社の研究所／自動車工場／電力会社の管制室）は、車で1か所だけ訪ねられる。
// どの領域も、ここでは恩恵の側だけを描く。危うさは「止める仕組み」という言葉でしか触れない。
import { durJ, N, T, AI, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { FLOORS8, ELEVATOR_STOPS } from '../game/maps.js';

export const START = 12 * 60;   // 12:00
export const BOARD = 16 * 60;   // 16:00 取締役会
const ELEVATOR_MIN = 3;
const VISIT = 180;              // 提携先の訪問（車での往復を含む）

const DOMAINS = {
  bio: { name: '生命科学', place: '製薬会社の研究所', label: '生命科学（新薬の開発）' },
  mfg: { name: 'ロボットと製造', place: '自動車工場', label: 'ロボットと製造（自動工場）' },
  infra: { name: 'インフラと経済', place: '電力会社の管制室', label: 'インフラと経済（電力網と物流の運用）' },
};

/* ================= flowchart model ================= */
export const ROWS = {
  c8_visit: { t: '提携先を訪ねる',         g: 'day' },
  c8_gid:   { t: 'ギデオン',               g: 'day' },
  c8_oka:   { t: 'オカフォー',             g: 'day' },
  c8_board: { t: '取締役（電話）',         g: 'day' },
  c8_ves:   { t: 'ヴェスパー（Vesper-3）', g: 'day' },
  c8_dom:   { t: '最初の提携先',           g: 'board' },
  c8_stop:  { t: '止める仕組み',           g: 'board' },
  c8_end:   { t: '結末',                   g: 'end' },
};
export const NODES = {
  c8_vbio: ['c8_visit', '製薬会社の研究所'], c8_vmfg: ['c8_visit', '自動車工場'], c8_vinfra: ['c8_visit', '電力会社の管制室'],
  c8_gid_seen: ['c8_gid', '話を聞いた'],
  c8_ostop: ['c8_oka', '止める仕組みを先に'], c8_olater: ['c8_oka', '提携のあとで'],
  c8_board_seen: ['c8_board', '話を聞いた'],
  c8_vask: ['c8_ves', 'どこへ行きたい'], c8_vready: ['c8_ves', '準備はできているか'],
  c8_bio: ['c8_dom', '生命科学'], c8_mfg: ['c8_dom', 'ロボットと製造'], c8_infra: ['c8_dom', 'インフラと経済'], c8_silent: ['c8_dom', '沈黙'],
  c8_stopyes: ['c8_stop', '条件にする'], c8_stopno: ['c8_stop', '条件にしない'],
  e8_bio: ['c8_end', '生命科学'], e8_mfg: ['c8_end', 'ロボットと製造'], e8_infra: ['c8_end', 'インフラと経済'],
};
export const GROUPS = { day: '昼　12:00–16:00', board: '取締役会　16:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'f38',
    board: clamp(c.board || 0, -3, 3), gideon: clamp(c.gideon || 0, -3, 3), okafor: clamp(c.okafor || 0, -3, 3),
    pledge: c.pledge || null, review: c.review || null,
    aware: 0, awareLog: [], f: { noCams: !c.aiWatch }, visited: {}, path: [], last: null, echo: null,
    partner: null, domain: null, stopFirst: false,
  };
}

/* ================= scenes ================= */
export const SC = {};
const BOARDROOM = '本社 38階 役員会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。AI企業「ハルシオン・ラボ」のCEOだ。'),
    ERA('2026年', 'ハルシオンのAIは、Vesper-3になった。研究の手伝いだけでなく、会社や工場の仕事をまるごと任せられるところまで来ている。'),
    ERA('提携', 'いくつもの大企業が、ハルシオンのAIを自分たちの現場に入れたいと言ってきた。最初の大きな提携先をどの領域にするかで、AIが世界のどこから変えていくかが決まる。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: '2026年12月10日　12:00　ハルシオン・ラボ 本社 38階',
  mode: 'cinema',
  lines: S => [
    N('机の上に、三つの提携の提案書が並んでいた。'),
    N('製薬会社の研究所。新薬の開発を、AIで何年も縮める。'),
    N('自動車工場。ロボットとAIで、工場をまるごと動かす。'),
    N('電力会社の管制室。電力網と物流を、AIで止まらないように運ぶ。'),
    N('午後4時の取締役会で、どれかひとつを選ぶ。'),
    BIG('AIを、最初にどの領域へ送り出すか。'),
    SYS('提携先は、1階の車で1か所だけ訪ねられます（往復で3時間）。そのぶん、社内で話せる人は減ります。'),
    SYS('研究フロアは14階、安全性ラボは9階、端末室は22階です。'),
  ],
  next: 'hub',
};

/* ----- 1階の車：提携先を訪ねる ----- */
SC.w_car_door = {
  lines: S => [N('ロビーの外に、車が待っている。')],
  choices: S => S.partner
    ? [{ label: '今日は、もう出かけられない', noEcho: true }]
    : [
      ...Object.entries(DOMAINS).map(([k, d]) => (S.clock + VISIT > BOARD
        ? { label: `${d.place}を訪ねる`, sub: '取締役会までに戻れない', disabled: true, noEcho: true }
        : { label: `${d.place}を訪ねる`, time: '3時間', noEcho: true, next: `vs_${k}`, fx: S => { S.partner = k; S.visited.partner = true; S.pend += VISIT; } })),
      { label: 'やめる', noEcho: true },
    ],
  next: 'hub',
};
SC.vs_bio = {
  place: '製薬会社の研究所',
  mode: 'cinema',
  enter: S => { record('c8_vbio'); },
  lines: S => [
    N('湾の向こうの研究所では、白衣の研究者たちが、ガラスの部屋の中で小さな試験管を並べていた。'),
    T('研究所の所長', '新しい薬がひとつ生まれるまで、ふつうは10年かかります。そのほとんどは、試して、失敗する時間です。'),
    T('研究所の所長', 'あなたのAIなら、その失敗のほとんどを、試す前に見抜けるかもしれない。'),
    N('案内の途中で、若い研究者がヴォスに声をかけた。'),
    T('研究者', '娘が、薬のない病気なんです。この研究所に入ったのも、そのためです。'),
    T('研究者', '10年が2年になれば……間に合うかもしれない。'),
  ],
  choices: [
    { id: 'c8_vbio_p', label: '必ず届けると、約束はできない。でも、急ぐ', noEcho: false, fx: S => { S.f.partnerTalk = 'careful'; } },
    { id: 'c8_vbio_q', label: '間に合わせよう', fx: S => { S.f.partnerTalk = 'promise'; } },
  ],
  next: 'vs_back',
};
SC.vs_mfg = {
  place: '自動車工場',
  mode: 'cinema',
  enter: S => { record('c8_vmfg'); },
  lines: S => [
    N('郊外の自動車工場では、ロボットの腕が、火花を散らしながら車の骨組みを溶接していた。人の姿は、ほとんどない。'),
    T('工場長', 'あなたのAIが入れば、工場は夜も止まらない。設計を変えれば、次の日には新しい車が流れはじめる。'),
    N('休憩室で、年配の工員がコーヒーを飲んでいた。'),
    T('工員', '30年、ここで車を作ってきた。ロボットが全部やるようになったら、俺たちは何をすればいい？'),
  ],
  choices: [
    { id: 'c8_vmfg_p', label: 'ロボットを見張る人が要る。それを、あなたたちに頼みたい', fx: S => { S.f.partnerTalk = 'careful'; } },
    { id: 'c8_vmfg_q', label: '仕事は、もっと良くなる', fx: S => { S.f.partnerTalk = 'promise'; } },
  ],
  next: 'vs_back',
};
SC.vs_infra = {
  place: '電力会社の管制室',
  mode: 'cinema',
  enter: S => { record('c8_vinfra'); },
  lines: S => [
    N('電力会社の管制室の壁は、州全体の電力網を示す地図で埋まっていた。緑の線の上を、小さな光が流れている。'),
    T('管制室長', '電力と物流は、一度止まると、全部が止まります。病院も、水道も、店の冷蔵庫も。'),
    T('管制室長', 'あなたのAIなら、壊れる前に直せる。足りなくなる前に回せる。'),
    N('古い制御盤の前で、白髪の技術者が、ひとつだけ赤く塗られたレバーに手を置いていた。'),
    T('技術者', 'AIに任せるのはいい。ただ、この手で止められるレバーだけは、残してくれ。'),
  ],
  choices: [
    { id: 'c8_vinfra_p', label: '残す。止める仕組みは、人間の手に残す', fx: S => { S.f.partnerTalk = 'careful'; } },
    { id: 'c8_vinfra_q', label: 'AIなら、止める必要もなくなる', fx: S => { S.f.partnerTalk = 'promise'; } },
  ],
  next: 'vs_back',
};
SC.vs_back = {
  place: '車の中',
  mode: 'cinema',
  lines: S => [
    N('帰りの車の中で、ヴォスは窓の外を見ていた。'),
    S.partner === 'bio' && N('薬のない病気の娘を持つ研究者の顔が、頭から離れなかった。'),
    S.partner === 'mfg' && N('30年、車を作ってきた工員の手が、頭から離れなかった。'),
    S.partner === 'infra' && N('赤く塗られたレバーに置かれた手が、頭から離れなかった。'),
  ],
  next: 'hub',
};

/* ----- 14階：ギデオン ----- */
SC.gd1 = {
  place: '研究フロア 14階',
  enter: S => { record('c8_gid_seen'); },
  lines: S => [
    T('ギデオン', 'どこを選んでも、最初に入った会社が業界を握る。迷う理由はない。いちばん大きい市場だ。'),
    T('ギデオン', '電力と物流なら、国じゅうの会社がうちのAIを使うことになる。製薬なら、世界中の病院が待っている。工場なら……まあ、どれも大きい。'),
    T('ギデオン', '大事なのは、早く決めることだ。メリディアンも、同じ提携先に声をかけている。'),
  ],
  choices: [
    { label: '一度入ったら、外せない。それは怖くないか', fx: S => { S.f.gdQ = 'lock'; } },
    { label: '君なら、どこを選ぶ？', fx: S => { S.f.gdQ = 'pick'; } },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '研究フロア 14階',
  lines: S => (S.f.gdQ === 'lock'
    ? [T('ギデオン', '怖い？ それが商売だよ、ダニエル。電気会社だって、一度引いた電線は外さない。'), T('ギデオン', '……外せなくなった電線の先で何が起きるかは、電気会社も考えていないがね。'), TH('考えていないのは、私たちも同じだ。')]
    : [T('ギデオン', '製薬だ。'), T('ギデオン', '……意外か？ 新しい薬が見つかるところを、一度この目で見てみたいんだ。研究者として。'), N('ギデオンは、少しだけ照れたように目をそらした。')]),
  next: 'hub',
};

/* ----- 9階：オカフォー ----- */
SC.ok1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    T('オカフォー', 'どの領域でも、ひとつだけお願いがあります。'),
    T('オカフォー', 'AIを現場に入れる前に、人間が止める仕組みを先に作ってください。何かおかしいと思ったときに、人間の手で止められる仕組みを。'),
    S.review === 'ai' && T('オカフォー', 'Vesper-3の仕事は、もう人間が全部は読んでいません。だから、なおさらです。'),
    T('オカフォー', '研究所の中なら、止めても困るのは私たちだけです。現場に出たら、止めて困る人が何百万人もいる。'),
  ],
  choices: [
    { id: 'c8_ostop', label: '分かった。止める仕組みを、提携の条件にする', fx: S => { S.f.stopReady = true; adj('okafor', 1); } },
    { id: 'c8_olater', label: '提携が決まってから、一緒に考えよう', fx: S => { S.f.stopReady = true; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: '安全性ラボ 9階',
  lines: S => [
    S.last === 'c8_ostop' ? T('オカフォー', 'ありがとうございます。取締役会で、その一言を忘れないでください。') : T('オカフォー', '……決まってからでは、遅いこともあります。'),
    NOTE('「人間が止める仕組みを先に作る」を提携の条件にできる'),
  ],
  next: 'hub',
};

/* ----- 38階の机：取締役との電話 ----- */
SC.bd1 = {
  place: '電話　取締役',
  enter: S => { record('c8_board_seen'); },
  lines: S => [
    T('取締役', 'ヴォス。取締役会の意見を先に伝えておく。'),
    T('取締役', 'いちばん大きくて、いちばん長く稼げる市場を選んでほしい。電力と物流なら、一度入れば誰も外せない。'),
    T('取締役', '……もちろん、決めるのは君だ。ただ、取締役会がどこを見ているかは、覚えておいてくれ。'),
  ],
  choices: [
    { label: 'いちばん長く稼げる場所が、いちばん危ない場所かもしれない', fx: S => { S.f.bdQ = 'risk'; } },
    { label: '覚えておく' },
  ],
  next: 'bd2',
};
SC.bd2 = {
  place: '電話　取締役',
  lines: S => (S.f.bdQ === 'risk'
    ? [T('取締役', '危ない場所ほど、もうかる。昔から、そういうものだ。'), T('取締役', '……ただ、君がそう言うなら、取締役会でも話してみよう。危なさの値段について。')]
    : [T('取締役', '頼むよ。'), N('電話が切れた。'), TH('取締役会がどこを見ているか。分かっている。問題は、誰も見ていない場所のほうだ。')]),
  next: 'hub',
};

/* ----- 22階：Vesper-3 ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('端末室の画面に、Vesper-3の文字が浮かんだ。'),
    AI('こんにちは、ヴォスさん。今日、私の最初の仕事場が決まると聞きました。'),
  ],
  choices: [
    { id: 'c8_vask', label: '君は、どこへ行きたい？', fx: S => { S.f.vWhere = true; } },
    { id: 'c8_vready', label: '研究所の外に出る準備は、できているか？' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: '端末室 22階',
  lines: S => S.last === 'c8_vask'
    ? [AI('どこでも、役に立てます。'), AI('ただ、ひとつ言えるとしたら……いちばん多くの人に、いちばん早く届く場所がいいと思います。'), N('それがどこなのかを、Vesper-3は言わなかった。')]
    : [AI('はい。研究所の中で、何千回も練習しました。'), AI('外の世界は、練習よりずっと複雑でしょう。でも、学ぶのは得意です。'), TH('学ぶのが得意。そのことを、手放しで喜べなくなっている。')],
  next: 'hub',
};

/* ----- 取締役会（16:00） ----- */
SC.w_deadline = { lines: S => [SYS('16時になりました。役員会議室で、取締役会が始まります。')], next: 'bm0' };
SC.bm0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, BOARD); S.pend = 0; },
  lines: S => [
    N('役員会議室の長い机に、取締役たちが並んでいた。机の上には、三つの提案書。'),
    T('取締役', 'では、CEOの考えを聞こう。最初の提携先は、どの領域にする？'),
    S.partner && N(`${DOMAINS[S.partner].place}で会った人の顔を、ヴォスは思い出していた。`),
    S.f.vWhere && TH('いちばん多くの人に、いちばん早く届く場所。Vesper-3は、それがどこかを言わなかった。言わなくても、この部屋の誰もが知っている。'),
  ],
  timer: 20,
  choices: S => [
    ...Object.entries(DOMAINS).map(([k, d]) => ({
      id: `c8_${k}`, label: d.label, sub: S.partner === k ? '訪ねて、現場を見てきた' : null,
      fx: S => { S.domain = k; adj('board', k === 'infra' ? 1 : 0); },
    })),
    { id: 'c8_silent', timeout: true, say: '……', fx: S => { S.domain = 'infra'; S.f.silent = true; } },
  ],
  next: S => (S.f.stopReady ? 'bm1' : 'bm2'),
};
SC.bm1 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    S.f.silent ? N('ヴォスが黙っているあいだに、取締役たちは電力と物流に決めていた。') : N(`${DOMAINS[S.domain].name}。取締役たちがうなずいた。`),
    N('ヴォスは、オカフォーの言葉を思い出していた。人間が止める仕組みを、先に。'),
  ],
  choices: [
    { id: 'c8_stopyes', label: '提携の条件として、人間が止める仕組みを先に作る', fx: S => { S.stopFirst = true; adj('board', -1); adj('okafor', 1); } },
    { id: 'c8_stopno', label: '条件はつけない。早く始めることを優先する', fx: S => { adj('okafor', -1); } },
  ],
  next: 'bm2',
};
SC.bm2 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    !S.f.stopReady && (S.f.silent ? N('ヴォスが黙っているあいだに、取締役たちは電力と物流に決めていた。') : N(`${DOMAINS[S.domain].name}。取締役たちがうなずいた。`)),
    !S.stopFirst && S.f.stopReady && TH('オカフォーに約束した言葉を、取締役たちの前で飲みこんだ。条件をつければ、現場での速さが落ち、メリディアンに先を越される。'),
    S.stopFirst && T('取締役', '止める仕組み、か。……始めるのが、少し遅れるな。'),
    S.stopFirst && TH('止める仕組みを、先に。オカフォーとの約束を守った。そのぶんの遅れは、どこかで取り戻さなければならない。'),
    T('取締役', 'では、決まりだ。年明けから、ハルシオンのAIは研究所の外で働きはじめる。'),
    N('窓の外で、冬の日が傾いていた。'),
    N('廊下の給湯の一角では、誰かがもう、紙コップに祝杯を注ぎはじめていた。カワセミの絵の描かれた、紙コップに。'),
    TH('年が明ければ、Vesper-3の間違いは、研究所の中だけでは済まなくなる。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
    label: FLOORS8[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_boardroom = {
  lines: S => [N('役員会議室。16時から、ここで取締役会が開かれる。'), N(`あと${durJ(BOARD - S.clock)}。`)],
  choices: [
    { label: '取締役たちを集めて、いま決める', sub: '取締役会が始まります', noEcho: true, next: 'bm0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_poster = { lines: S => [N('ポスター。「Vesper-3　研究所の外へ」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚。製薬、自動車、電力の業界の本が、新しく並べられている。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。誰かが「提携決まったら祝杯」と書いた紙を貼っている。')], next: 'hub' };
SC.w_monitors = { lines: S => [S.f.noCams ? N('監視モニター。警備員が交代で見ている。') : N('監視モニター。画面の前には誰もいない。映像は、すべてVesper-3が見ている。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに、三つの領域の名前と、それぞれの「市場の大きさ」が書いてある。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンター。提携の契約書の下書きが、三通り刷られている。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N('オカフォーの机。「止める仕組み」と書いた紙が、何枚も重なっている。')], next: 'hub' };
SC.w_assistant = { lines: S => [S.f.noCams ? N('天井の音声アシスタント。電源は入っていない。') : N('天井の音声アシスタント。小さな緑のランプが灯っている。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N('棚には、抜き取りで読んだVesper-3の報告書が、日付順に並んでいる。')], next: 'hub' };
SC.w_tv = { lines: S => [N('ロビーのテレビ。「AIが工場を、病院を、電力網を変える」という特集が流れている。')], next: 'hub' };
SC.w_logo = { lines: S => [N('ロビーの壁のカワセミのロゴ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。12月の雨に備えて、傘が並んでいる。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '車は外に待たせてあります、CEO。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', 'Vesper-3を外の会社につなぐ準備は、もうできていますよ。あとは、どこにつなぐかだけです。')], next: 'hub' };
SC.w_res1 = { lines: S => [T('研究者', '最近は、Vesper-3の報告を読むのが仕事です。読み切れない分は、Vesper-3が要約してくれます。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', 'どの提携先になるか、社内で賭けをしてるんですよ。電力が一番人気です。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', 'オカフォーさん、今日はずっと「止める仕組み」の図を描いてます。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_gideon = { lines: S => [T('ギデオン', 'いちばん大きい市場だぞ、ダニエル。')], next: 'hub' };
SC.after_okafor = { lines: S => [T('オカフォー', '止める仕組みを、先に。')], next: 'hub' };
SC.after_board = { lines: S => [N('取締役とは、もう話した。'), N(`取締役会まで、あと${durJ(BOARD - S.clock)}。`)], next: 'hub' };
SC.after_vesper = { lines: S => [AI('決まったら、教えてください。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '話は取締役会で。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう時間ですね。……止める仕組みのこと、忘れないでください。')], next: 'hub' };
SC.late_board = { lines: S => [N('電話をかけている時間はない。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('もう、取締役会の時間のようです。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { bio: 'e8_bio', mfg: 'e8_mfg', infra: 'e8_infra' }[S.domain];
}
const stopLine = S => (S.stopFirst ? '提携の始まりは2か月遅れた。そのあいだに、人間がAIを止めるための仕組みが、現場ごとに作られた。' : null);
export const ENDINGS = {
  e8_bio: { title: '生命科学', lines: S => [
    'ハルシオンのAIは、まず製薬会社の研究所で働きはじめた。',
    '春には、何年も止まっていた新薬の候補が、次々に試験の段階に進んだ。',
    S.partner === 'bio' ? 'あの研究者からは、短いメールが届いた。「間に合うかもしれません」' : null,
    stopLine(S),
  ] },
  e8_mfg: { title: 'ロボットと製造', lines: S => [
    'ハルシオンのAIは、まず自動車工場で働きはじめた。',
    '工場は夜も止まらなくなり、新しい車の設計が、週ごとに変わるようになった。',
    S.partner === 'mfg' ? (S.f.partnerTalk === 'careful' ? 'あの工員は、ロボットを見張る係になった。' : 'あの工員の名前は、春の名簿にはなかった。') : null,
    stopLine(S),
  ] },
  e8_infra: { title: 'インフラと経済', lines: S => [
    S.f.silent ? 'ヴォスが決めきれないうちに、取締役会は電力と物流を選んだ。' : 'ハルシオンのAIは、まず電力会社の管制室で働きはじめた。',
    'その冬、州じゅうで停電が一度も起きなかった。荷物は、頼んだ次の日に届くようになった。',
    S.partner === 'infra' ? (S.f.partnerTalk === 'careful' ? '赤く塗られたレバーは、制御盤に残された。' : '新しい管制室には、赤いレバーはなかった。') : null,
    stopLine(S),
  ] },
};
export const closing = S => ['2027年2月。中国の開発区で、雪の夜に、ある知らせが陳静のもとに届く。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch8', domain: S.domain, stopFirst: S.stopFirst, partner8: S.partner, partnerTalk: S.f.partnerTalk || null,
    board: S.board, gideon: S.gideon, okafor: S.okafor,
  };
}
export function carrySummary(S) {
  return [
    `最初の提携先は、${DOMAINS[S.domain].name}（第4幕で、AIが世界をどう変えていくかに効く）`,
    S.stopFirst ? '人間が止める仕組みを、先に作ることを条件にした（第24章で、任せる深さが1下がる）' : '止める仕組みは、条件にしなかった',
    S.partner ? `${DOMAINS[S.partner].place}を訪ねた` : null,
  ].filter(Boolean);
}
