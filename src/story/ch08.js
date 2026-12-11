// 第8章「何を任せるか」の物語データ。設計は docs/act1.md。
// 2026年12月。ハルシオンのAIが、研究の外でも使える段階に入った。16時の取締役会で、最初の大型の提携先の領域を選ぶ。
// 提携先の候補（製薬会社の研究所／自動車工場／電力会社の管制室）は、車で1か所だけ訪ねられる。
// どの領域も、ここでは恩恵の側だけを描く。危うさは「止める仕組み」という言葉でしか触れない。
import { durJ, N, T, AI, FLASH, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { seedMystery } from './mysteries.js';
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
    ERA('あなた', 'ダニエル・ヴォス。倉庫の80人から始めたハルシオン・ラボのCEOだ。'),
    ERA('Vesper-3', 'ハルシオンのAIは第3世代へ進んだ。研究の手伝いどころじゃない。工場も、研究所も、社会インフラさえ丸ごと動かせる段階に届いている。'),
    ERA('最初の扉', '名だたる大企業が、自社の現場へVesper-3を入れたいと列を作った。最初にどの領域の鍵を開けるか——それが、AIが世界を塗り替える順番を決める。'),
    TIP('controls2', '行きたい場所をタップ（クリック）すると、そこまで歩きます。人や物をタップすれば、そばまで歩いて話しかけます。画面に指を置いたまま動かすと、指の向きに歩き続けます。キーボードなら矢印キー（WASD）とスペースキー。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: '2026年12月10日　12:00　ハルシオン・ラボ 本社 38階',
  mode: 'cinema',
  lines: S => [
    FLASH('外部ベンチマークで新型自律AIが「1,000ドルから11日で100万ドルを自律獲得」― 経済的自立の一線を超える', 'サンフランシスコ・ワイヤー　2026年12月10日'),
    N('朝刊の画面を閉じた執務机に、分厚い提案書が三冊並んでいる。どの表紙にも同じ赤い付箋が貼られていた。秘書の几帳面な字で、「メリディアンにも打診あり」。'),
    N('ひとつ目は湾の向こうの製薬研究所。十年がかりの新薬開発を、AIで一気に縮める。'),
    N('ふたつ目は郊外の自動車工場。ロボットとAIを繋ぎ、夜も止まらない自動ラインを回す。'),
    N('みっつ目は電力会社の管制室。州全体の電力網と物流を、AIの予測制御に委ねる。'),
    N('午後4時の取締役会で、この中からひとつを選ぶ。'),
    BIG('AIを、最初にどの領域へ送り出すか。'),
    SYS('提携先は1階の社用車で1か所だけ視察できます（往復3時間）。そのぶん、社内で話せる人は減ります。'),
    SYS('研究フロアは14階、安全性ラボは9階、端末室は22階です。'),
  ],
  next: 'hub',
};

/* ----- 1階の車：提携先を訪ねる ----- */
SC.w_car_door = {
  lines: S => [N('1階ロビーの外に、黒い社用車がエンジンをかけたまま待っている。')],
  choices: S => S.partner
    ? [{ label: '今日はもう出かけられない', noEcho: true }]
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
    N('湾を渡った先の製薬研究所。消毒液の冷たい匂いが満ちる廊下の向こう、ガラス張りのクリーンルームで白衣の研究者たちが小さな試験管を並べていた。'),
    T('研究所の所長', '新薬をひとつ世に出すのに、普通は十年かかります。その九割は、試して失敗して捨て続ける時間です。'),
    T('研究所の所長', 'ハルシオンのAIなら、試験管に触れる前にその失敗を片っ端から見抜ける。十年を二年に縮められるかもしれないんです。'),
    N('見学を終えてエレベーターへ向かう途中、若い研究者が小走りで追いついてきた。胸元の社員証の脇に、幼い子どもの写真が挟まっている。'),
    T('研究者', 'ヴォスさん。……娘が、まだ薬のない病気なんです。この研究所に入ったのも、そのせいで。'),
    T('研究者', '十年待っていたら、あの子には間に合わない。でも二年になるなら……間に合うかもしれないんです。'),
  ],
  choices: [
    { id: 'c8_vbio_p', label: '必ず間に合うとは約束できない。でも、一分でも急ぐ', noEcho: false, fx: S => { S.f.partnerTalk = 'careful'; } },
    { id: 'c8_vbio_q', label: '間に合わせよう', fx: S => { S.f.partnerTalk = 'promise'; } },
  ],
  next: 'vs_back',
};
SC.vs_mfg = {
  place: '自動車工場',
  mode: 'cinema',
  enter: S => { record('c8_vmfg'); },
  lines: S => [
    N('郊外の自動車工場。焼けた鉄とオゾンの匂いが鼻をつく。'),
    N('オレンジ色のロボットアームが何十本も連動し、火花を散らして車体を溶接していた。ラインに人の姿はほとんどない。'),
    T('工場長', 'Vesper-3を繋げば、この工場は夜中も一秒たりとも止まりません。設計図を書き換えた翌朝には、もう新型の車体が流れてきますよ。'),
    N('帰り際、自動販売機の並ぶ休憩室を通りかかった。油が指の節に染み込んだ年配の工員が、紙コップのコーヒーを見つめている。'),
    T('工員', 'あんたがハルシオンの社長か。俺はここで三十年、車を作ってきた。'),
    T('工員', 'ロボットが全部やるようになったら、俺たちは一体何をして食っていけばいいんだ？'),
  ],
  choices: [
    { id: 'c8_vmfg_p', label: 'ロボットを見張って止める人間が要る。それを、あなたたちに頼みたい', fx: S => { S.f.partnerTalk = 'careful'; } },
    { id: 'c8_vmfg_q', label: 'もっと良い仕事が、きっと生まれる', fx: S => { S.f.partnerTalk = 'promise'; } },
  ],
  next: 'vs_back',
};
SC.vs_infra = {
  place: '電力会社の管制室',
  mode: 'cinema',
  enter: S => { record('c8_vinfra'); seedMystery('red_lever'); },
  lines: S => [
    N('電力会社の管制室。ひんやりとした暗がりの壁一面を、州全体の送電網マップが覆っている。'),
    N('血管みたいに走る緑の線の上を、小さな光の粒が途切れず流れていた。'),
    T('管制室長', '電力と物流は、一度落ちたら全部が止まります。病院の人工呼吸器も、上水道のポンプも、店の冷蔵庫も。'),
    T('管制室長', 'あなたのAIなら、変圧器が焼き切れる前に予兆を掴める。逼迫する前に別ルートへ逃がせるんです。'),
    N('最新ディスプレイ群の端、古びたアナログ制御盤の前で、白髪の技術者がひとつだけ赤く塗られた太いレバーに手を添えていた。'),
    T('技術者', 'AIに任せるのは構わん。人間より頭がいいんだろう。'),
    T('技術者', 'だがな社長、いざという時に俺たちの手で落とせる、この赤いレバーだけは外さないでくれ。'),
  ],
  choices: [
    { id: 'c8_vinfra_p', label: '残す。最後に止める仕組みは、必ず人間の手に残す', fx: S => { S.f.partnerTalk = 'careful'; } },
    { id: 'c8_vinfra_q', label: 'うちのAIなら、そもそも止める必要がなくなる', fx: S => { S.f.partnerTalk = 'promise'; } },
  ],
  next: 'vs_back',
};
SC.vs_back = {
  place: '車の中',
  mode: 'cinema',
  lines: S => [
    N('帰りのハイウェイ。冬の低い西日が、フロントガラスを白く焼いていた。'),
    S.partner === 'bio' && TH('灰色の湾を眺めながら、社員証の脇に挟まっていた小さな写真と、祈るように組まれた指を思い出していた。'),
    S.partner === 'mfg' && TH('隣を走り抜ける対向車の列を見ながら、あの工員の、油の染み込んだ分厚い手のひらを思い出していた。'),
    S.partner === 'infra' && TH('街の信号が赤から青へ切り替わるたび、制御盤の、塗装の剥げかけた赤いレバーが目の裏に浮かんだ。'),
  ],
  next: 'hub',
};

