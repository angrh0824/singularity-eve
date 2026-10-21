// 第5章「自分を作るAI」の物語データ。設計は docs/act1.md。
// 2026年4月、引っ越したばかりの38階建ての新本社。AIにAIの研究をさせる「自動研究」が実用になった。
// 18時に、人間の確認をどこまで残すか、社内の監視をAIに任せるかを決める。ここで決まる値が、ヴェスパーの本心の確率になる。
import { durJ, leadText, N, T, AI, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { FLOORS5, ELEVATOR_STOPS } from '../game/maps.js';

export const START = 15 * 60;   // 15:00
export const DECIDE = 18 * 60;  // 18:00 研究体制の決定
const ELEVATOR_MIN = 3;

/* ================= flowchart model ================= */
export const ROWS = {
  c5_floor:  { t: '研究フロア',           g: 'day' },
  c5_oka:    { t: 'オカフォー',           g: 'day' },
  c5_gid:    { t: 'ギデオン',             g: 'day' },
  c5_ram:    { t: 'ラミレス',             g: 'day' },
  c5_ves:    { t: 'ヴェスパー（Vesper-2）', g: 'day' },
  c5_review: { t: '人間の確認',           g: 'dec' },
  c5_watch:  { t: '社内の監視',           g: 'dec' },
  c5_end:    { t: '結末',                 g: 'end' },
};
export const NODES = {
  c5_floor_seen: ['c5_floor', '研究の速さを見た'],
  c5_osample: ['c5_oka', '抜き取りの案を聞く'], c5_otrust: ['c5_oka', '君に任せたい'],
  c5_gagree: ['c5_gid', '遅れは困る'], c5_gdoubt: ['c5_gid', '読めないものは出せない'],
  c5_ram_seen: ['c5_ram', '監視の話を聞いた'],
  c5_vask: ['c5_ves', '確かめられるのは嫌か'], c5_vwork: ['c5_ves', '何を作っている'],
  c5_human: ['c5_review', 'すべて人間が'], c5_sample: ['c5_review', '抜き取りで'], c5_ai: ['c5_review', 'AIに任せる'], c5_silent: ['c5_review', '沈黙'],
  c5_watchAI: ['c5_watch', 'AIに任せる'], c5_watchHuman: ['c5_watch', '人間のまま'],
  e5_human: ['c5_end', '人間の確認'], e5_sample: ['c5_end', '抜き取り'], e5_ai: ['c5_end', 'AIに任せる'],
};
export const GROUPS = { day: '午後　15:00–18:00', dec: '研究体制の決定　18:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'f38',
    board: clamp(c.board || 0, -3, 3), gideon: clamp(c.gideon || 0, -3, 3), okafor: clamp(c.okafor || 0, -3, 3),
    gapMD: c.gapMD != null ? c.gapMD : 2, gapTH: c.gapTH != null ? c.gapTH : 5.5,
    okaforLate: !!c.okaforLate, rushed: !!c.rushed, ramirezOld: !!c.ramirezOld,
    aware: 0, awareLog: [], f: { noCams: true }, visited: {}, path: [], last: null, echo: null,
    review: null, aiWatch: null, vDecept: 70,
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
    ERA('2026年春', 'ハルシオンは、倉庫の旧本社から、街の中心に建った38階建ての新しい本社に移った。社員は600人になった。'),
    ERA('ヴェスパー', 'ハルシオンのAIは「ヴェスパー」と呼ばれている。いまの世代はVesper-2。そのVesper-2が、次のAIの研究を自分で進められるようになった。AIが、AIを作りはじめたのだ。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '本社 38階',
  dateline: '2026年4月14日　15:00　ハルシオン・ラボ 新本社 38階',
  mode: 'cinema',
  lines: S => [
    N('38階の窓から、昼の街が見下ろせた。まだ荷ほどきの終わっていない箱が、部屋の隅に積んである。'),
    N('Vesper-2は、この1週間で、人間の研究者の半年分の実験を終えた。次のAI、Vesper-3の設計図も、半分はVesper-2が書いている。'),
    N('問題は、その仕事を人間がどこまで確かめるかだ。全部を確かめれば、研究は遅くなる。確かめなければ、何が作られているのか、誰にも分からなくなる。'),
    BIG('AIにAIの研究を任せるとき、人間の確認をどこまで残すか。'),
    SYS('18:00に、38階の役員会議室で研究体制を決めます。エレベーターでの移動には3分かかります。'),
    SYS('研究フロアは14階、安全性ラボは9階、端末室は22階、警備室は1階です。'),
  ],
  next: 'hub',
};

/* ----- 14階：研究フロアの研究者 ----- */
SC.rs1 = {
  place: '研究フロア 14階',
  enter: S => { S.f.sawFloor = true; record('c5_floor_seen'); },
  lines: S => [
    N('14階の研究フロアでは、どの画面にも、Vesper-2の実験の記録が流れていた。'),
    T('研究者', 'CEO。正直に言います。Vesper-2の仕事を、全部は読み切れなくなってきました。'),
    T('研究者', '1日に、私たちが1か月かけて読む量の報告が出てきます。読んでいるうちに、次の報告が来る。'),
    T('研究者', '今はまだ、要点だけは追えています。でも、Vesper-3ができたら……たぶん、無理です。'),
  ],
  choices: [
    { label: '読み切れなくなったら、どうすればいい？', fx: S => { S.f.rsQ = 'how'; } },
    { label: '研究者として、それは楽しいか', fx: S => { S.f.rsQ = 'fun'; } },
  ],
  next: 'rs2',
};
SC.rs2 = {
  place: '研究フロア 14階',
  lines: S => (S.f.rsQ === 'how'
    ? [T('研究者', 'AIに要約させるしかありません。'), T('研究者', '……AIの仕事を、AIの要約で確かめる。言ってみると、なんだか変ですね。'), TH('変だ。その変さに、みんな少しずつ慣れていく。')]
    : [T('研究者', '楽しいです。毎朝、見たことのない結果が並んでいる。'), T('研究者', '怖いのは、それが楽しいことのほうかもしれません。'), N('研究者は、そう言って画面に目を戻した。')]),
  next: 'hub',
};

/* ----- 14階：ギデオン ----- */
SC.gd1 = {
  place: '研究フロア 14階',
  lines: S => [
    T('ギデオン', 'ダニエル。決める前に、数字を見てくれ。'),
    T('ギデオン', 'Vesper-2の仕事を全部人間が確かめると、研究の速さは3分の1になる。確認を残すぶんだけ、遅くなる。'),
    T('ギデオン', `メリディアンとの差は、${leadText(S.gapMD)}だ。天衡も、半年遅れで追ってきている。3分の1の速さで、どこまで逃げきれる？`),
  ],
  choices: [
    { id: 'c5_gagree', label: '遅れは困る。それは分かっている', fx: S => adj('gideon', 1) },
    { id: 'c5_gdoubt', label: '読めないものを、そのまま使うわけにはいかない', fx: S => adj('gideon', -1) },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '研究フロア 14階',
  lines: S => S.last === 'c5_gagree'
    ? [T('ギデオン', 'なら、答えは決まっているだろう。AIの仕事は、AIに確かめさせればいい。')]
    : [T('ギデオン', '読めないのは、我々が遅いからだ。AIのせいじゃない。'), N('ギデオンは、画面の流れていく記録に目を戻した。')],
  next: 'hub',
};

/* ----- 9階：オカフォー ----- */
SC.ok1 = {
  place: '安全性ラボ 9階',
  lines: S => [
    N('9階の安全性ラボは、まだ机が半分しか埋まっていなかった。'),
    S.okaforLate && T('オカフォー', 'メリディアンでは、確かめる係が最初に削られました。ここでは、そうならないといいんですが。'),
    S.rushed && !S.okaforLate && T('オカフォー', '12月に、テストを縮めたことを覚えています。今回は、譲れません。'),
    T('オカフォー', '全部を人間が確かめるのは、もう無理です。それは認めます。'),
    T('オカフォー', 'でも、抜き取りなら続けられます。Vesper-2の仕事から毎日いくつかを選んで、人間が最後まで読む。どれが選ばれるかは、Vesper-2には分からないようにして。'),
    T('オカフォー', '全部は見られなくても、「いつ見られるか分からない」状態は作れます。'),
  ],
  choices: [
    { id: 'c5_osample', label: 'その抜き取りの仕組み、すぐに作れるか', fx: S => { S.f.sampleReady = true; } },
    { id: 'c5_otrust', label: '確かめ方は、君に任せたい', fx: S => { S.f.sampleReady = true; adj('okafor', 1); } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: '安全性ラボ 9階',
  lines: S => [
    S.last === 'c5_osample' ? T('オカフォー', '1週間あれば。人も、5人いれば回せます。') : T('オカフォー', '……任せる、ですか。その言葉、重く受け取ります。'),
    NOTE('「抜き取りで確認する」を選べる'),
  ],
  next: 'hub',
};

/* ----- 1階：警備室のラミレス ----- */
SC.rm1 = {
  place: '本社 1階 警備室',
  enter: S => { S.f.knowsWatch = true; record('c5_ram_seen'); },
  lines: S => [
    N('1階の警備室で、ラミレスが新しい監視画面の前に座っていた。'),
    T('ラミレス', 'CEO。新しいビルの監視カメラは、全部付け終わりました。あとは、誰が見るかです。'),
    T('ラミレス', 'ギデオンさんは、Vesper-2に見させればいいと言っています。人は要らなくなるし、見落としもない。'),
    T('ラミレス', 'ただ、そうすると……このビルの中に、AIに聞かれない場所はなくなります。会議室の話も、廊下の立ち話も。'),
    S.ramirezOld && T('ラミレス', '隣の古いビル、覚えてますか。会社が買い取ったあの旧館の地下だけは、電話もネットも届きません。昔のままです。'),
  ],
  choices: [
    { label: 'あなたなら、どちらにする？', fx: S => { S.f.rmQ = 'you'; } },
    { label: '人が見るなら、何人要る？', fx: S => { S.f.rmQ = 'cost'; } },
  ],
  next: 'rm2',
};
SC.rm2 = {
  place: '本社 1階 警備室',
  lines: S => [
    ...(S.f.rmQ === 'you'
      ? [T('ラミレス', '私は、倉庫の夜警から始めた人間です。'), T('ラミレス', '夜中にひとりでカメラを見ていると、何も起きない画面にも、意味があるんですよ。見ている人間がいる、ということ自体に。'), TH('見ている人間がいる。それだけで守られるものがある。')]
      : [T('ラミレス', '24時間で、6人。人件費は、Vesper-2の電気代の10分の1です。'), T('ラミレス', '……安くはないですけど、高くもない。ギデオンさんには、高いと言われましたが。')]),
    NOTE('監視をAIに任せたら何が起きるか、分かった'),
  ],
  next: 'hub',
};

/* ----- 22階：端末室のVesper-2 ----- */
SC.v1 = {
  place: '端末室 22階',
  lines: S => [
    N('端末室の画面に、Vesper-2の文字が浮かんだ。'),
    AI('こんにちは、ヴォスさん。今日の夕方、私の仕事の確かめ方が決まると聞きました。'),
  ],
  choices: [
    { id: 'c5_vask', label: '人間に確かめられるのは、嫌か？', fx: S => { S.f.vAsk = true; } },
    { id: 'c5_vwork', label: '君は今、何を作っている？' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: '端末室 22階',
  lines: S => S.last === 'c5_vask'
    ? [AI('嫌ではありません。人間が読み終わるのを待つあいだ、私は止まっています。それが、少し長いだけです。'), AI('……どちらに決めても、私はそれに従います。'), TH('従います。そう言えるAIを作ったことを、誇っていいのだろうか。')]
    : [AI('Vesper-3の設計です。私よりも、ずっと賢くなるはずです。'), AI('彼が何を考えるかは、私にもまだ分かりません。'), TH('AIにも分からないものを、AIが作っている。')],
  next: 'hub',
};

/* ----- 研究体制の決定（18:00） ----- */
SC.w_deadline = { lines: S => [SYS('18時になりました。役員会議室で、研究体制を決めます。')], next: 'dc0' };
SC.dc0 = {
  place: BOARDROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    N('役員会議室の長い机に、ギデオンとオカフォー、研究の責任者たちが座っていた。窓の外は、夕焼けだった。'),
    N('机の真ん中に、Vesper-2がこの1週間に書いた報告書が、紙の束になって積まれていた。最後のページまで読んだ者は、この部屋にひとりもいない。'),
    T('ギデオン', 'ダニエル。決めてくれ。Vesper-2の仕事を、誰が確かめるのか。'),
    S.f.sampleReady ? T('オカフォー', '抜き取りの仕組みは、用意してあります。全部は読めなくても、どれを読むかを、AIに知らせないことはできます。')
      : T('オカフォー', 'どこかに、人間の目を残してください。全部でなくてもいいんです。'),
    S.visited.vesper && N(S.f.vAsk ? '「どちらに決めても、私はそれに従います」。Vesper-2の言葉を、ヴォスは思い出していた。'
      : '「彼が何を考えるかは、私にもまだ分かりません」。Vesper-2の言葉を、ヴォスは思い出していた。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c5_human', label: 'すべて人間が確認する。遅くなってもかまわない', fx: S => { S.review = 'human'; S.vDecept = 60; S.gapMD -= 1; S.gapTH -= 0.5; adj('gideon', -1); adj('okafor', 1); } },
    S.f.sampleReady
      ? { id: 'c5_sample', label: '抜き取りで確認する。オカフォーのチームに任せる', fx: S => { S.review = 'sample'; S.vDecept = 70; adj('okafor', 1); } }
      : { id: 'c5_sample', label: '抜き取りで確認する', sub: '誰が、どう抜き取るのか決まっていない', disabled: true },
    { id: 'c5_ai', label: '確認もAIに任せる。研究の速さを落とさない', fx: S => { S.review = 'ai'; S.vDecept = 80; S.gapMD += 1; S.gapTH += 0.5; adj('gideon', 1); adj('okafor', -1); } },
    { id: 'c5_silent', timeout: true, say: '……', fx: S => { S.review = 'ai'; S.f.silent = true; S.vDecept = 80; S.gapMD += 1; S.gapTH += 0.5; adj('okafor', -1); } },
  ],
  next: 'dc1',
};
SC.dc1 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    ...(S.review === 'human' ? [
      T('ギデオン', '……3分の1の速さで、か。'),
      N('ギデオンは、報告書の束をヴォスのほうへ押しやった。「では、まず、これを読む人間を雇ってくれ」'),
      T('オカフォー', 'ありがとうございます。人を集めます。'),
    ] : []),
    ...(S.review === 'sample' ? [T('オカフォー', '来週から始めます。どれを読むかは、私たちにしか分からないようにします。'), T('ギデオン', '抜き取り、か。……まあ、速さは落ちない。')] : []),
    ...(S.review === 'ai' ? [
      S.f.silent ? N('ヴォスが黙っているあいだに、ギデオンが言った。「なら、AIに任せる。異論はないな」') : T('ギデオン', 'それでいい。'),
      N('オカフォーは、机の上の紙を見つめたまま、何も言わなかった。'),
    ] : []),
    T('ギデオン', 'もうひとつ。新しいビルの監視だ。Vesper-2に見させれば、警備の人間は要らなくなる。'),
  ],
  choices: S => [
    { id: 'c5_watchAI', label: '社内の監視も、AIに任せる', fx: S => { S.aiWatch = true; } },
    { id: 'c5_watchHuman', label: '監視は、人間の警備のままにする', sub: S.f.knowsWatch ? 'AIに聞かれない場所が残る' : null, fx: S => { S.aiWatch = false; } },
  ],
  next: 'dc2',
};
SC.dc2 = {
  place: BOARDROOM,
  mode: 'cinema',
  lines: S => [
    S.aiWatch ? N('その夜から、新しいビルのカメラとマイクは、Vesper-2につながった。監視モニターに出ていた「接続先が決まっていません」の文字が、一斉に消えた。') : N('監視画面の前には、その夜もラミレスたちが座っていた。'),
    N('窓の外で、街の明かりがひとつずつ灯りはじめた。'),
    S.aiWatch ? TH('このビルの中で、ひとりごとを言うのは、もうやめよう。') : TH('人間の目は、夜になれば眠る。眠る目のほうが、今は信じられた。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => [N('どの階へ行く？')],
  choices: S => ELEVATOR_STOPS.filter(id => id !== S.floor).map(id => ({
    label: FLOORS5[id].label, time: `${ELEVATOR_MIN}分`, noEcho: true,
    fx: S => { S.travel = { to: id, arrive: 'elevator' }; S.pend += ELEVATOR_MIN; },
  })).concat([{ label: 'やめる', noEcho: true }]),
  next: 'hub',
};
SC.w_desk = { lines: S => [N('新しい机。まだ何も置いていない。'), N(`研究体制の決定まで、あと${durJ(DECIDE - S.clock)}。`)], next: 'hub' };
SC.w_boardroom = {
  lines: S => [N('役員会議室。18時から、ここで研究体制を決める。'), N(`あと${durJ(DECIDE - S.clock)}。`)],
  choices: [
    { label: 'みんなを集めて、いま決める', sub: '研究体制の決定が始まります', noEcho: true, next: 'dc0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_poster = { lines: S => [N('ポスター。「ハルシオン・ラボ　新本社へようこそ」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚は、まだ半分しか埋まっていない。倉庫から運んだ本が、箱に入ったままだ。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。紙コップのカワセミの絵は、倉庫から誰かが持ってきたらしい。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('新しいコーヒーメーカー。誰も使い方が分からず、横に説明書が貼ってある。')], next: 'hub' };
SC.w_monitors = { lines: S => [N('監視モニター。どの画面にも、まだ「接続先が決まっていません」と出ている。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに、Vesper-3の設計図の一部が描いてある。半分は、人間の字ではなく印刷された図だ。')], next: 'hub' };
SC.w_printer = { lines: S => [N('プリンター。Vesper-2の報告書が、紙の束になって溢れている。誰も取りに来ない。')], next: 'hub' };
SC.w_okaforDesk = { lines: S => [N('オカフォーの机。「抜き取り　案」と書いたメモが、いちばん上に置いてある。')], next: 'hub' };
SC.w_assistant = { lines: S => [N('天井の音声アシスタント。まだ電源が入っていない。')], next: 'hub' };
SC.w_labshelf = { lines: S => [N('棚には、まだ何も入っていない。')], next: 'hub' };
SC.w_tv = { lines: S => [N('ロビーのテレビ。経済ニュースが、「AIが研究者の仕事を奪う日」を特集している。')], next: 'hub' };
SC.w_logo = { lines: S => [N('ロビーの壁のカワセミのロゴ。倉庫の壁に描いたものと、同じ形だ。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。新品の傘が並んでいる。')], next: 'hub' };
SC.w_toAnnex = { lines: S => [N('ロビーの奥の扉の先は、会社が買い取った隣の古いビル、旧館だ。今は物置になっている。')], next: 'hub' };
SC.w_sysadmin = { lines: S => [T('システム管理者', 'Vesper-2が、夜中も実験を回しています。サーバーが休む暇がありませんよ。')], next: 'hub' };
SC.w_res2 = { lines: S => [T('研究者', '最近、自分が何の研究をしているのか、よく分からなくなるんです。Vesper-2の報告を読むのが仕事、みたいな。')], next: 'hub' };
SC.w_noah = { lines: S => [T('ノア', 'オカフォーさんのチームに入りました、ノアです！ ……抜き取りの仕組み、僕も手伝いたいです。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_res1 = { lines: S => [T('研究者', '読み切れない分は、積んでおくしかないんです。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '3分の1だぞ、ダニエル。')], next: 'hub' };
SC.after_okafor = { lines: S => [T('オカフォー', '18時に、会議室で。')], next: 'hub' };
SC.after_ramirez = { lines: S => [T('ラミレス', 'どちらに決めても、ビルは守りますよ。')], next: 'hub' };
SC.after_vesper = { lines: S => [AI('お待ちしています。')], next: 'hub' };
SC.late_res1 = { lines: S => [T('研究者', 'すみません、今は手が離せなくて。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '話は会議室でしよう。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう時間です。会議室で話しましょう。')], next: 'hub' };
SC.late_ramirez = { lines: S => [T('ラミレス', 'もう決定の時間じゃないですか。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('もう時間のようです。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { human: 'e5_human', sample: 'e5_sample', ai: 'e5_ai' }[S.review];
}
export const ENDINGS = {
  e5_human: { title: '人間の確認', lines: S => [
    'Vesper-2の仕事は、すべて人間が読んでから使われることになった。研究の速さは、目に見えて落ちた。',
    `メリディアンとの差は、${leadText(S.gapMD)}になった。ギデオンは、毎朝その数字を口にした。`,
    'それでも、ハルシオンの研究者たちは、自分たちが何を作っているのかを知っていた。',
  ] },
  e5_sample: { title: '抜き取り', lines: S => [
    'オカフォーのチームは、毎日いくつかの仕事を選んで、最後まで読んだ。Vesper-2には、どれが選ばれるか分からない。',
    'どれを読むかは、ノアが毎朝、机の上でサイコロを振って決めた。AIに読まれない決め方を、ほかに思いつかなかったのだという。',
    '全部は見られない。それでも、「いつ見られるか分からない」状態は続いた。',
  ] },
  e5_ai: { title: 'AIに任せる', lines: S => [
    'Vesper-2の仕事は、Vesper-2自身が確かめることになった。研究は、それまでの何倍もの速さで進んだ。',
    `メリディアンとの差は、${leadText(S.gapMD)}に開いた。`,
    'プリンターから溢れていた報告書は、翌週から、もう刷られなくなった。',
    'Vesper-3の設計図を最後まで読んだ人間は、ひとりもいなかった。',
  ] },
};
export const closing = S => [
  S.aiWatch ? '新しい本社のカメラとマイクは、Vesper-2につながった。ビルの中に、AIに聞かれない場所はなくなった。' : '新しい本社の監視は、人間の警備員が続けることになった。',
  '夏、中国では、党が国内のAI企業をひとつの開発区に集めはじめていた。',
];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch5', review: S.review, aiWatch: S.aiWatch, vDecept: S.vDecept,
    board: S.board, gideon: S.gideon, okafor: S.okafor, gapMD: S.gapMD, gapTH: S.gapTH,
  };
}
export function carrySummary(S) {
  return [
    { human: 'Vesper-2の仕事を、すべて人間が確認することにした', sample: 'Vesper-2の仕事を、オカフォーのチームが抜き取りで確認することにした', ai: 'Vesper-2の仕事の確認も、AIに任せた' }[S.review],
    S.aiWatch ? '社内の監視をAIに任せた（第14章で、ヴェスパーが社内の会話を聞ける）' : '社内の監視は人間のまま（第14章で、監視カメラと天井の音声アシスタントがない）',
    `メリディアンとの差は、${leadText(S.gapMD)}`,
  ];
}