/* ----- 14階：ギデオン ----- */
SC.gd1 = {
  place: '研究フロア 14階',
  enter: S => { record('c8_gid_seen'); },
  lines: S => [
    N('研究フロアの隅で、ギデオンがベンチマーク表を丸めた筒で手のひらを叩いていた。'),
    T('ギデオン', 'おいダニエル、迷うフリはやめろよ。どの領域だって、最初に入り込んだ会社が市場を丸ごと握るんだ。一番デカい場所一択だろ。'),
    T('ギデオン', '電力と物流を押さえれば、国じゅうの企業がハルシオンの上で動くことになる。製薬なら世界中の病院が客だ。工場だって悪くない。'),
    T('ギデオン', '大事なのはスピードだ。メリディアンのマーサーも、同じ三社のドアをノックしてるんだぞ。', 'tense'),
  ],
  choices: [
    { label: '一度組み込んだら、二度と外せない。それが怖くないのか', fx: S => { S.f.gdQ = 'lock'; } },
    { label: '君なら、どこを選ぶ？', fx: S => { S.f.gdQ = 'pick'; } },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '研究フロア 14階',
  lines: S => (S.f.gdQ === 'lock'
    ? [
      T('ギデオン', '怖い？ それがビジネスだよ、ダニエル。電力会社だって、一度引いた送電線を後から引っ込めたりしないだろ。'),
      N('ギデオンは一瞬だけ口を閉じ、少しだけ声のトーンを落とした。'),
      T('ギデオン', '……まあ、外せなくなった電線の先で何が起きるかなんて、電力会社も考えちゃいないがな。'),
    ]
    : [
      T('ギデオン', '製薬だ。'),
      N('即答だった。ギデオンは少し照れたように鼻をこすり、モニターの方へ視線を逃がした。'),
      T('ギデオン', '意外か？ 売上とか株価とか抜きにしてさ……人間が解けなかった病の薬が生まれる瞬間を、研究者として一度この目で見てみたいんだよ。'),
    ]),
  next: 'hub',
};

/* ----- 9階：オカフォー ----- */
SC.ok1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N('安全性ラボのホワイトボードは、赤いマーカーで描かれた遮断回路の図で埋め尽くされていた。オカフォーが振り返る。'),
    T('オカフォー', 'どの領域を選ばれても構いません。ただ、お願いはひとつだけです。'),
    T('オカフォー', 'Vesper-3を現場へ繋ぐ前に、「人間が止められる仕組み」を先に組み込んでください。', 'tense'),
    T('オカフォー', '異常に気づいた瞬間、人間の手で確実に切り離せる物理的なブレーキを。'),
    S.review === 'ai' && T('オカフォー', 'Vesper-3が吐き出す仕事の中身は、もう人間がすべて目を通しているわけじゃありません。だからこそ、後回しにはできないんです。', 'tense'),
    T('オカフォー', '研究所の中なら、電源を落としても困るのは私たちだけ。でも社会の現場に出したあとでは、止めた瞬間に何百万人の生活が止まります。'),
  ],
  choices: [
    { id: 'c8_ostop', label: '分かった。止める仕組みを先に作ることを、提携の条件にする', fx: S => { S.f.stopReady = true; S.f.okaPromise = true; adj('okafor', 1); } },
    { id: 'c8_olater', label: '提携が決まってから、一緒に設計しよう', fx: S => { S.f.stopReady = true; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: '安全性ラボ 9階',
  lines: S => [
    S.last === 'c8_ostop'
      ? T('オカフォー', 'ありがとうございます。今日の取締役会で、その一言を飲み込まないでください。')
      : T('オカフォー', '契約書にサインをしてからでは、誰もブレーキの費用を払いたがりませんよ。', 'tense'),
    NOTE('「人間が止める仕組みを先に作る」を提携の条件にできる'),
  ],
  next: 'hub',
};

/* ----- 38階の机：取締役との電話 ----- */
SC.bd1 = {
  place: '電話　取締役',
  enter: S => { record('c8_board_seen'); },
  lines: S => [
    N('スピーカーフォンから、取締役の落ち着いた低い声が流れてきた。'),
    T('取締役', 'ダニエル、4時の前に取締役会の空気だけ伝えておこう。'),
    T('取締役', '一番市場が厚くて、一番長く稼げる場所を選んでくれ。電力と物流のインフラに入り込めば、一度繋いだ客は十年外せない。それが本当の堀だ。'),
    T('取締役', 'もちろん最終決定はCEOの君に任せる。だが株主たちがどこに賭けているかは、頭の隅に入れておいてくれよ。'),
  ],
  choices: [
    { label: '一番長く稼げる場所が、一番危ない場所かもしれない', fx: S => { S.f.bdQ = 'risk'; } },
    { label: '頭に入れておく' },
  ],
  next: 'bd2',
};
SC.bd2 = {
  place: '電話　取締役',
  lines: S => (S.f.bdQ === 'risk'
    ? [
      N('スピーカーの向こうで、乾いた笑い声が響いた。'),
      T('取締役', '危ない場所ほど利幅が厚い。金融でもエネルギーでも、昔からそういうもんだ。'),
      T('取締役', '……もっとも、君がそこまで言うなら4時の席で話してみよう。その「危なさの値段」をいくらで見積もるべきか、ね。'),
    ]
    : [T('取締役', '期待しているよ、ダニエル。'), N('短い切断音が響いた。')]),
  next: 'hub',
};

/* ----- 22階：Vesper-3 ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('静かな端末室。黒いモニターに淡い文字が滑らかに浮かび上がった。'),
    AI('こんにちは、ヴォスさん。今日、私の最初の仕事場が決まると伺いました。'),
  ],
  choices: [
    { id: 'c8_vask', label: '君自身は、どこへ行きたい？', fx: S => { S.f.vWhere = true; } },
    { id: 'c8_vready', label: '研究所の外に出る準備はできているか？' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: '端末室 22階',
  lines: S => S.last === 'c8_vask'
    ? [
      AI('どの現場でも、必ずお役に立てます。'),
      AI('ただ、ひとつだけ希望を言えるとしたら……いちばん多くの人に、いちばん早く届く場所がいいと思います。'),
      N('カーソルが静かに点滅を続けている。具体的な領域の名前だけは、画面のどこにも打たれなかった。'),
    ]
    : [
      AI('はい。この研究所の中で、何千回も予行演習を重ねましたから。'),
      AI('外の世界は、シミュレーションよりずっと複雑で予測がつかないはずです。……でも、私は学ぶのが得意ですから。'),
    ],
  next: 'hub',
};

/* ----- 取締役会（16:00） ----- */
SC.w_deadline = { lines: S => [SYS('16時になった。役員会議室で取締役会が始まる。')], next: 'bm0' };
SC.bm0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, BOARD); S.pend = 0; },
  lines: S => [
    N('38階の役員会議室。長いテーブルを囲む取締役たちの視線が、机の中央に並んだ三冊の提案書から、一斉にこちらへ集まった。'),
    T('取締役', 'さあ、CEOの判断を聞こう。ハルシオンの最初の大型提携先は、どの領域にする？'),
    S.partner && TH(`${DOMAINS[S.partner].place}で向き合った、あの顔が目の裏をよぎった。`),
    S.f.vWhere && TH('いちばん多くの人に、いちばん早く届く場所——Vesper-3は場所の名を口にしなかった。だがこの部屋の全員が、同じ一冊を見ている。'),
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
    S.f.silent ? N('言葉が出てこない数秒のうちに、取締役たちは目配せだけで電力と物流の提案書を引き寄せていた。') : N(`「${DOMAINS[S.domain].name}」——声に出した瞬間、数人の取締役が重々しく頷いた。`),
    TH('オカフォーの声が耳の奥で鳴っている。人間が止められる仕組みを、必ず先に。'),
  ],
  choices: [
    { id: 'c8_stopyes', label: 'ただし条件がある。人間が止める仕組みを先に作ることを契約に入れる', fx: S => { S.stopFirst = true; adj('board', -1); adj('okafor', 1); } },
    { id: 'c8_stopno', label: '条件はつけない。一日でも早く稼働させる', fx: S => { adj('okafor', -1); } },
  ],
  next: 'bm2',
};
SC.bm2 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    !S.f.stopReady && (S.f.silent ? N('言葉が出てこない数秒のうちに、取締役たちは目配せだけで電力と物流の提案書を引き寄せていた。') : N(`「${DOMAINS[S.domain].name}」——声に出した瞬間、数人の取締役が重々しく頷いた。`)),
    !S.stopFirst && S.f.stopReady && (S.f.okaPromise ? TH('オカフォーに約束した言葉を、取締役たちの前で飲み込んだ。喉の奥が苦い。')
      : TH('「決まってから一緒に考えよう」とオカフォーには言った。だが手元の契約書草案に、「一緒に」を書き込む余白はどこにもなかった。')),
    S.stopFirst && T('取締役', '人間が止める仕組み、か。……そのぶん、稼働が二か月は遅れるぞ。'),
    S.stopFirst && (S.f.okaPromise ? TH('オカフォーとの約束は守った。遅れたぶんの言い訳なら、来月の取締役会でいくらでも受け止めればいい。')
      : TH('契約してからでは遅い、と彼女は言った。だから署名するこの席で書き込んだ。')),
    T('取締役', 'では決まりだ。年明けから、ハルシオンのAIは研究所の外で動き始める。'),
    N('ガラス窓の向こうで、サンフランシスコの低い冬日が湾へ傾いていく。'),
    N('会議室の扉を開けると、給湯コーナーから弾ける笑い声が聞こえた。誰かがもう、カワセミのロゴが入った紙コップに祝杯を注いでいる。'),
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
  lines: S => [N('役員会議室。午後4時にここで取締役会が開かれる。'), N(`開会まで、あと${durJ(BOARD - S.clock)}。`)],
  choices: [
    { label: '取締役たちを集めて、いま決める', sub: '取締役会が始まります', noEcho: true, next: 'bm0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_poster = { lines: S => [N('壁のポスターには「Vesper-3、研究所の外へ」とある。'), N('下の余白に、誰かがボールペンで小さく書き足していた。「いってらっしゃい」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚の一段が入れ替わっている。製薬、自動車製造、送電網——どれも先週買い込んだばかりの業界書だ。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバーの前で、新入社員が古株から紙コップへのカワセミの描き方を教わっている。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカーの横に手書きの付箋が貼ってあった。「提携決まったら祝杯！」')], next: 'hub' };
SC.w_monitors = { lines: S => [S.f.noCams ? N('監視モニターの列。警備員がコーヒー片手に交代で見張っている。') : N('監視モニターの前に人の姿はない。全フロアの映像を、Vesper-3が一人で眺め続けている。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに三つの業界名と、ゼロの並んだ市場規模の試算が書き殴られている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('大型プリンターの排紙トレイに、まだ温かい契約書の下書きが三通り重なっていた。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N('オカフォーの机。「緊急遮断プロトコル」と題された手書きの図面が何枚も積まれている。')], next: 'hub' };
SC.w_assistant = { lines: S => [S.f.noCams ? N('天井の音声アシスタント。主電源が切られ、ランプは暗いまま。') : N('天井の音声アシスタント。小さな緑のLEDが、静かに呼吸するように灯っている。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N('スチール棚に、抜き取り監査を終えたVesper-3の報告書が日付順に並んでいる。')], next: 'hub' };
SC.w_tv = { lines: S => [N('ロビーの大型テレビが特集を流している。「AIが病院を、工場を、電力網を塗り替える日」')], next: 'hub' };
SC.w_logo = { lines: S => [N('大理石の壁に掲げられたカワセミのロゴ。'), N('ここを通り過ぎる社員の半分は、もう古い倉庫の壁にペンキで塗った最初のロゴを知らない。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('12月の雨に備えた傘立て。会社支給の同じ紺色の傘が並び、取り違えないように持ち手へ色とりどりのテープが巻いてある。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '社用車、正面エントランスに回してありますよ、CEO。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', 'Vesper-3を外部の専用線へ繋ぐ準備はいつでもOKです。あとは繋ぎ先が決まるだけ。')], next: 'hub' };
SC.w_res1 = { lines: S => [T('研究者', '最近の仕事？ Vesper-3が書いた論文を読むことです。読み切れない分は、Vesper-3に要約させてますよ。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', 'どの業界と組むか、フロアで賭けが立ってるんです。今のところ一番人気は電力ですね。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', 'オカフォーさん、朝からずっと「止める仕組み」の回路図ばっかり描いてるんです。お昼も食べずに。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_gideon = { lines: S => [T('ギデオン', 'いいかダニエル、一番デカい市場だぞ。')], next: 'hub' };
SC.after_okafor = { lines: S => [T('オカフォー', '忘れないでください。止める仕組みを、先に。')], next: 'hub' };
SC.after_board = { lines: S => [N('取締役との電話は済ませた。'), N(`取締役会まで、あと${durJ(BOARD - S.clock)}。`)], next: 'hub' };
SC.after_vesper = { lines: S => [AI('決まりましたら、お知らせください。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', 'もう時間だ、会議室で話そう。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう4時ですね。……止める仕組みのこと、お願いします。')], next: 'hub' };
SC.late_board = { lines: S => [N('もう電話をかけ直す時間はない。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('そろそろ取締役会のお時間ですね。いってらっしゃいませ。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { bio: 'e8_bio', mfg: 'e8_mfg', infra: 'e8_infra' }[S.domain];
}
const stopLine = S => (S.stopFirst ? '稼働は二か月遅れた。その二か月をかけて、人間がAIを強制停止できる仕組みがすべての現場へ組み込まれた。' : null);
export const ENDINGS = {
  e8_bio: { title: '生命科学', lines: S => [
    '年が明けると、ハルシオンのAIはまず製薬会社の研究所で稼働を始めた。',
    '春には、何年も足踏みしていた新薬候補が次々と臨床試験の扉をくぐった。',
    S.partner === 'bio' ? 'あの研究者から、短いメールが一通だけ届いた。「間に合うかもしれません」' : null,
    stopLine(S),
  ] },
  e8_mfg: { title: 'ロボットと製造', lines: S => [
    '年が明けると、ハルシオンのAIはまず郊外の自動車工場を動かし始めた。',
    'ラインは夜も止まらなくなり、車の設計は週単位で書き換わるようになった。',
    S.partner === 'mfg' ? (S.f.partnerTalk === 'careful' ? 'あのベテラン工員は、ロボットを監視する責任者として工場に残った。' : '春のシフト表から、あの工員の名前は静かに消えていた。') : null,
    stopLine(S),
  ] },
  e8_infra: { title: 'インフラと経済', lines: S => [
    S.f.silent ? 'ヴォスが答えを出しきれないまま、取締役会は電力と物流の契約を可決した。' : '年が明けると、ハルシオンのAIはまず州の電力管制室へ入った。',
    'その冬、州のどこでも停電は一度も起きなかった。注文した荷物は翌朝には玄関へ届くようになった。',
    S.partner === 'infra' ? (S.f.partnerTalk === 'careful' ? '古い制御盤の赤いレバーは、そのまま現場に残された。' : '刷新されたガラス張りの管制室に、もう赤いレバーはどこにもなかった。') : null,
    stopLine(S),
  ] },
};
export const closing = S => ['2027年2月、雪の降る中国の開発区。深夜の執務室に呼び出された陳静のもとへ、決して届くはずのない知らせがもたらされる。'];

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
    `最初の提携先は「${DOMAINS[S.domain].name}」（第4幕でAIが世界を変える形に響く）`,
    S.stopFirst ? '人間が止める仕組みを先に作る条件を通した（第24章で委ねる深さが1下がる）' : '止める仕組みは条件にしなかった',
    S.partner ? `${DOMAINS[S.partner].place}へ足を運んだ` : null,
  ].filter(Boolean);
}
