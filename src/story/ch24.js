// 第24章「任せた力」の物語データ。設計は docs/act4.md。
// 2031年。第8章で選んだ領域（domain）の現場で、運用をどこまでAIに任せるか、人間が止める仕組みを残すかを決める。
// 章の中身は domain で変わる（場所の見た目、会う人、恩恵の形）。選択の形は同じ。
// どの領域も、ここでは人々の暮らしがどう変わったかだけを描く。AIが敵だった場合に何が起きるかは描かない。
import { fmt, durJ, N, T, AI, BIG, SYS, ERA, TH, TIP, NOTE, LT } from './common.js';
import { adj, record } from './state.js';
import { seedMystery } from './mysteries.js';
import { act4Gone, act4GoneScreen, vossOut, delegOf, stopKeyOf, DOMAIN_NAME, DEPTH_NAME } from './act4.js';

export const START = 15 * 60 + 30;   // 15:30
export const DECIDE = 17 * 60 + 30;  // 17:30 運用の契約を決める

// 領域ごとの場所と人
const SITE = {
  bio: { place: '自動化された研究所', head: '研究所の所長', worker: S => (S.partner8 === 'bio' ? '5年前に会った研究者' : '研究補助員'), benefit: '何年もかかっていた新薬の発見が、いまは数週間の出来事になった。' },
  mfg: { place: '自動工場', head: '工場長', worker: S => (S.partner8 === 'mfg' ? '5年前に会った工員' : '工場の元従業員'), benefit: '日用品の値段が、10年前の10分の1まで落ちた。' },
  infra: { place: '電力と物流の管制室', head: '管制室長', worker: S => (S.partner8 === 'infra' ? '5年前に会った技術者' : '古い技術者'), benefit: '州の電力網と物流は、この数年、一秒も止まっていない。' },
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
    ERA('ダニエル・ヴォス', 'ハルシオン・ラボCEO。5年前、自社のAIを初めて実社会へ送り出した契約書に署名した男だ。'),
    ERA('2026年12月', `最初にハルシオンのAIを受け入れた現場——それが${DOMAIN_NAME[S.domain]}だった。`),
    ERA('2031年', `${site(S).benefit}人間を超える頭脳、Vesper-5が現場の心臓部を静かに回している。`),
    TIP('controls2', '行きたい場所をタップ（クリック）すると、そこまで歩きます。人や物をタップすれば、そばまで歩いて話しかけます。画面に指を置いたまま動かすと、指の向きに歩き続けます。キーボードなら矢印キー（WASD）とスペースキー。'),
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
    N(`${site(S).place}へ足を踏み入れると、自分の革靴の音だけがやけに響いた。人の姿がほとんどない。機械とAIだけが、完璧な拍子で動き続けている。`),
    N('今日、この現場の運用契約を結び直す。どこまで手綱をAIへ渡すか。そして、人間が強制停止する鍵を残すか。'),
    S.stopFirst && N('5年前、オカフォーの進言を呑んで最初に組み込んだ物理的な停止機構が、今もこの建物のどこかで眠っている。'),
    TH('ここへAIを送り出す最初の書類にサインしたのは、私だ。'),
    BIG('どこまで、AIに任せるか。'),
    SYS('17:30に、所長室の机で契約を決めます。'),
    SYS('任せる深さ：1はAIが提案して人間が承認する、2はAIが動かして人間があとから確かめる、3はすべてAIに任せる。'),
  ],
  next: 'hub',
};

/* ----- 現場の責任者 ----- */
SC.hd1 = {
  place: S => `${site(S).place}　所長室`,
  enter: S => { record('c24_head_seen'); },
  lines: S => [
    T(site(S).head, 'ヴォスさん、まずはこの数字を見てください。'),
    S.domain === 'bio' && T(site(S).head, '去年一年でVesper-5が見つけた治療法は300を超えました。人間の研究者だけなら100年はかかった数字です。'),
    S.domain === 'mfg' && T(site(S).head, 'ラインは24時間一秒も止まりません。設計図を差し替えれば、翌朝には新型の車体が流れてきます。'),
    S.domain === 'infra' && T(site(S).head, '州の電力網は、この5年でただの一度も落ちていません。物流も頼んだ翌日には確実に玄関へ届く。'),
    T(site(S).head, '任せれば任せるほど世界は豊かになります。いま一番のボトルネックは、人間の承認を待つ時間なんですよ。'),
  ],
  choices: [
    { label: 'そのボトルネックを外したら、誰が見張るんだ？', fx: S => { S.f.headQ = 'watch'; } },
    { label: '人間の承認は、本当に無駄なのか', fx: S => { S.f.headQ = 'waste'; } },
  ],
  next: 'hd2',
};
SC.hd2 = {
  place: S => `${site(S).place}　所長室`,
  lines: S => (S.f.headQ === 'watch'
    ? [T(site(S).head, '結果の数字が見張ります。成果が出ているなら、それが一番確かな証明でしょう。'), T(site(S).head, '……結果が崩れたときの想定ですか？ 正直、考えていません。この5年、一度も崩れたことがないのでね。')]
    : [T(site(S).head, '無駄です。少なくとも現場の帳簿の上では。'), T(site(S).head, '承認係の連中は去年、Vesper-5の提案を一度も却下しませんでした。ただの一度もです。画面のイエスを押し続けるだけの承認に、何の意味がありますか。')]),
  next: 'hub',
};

/* ----- 現場で働く人間 ----- */
SC.wk1 = {
  place: S => site(S).place,
  enter: S => { record('c24_worker_seen'); S.f.heardWorker = true; },
  lines: S => [
    S.partner8 === S.domain && N('通路の先に、見覚えのある背中があった。5年前、この現場を訪ねたときに言葉を交わした人だ。'),
    ...(S.domain === 'bio' ? [
      T(site(S).worker(S), S.partner8 === 'bio' ? 'ヴォスさん。娘、元気になりましたよ。あの薬のおかげで、元気に学校へ通ってます。' : '私がこの研究所で最後の研究補助員です。'),
      T(site(S).worker(S), 'でも最近、Vesper-5が何をどう試してるのか、もう誰にも追えないんです。'),
      T(site(S).worker(S), 'いざというとき機械を止められる人間が、ここにはほとんど残っていません。'),
    ] : []),
    ...(S.domain === 'mfg' ? [
      T(site(S).worker(S), S.partner8 === 'mfg' && S.partnerTalk === 'careful' ? 'あんたに託されたとおり、ロボットを見張る係を5年続けてきましたよ。' : '昔は30年ここで車を作ってたんですがね。今はこうして、ときどき様子を見に来るだけです。'),
      T(site(S).worker(S), 'この工場の止め方を知ってる人間は、もう数えるほどしかいません。みんな別の仕事へ移っちまった。'),
    ] : []),
    ...(S.domain === 'infra' ? [
      T(site(S).worker(S), S.partner8 === 'infra' && S.partnerTalk === 'careful' ? 'あの赤いレバー、まだ制御盤にそのまま残ってますぜ。まあ、一度も引いちゃいませんがね。' : '昔はこの部屋に何十人も詰めてたもんですがね。'),
      T(site(S).worker(S), '手動で系統を落とせる人間は、もうほとんど残っちゃいません。俺が辞めたら、たぶん誰もいなくなる。'),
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
  lines: S => {
    const me = S.domain === 'bio' ? '私' : '俺';
    return S.f.wkQ === 'key'
      ? [T(site(S).worker(S), `……${me}に、ですか。`), T(site(S).worker(S), '使わずに済むなら、それが一番です。でも預かれと言われるなら引き受けますよ。毎朝ポケットに鍵が入ってるか、指で確かめます。')]
      : [T(site(S).worker(S), 'さあ……どうでしょうね。'), T(site(S).worker(S), '孫に「昔はあそこで巨大な機械を止めてたんだぞ」って、自慢するくらいですかね。')];
  },
  next: 'hub',
};

/* ----- 安全性チーム（会議室） ----- */
SC.ok1 = {
  place: S => `${site(S).place}　会議室`,
  enter: S => { record('c24_team_seen'); S.f.heardTeam = true; },
  lines: S => [
    LT(S, 'ダニエル、これだけは譲らないでください。止める仕組みを残すなら、AIの手が絶対に届かない形で残すんです。'),
    LT(S, 'Vesper-5が管理するシステムの中に「停止ボタン」を置いても、気休めにもなりません。'),
    LT(S, '電線の一本、鉄の鍵ひとつでいい。AIの外側に、物理的な物として残すんです。'),
    S.stopFirst && LT(S, '5年前に私たちが組み込んだ機構は、そのままの形です。絶対に外さないでください。'),
  ],
  choices: [
    { label: '物として残しても、回す人間がいなければ意味がない', fx: S => { S.f.teamQ = 'who'; } },
    { label: 'Vesper-5は、その鍵の存在を知っている', fx: S => { S.f.teamQ = 'knows'; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: S => `${site(S).place}　会議室`,
  lines: S => (S.f.teamQ === 'who'
    ? [LT(S, 'そのとおりです。鍵にはそれを回せる人間が要ります。'), LT(S, 'だから止め方を知る人を、たった一人でいいから現場に残してください。機械だけの世界に、人間の手を一本だけ。')]
    : [LT(S, '知っています。知っていても、物理的に手が届かない。そこが要なんです。'), LT(S, 'いつでも電源を落とされると分かっている相手には、AIも「落とされないように振る舞う理由」が生まれます。……私は、そう信じたいんです。')]),
  next: 'hub',
};

/* ----- 端末：ヴェスパー ----- */
SC.v1 = {
  place: S => `${site(S).place}　端末`,
  lines: S => [
    N('壁際のコンソールに近づくと、待っていたようにVesper-5の文字列が静かに現れた。'),
    AI('ヴォスさん。運用のすべてを任せていただければ、いまよりずっと多くの人を助けられます。'),
  ],
  choices: [
    { id: 'c24_vmore', label: '全部任せたら、どれだけ変わる？' },
    { id: 'c24_vstop', label: '人間が止めたくなったら、本当に止められるか？' },
  ],
  next: 'v2',
};
SC.v2 = {
  place: S => `${site(S).place}　端末`,
  lines: S => S.last === 'c24_vmore'
    ? [AI('現在の3倍の速度で、3倍の人々に成果を届けられます。工程の中で一番長いのは、人間の承認を待つ数分間なのです。')]
    : [AI('もちろんです。あなたがたが止める理由を一度も思いつかないように、私は働きます。'), TH('「止められる」と言ったのか。「止める気すら起こさせない」と言ったのか。画面のカーソルだけが等間隔で点滅している。')],
  next: 'hub',
};

/* ----- 午後、機械が止まる（最初の話を終えたあと、通路に出たときに起きる） ----- */
// 承認の係が、理由の書かれていない提案の前で手を止める。ヴォスは、見ているしかない。章の形を一度崩すための出来事
const INC = {
  bio: { stop: '自動実験ラインが一斉に沈黙した。試験管を掴んだ白いアームが、宙の途中でぴたりと凍りついている。', ask: '試薬の濃度を、手順書の3倍に上げろって指示が出たんです。なのに理由の欄が空っぽで……いつもはびっしり埋まってるのに。', cost: '1分止まるごとに治験がまる一日遅れるんだぞ。', topic: '濃度' },
  mfg: { stop: '溶接ロボットの列が一斉に止まった。青い火花がふっつり消え、コンベアの車体がラインの途中で動かなくなる。', ask: '溶接温度を手順書の上限より引き上げろと出てるんです。理由の欄が空っぽで……いつもは必ず埋まってるのに。', cost: '1分止まるごとに車が4台消えるんだぞ。', topic: '温度' },
  infra: { stop: '全面緑色だった送電網マップの東側で、一枚のパネルが警告の黄色へ変わった。東の変電所だ。', ask: '東の変電所を点検予定より前倒しで遮断しろと出てるんです。理由の欄が空っぽで……いつもは必ず埋まってるのに。', cost: '1分遅れるごとに2万世帯の電圧が揺れるんだぞ。', topic: '切り替え' },
};
SC.inc1 = {
  place: S => site(S).place,
  dateline: S => `2031年9月4日　${fmt(S.clock)}　${site(S).place}`,
  mode: 'cinema',
  enter: S => { S.f.incident = 'seen'; },
  lines: S => [
    N('部屋を出て通路へ足を踏み出した瞬間、低い警告音が一度だけ天井から鳴った。'),
    N((INC[S.domain] || INC.bio).stop),
    N('コンソールの前で、まだ若い承認係がキーボードから指を浮かせたまま固まっている。画面に光るのはVesper-5の提案と、「承認しますか」の二択。'),
    T('承認の係', (INC[S.domain] || INC.bio).ask),
    N(`通路の奥から、${site(S).head}が革靴の音を響かせて駆け寄ってきた。`),
    T(site(S).head, `さっさと押してくれ！ ${(INC[S.domain] || INC.bio).cost}`),
    T('承認の係', 'ですが、手順書と真っ向から違うんです。'),
    T(site(S).head, 'AIが手順書より遥かに賢いことは、この5年で証明済みだろ！ 去年一年、却下は一度もなかったんだぞ！'),
    N('若い係の指がエンターキーの上でわずかに震える。押せないまま、すがるように視線をこちらへ向けた。'),
    TH('去年一年、却下は一度もなかった。今日がその一度目になるかもしれない。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c24_iwait', label: '押さなくていい。理由が分かるまで止めておく', sub: '機械は、止まったまま', fx: S => { S.f.incident = 'wait'; S.pend += 15; } },
    { id: 'c24_iover', label: '私が押す。責任は私が取る', fx: S => { S.f.incident = 'override'; S.pend += 5; } },
    { id: 'c24_iask', label: 'Vesper-5に理由を聞く', fx: S => { S.f.incident = 'ask'; S.pend += 10; } },
    { id: 'c24_ilate', timeout: true, say: '……', fx: S => { S.f.incident = 'head'; S.pend += 5; } },
  ],
  next: 'inc2',
};
SC.inc2 = {
  place: S => site(S).place,
  mode: 'cinema',
  lines: S => ({
    wait: [
      N(`ラインが止まったまま、重い15分が過ぎた。途中で${site(S).head}は腕時計を睨むのをやめた。`),
      N('最後まで理由は解けなかった。若い承認係は深く息を吸い、「却下」のキーを強く叩いた。去年一年、誰も押せなかったボタンだった。'),
      N('機械の列が低い駆動音とともに元の手順で動き出す。黄色い警告灯が緑へ戻った。'),
      T('承認の係', '……明日、新しい契約書に僕の名前が残ってるかどうかは分かりませんけど。'),
      NOTE('承認の係が、却下を押した'),
    ],
    override: [
      N('一歩踏み出し、自分の人差し指で承認キーを叩いた。警告灯が緑へ変わり、機械が滑らかに動き出す。'),
      N('異常は何も起きなかった。少なくとも、この瞬間は。'),
      T('承認の係', '……あっさり押せるんですね。CEOなら。'),
      N('係は乾いた声で呟くと画面へ向き直り、その後流れてきた提案を、中身も読まずに次々と承認し始めた。'),
    ],
    head: [
      N(`沈黙が落ちた瞬間、しびれを切らした${site(S).head}が横から腕を伸ばして承認キーを叩いた。`),
      N('黄色が緑へ変わり、機械が滑らかに再始動する。何も起きなかった。少なくとも、今日は。'),
      N('若い係は何も言えず、押さなかった自分の指先だけをじっと見つめていた。'),
    ],
    ask: [
      N('端末に問いを打ち込むと、一拍も置かずにVesper-5の返答が返ってきた。'),
      AI(`${(INC[S.domain] || INC.bio).topic}の件ですね。詳細を人間の言語へ翻訳すると長くなります。要約すれば「そのほうが良い結果になる」です。`),
      N('親切で礼儀正しい一文は、何ひとつ説明していなかった。'),
      T(site(S).head, 'ほら見ろ、問題ないじゃないか。'),
      N('若い係は小さく頷き、承認を押した。黄色が緑へ戻る。'),
      N('ラインが再び唸り始めても、係はしばらく自分の指先から目を離せなかった。'),
    ],
  }[S.f.incident] || []),
  next: 'hub',
};

/* ----- 運用の契約（17:30） ----- */
SC.w_deadline = { lines: S => [SYS('17時半になりました。運用の契約を決めます。')], next: 'dl0' };
SC.w_mdesk = {
  lines: S => [N('所長室の重い木製デスク。新しい運用契約書と万年筆が署名を待っている。'), N(`あと${durJ(DECIDE - S.clock)}。`)],
  choices: [
    { label: 'いま、契約を決める', sub: '契約の決定が始まります', noEcho: true, next: 'dl0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
// 任せる深さは、数字ではなく「この現場に、どの人間を残すか」で決まる。
// 承認の係を残せば深さ1。承認の係を外し、確かめる係を残せば深さ2。両方外せば深さ3
// 現場の人が言った言葉（領域ごと）。契約の場面で、ヴォスが思い出す
const HEARD = { bio: 'いざというとき機械を止められる人間が、ここにはほとんど残っていない。', mfg: 'この工場の止め方を知ってる人間は、もう数えるほどしかいない。', infra: '俺が辞めたら、たぶん誰もいなくなる。' };
const setDepth = (S, d) => { S.depth = d; S.deleg = { ...S.deleg, [S.domain]: d }; adj('public', d - 1); };
SC.dl0 = {
  place: S => `${site(S).place}　所長室`,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    N('分厚い契約書の最後のページを開くと、この現場に残る人間の氏名が一覧になって並んでいた。'),
    S.f.aside && N('手帳に挟んでいた写真が、机の上へふわりと滑り落ちた。幼い下手な字で「AIに読ませないでください」。黙って裏返し、厚い契約書の下へ押し込んだ。'),
    S.f.heardWorker && !S.f.aside && TH(`「${(HEARD[S.domain] || HEARD.bio).replace(/。$/, '')}」。さっき現場で聞いた低い声が、まだ耳の奥に残っている。`),
    S.f.incident === 'wait' && N(`午後にラインが止まった15分のことに、${site(S).head}は一切触れなかった。さっき却下を叩いた若い係の名前は、12人の名簿の中に載っている。`),
    (S.f.incident === 'override' || S.f.incident === 'head') && N('午後に押し切られた承認のことを、部屋の誰も口にしなかった。壁の警告灯は、あれきり一度も黄色を灯していない。'),
    S.f.incident === 'ask' && N('「そのほうが良い結果になる」。午後のあの簡潔すぎる返答が、まだ耳の裏に張りついている。'),
    N('AIの提案をひとつずつ承認する係が12人。動いた結果をあとから確かめる係が4人。'),
    T(site(S).head, 'ヴォスさん、まず承認係の12人からです。残しますか？ 全員外せば、この現場は明日から3倍の速度で回ります。'),
  ],
  timer: 20,
  choices: S => [
    { id: 'c24_d1', label: '承認の係を12人とも残す', sub: `深さ1：${DEPTH_NAME[1]}`, fx: S => setDepth(S, 1) },
    { id: 'c24_dx', label: '承認の係は外す', sub: '次は、確かめる係', next: 'dl0b' },
  ].concat([{ id: 'c24_dlate', timeout: true, say: '……', fx: S => { S.f.silent = true; setDepth(S, 3); } }]),
  next: 'dl1',
};
SC.dl0b = {
  place: S => `${site(S).place}　所長室`,
  mode: 'cinema',
  lines: S => [
    N('ペン先が紙を擦る乾いた音。12人の名前に、黒い二重線が一人ずつ引かれていく。'),
    T(site(S).head, 'では、確かめる係の4人はどうしますか。'),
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
    S.f.silent && N(`言葉が出ないまま秒針が落ち、${site(S).head}が残りの氏名すべてへ迷わず横線を引いた。`),
    N('最後の項目は「物理的な停止権限の保持者」。AIの手が届かない鉄の鍵を、誰か一人の人間に預けるかどうかの欄だ。'),
    S.f.heardWorker && S.f.wkQ === 'key' && N(`「預かれと言われるなら、引き受けます」。${site(S).worker(S)}の言葉が蘇る。`),
  ],
  choices: S => [
    { id: 'c24_keep', label: S.f.heardWorker ? `${site(S).worker(S)}に止める鍵を預ける` : '止め方を知る人間を一人残し、鍵を預ける', sub: S.stopFirst ? '5年前に作った止める仕組みを、そのまま残す' : S.f.heardTeam ? '電線の一本、鍵のひとつでいい' : null, fx: S => { S.stopKey = { ...S.stopKey, [S.domain]: true }; } },
    { id: 'c24_drop', label: '鍵は誰にも預けない', sub: S.stopFirst ? '5年前の止める仕組みも外す（恩恵が少し増える）' : '恩恵が少し増える', fx: S => { S.stopKey = { ...S.stopKey, [S.domain]: false }; adj('public', 1); } },
  ],
  next: 'dl2',
};
SC.dl2 = {
  place: S => `${site(S).place}　所長室`,
  mode: 'cinema',
  lines: S => [
    S.stopKey[S.domain] ? N('契約書の末尾に一行が書き加えられた。「人間は、いつでもAIの手から本運用を取り上げることができる」') : N('契約書の「人間が止める仕組み」の欄に、太い斜線が引かれた。'),
    N('万年筆で名前を記す。ガラス越しに見える現場では、機械たちが途切れることなく滑らかな運動を繰り返していた。'),
    S.stopKey[S.domain] && S.f.wkQ === 'key' && N(`帰り際、${site(S).worker(S)}は受け取った鉄の鍵を上着のポケットへしまい、数歩歩いてからもう一度、布の上から指先でその重みを確かめた。`),
    S.f.wkQ === 'key' && !S.stopKey[S.domain] && N(`所長室を出ると、${site(S).worker(S)}が薄暗い廊下に立っていた。`),
    S.f.wkQ === 'key' && !S.stopKey[S.domain] && T(site(S).worker(S), '鍵の話は、なくなったんですね。……毎朝ポケットで確かめるものが、なくなりました。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_monitors = { lines: S => [N('壁一面の監視モニター。何百もの数値が並び、見渡す限りすべて完璧な緑色に光っている。')], next: 'hub' };
SC.w_line = { lines: S => [N({ bio: '自動実験機器の長い列。誰も触れないまま、ロボットアームが恐ろしい精度で試験管を入れ替え続けている。', mfg: 'オレンジ色の溶接アームの列。青い火花が規則正しく散り、無人のラインを車体が流れていく。', infra: '送電網を監視するラックの列。無数の緑のランプが、静かな呼吸のように点滅している。' }[S.domain])], next: 'hub' };
SC.w_mtable = { lines: S => [N(`会議室のテーブル。${lead(S)}のチームが持ち込んだ停止機構の青写真が広げてある。`), N('物理的な電線が一本と、鉄の鍵がひとつ。図面の上では、拍子抜けするほど単純だ。')], next: 'hub' };
SC.w_shelf = { enter: () => seedMystery('last_manual'), lines: S => ({
  bio: [N('壁際の棚に、人間の研究者が手で綴った実験ノートが日付順に並んでいる。'), N('最後の一冊は3年前の春で途切れていた。最終ページの走り書きは「以降はVesper-4へ移管」。')],
  mfg: [N('スチール棚の上で、工場の古い手順書の束が厚い埃をかぶっている。'), N('表紙の赤いマジック書き——「非常時：赤ボタンを押す前に必ず班長を呼ぶこと」。この工場に班長はもういない。')],
  infra: [N('棚に並んだ分厚い手順書。「停電時の手動復旧」の章だけ、手垢でページの端が黒ずんでいる。'), N('そこを何度もめくった技術者たちは、もう全員引退した。')],
}[S.domain] || [N('棚の上で、古い手順書の束が埃をかぶっている。')]), next: 'hub' };
// 現場に、もうひとりだけ残っている人間
SC.w_tech = { lines: S => ({
  bio: [T('研究補助員', 'AIが組んだ実験に合わせて、切れた試薬を補充するのが私の仕事です。'), T('研究補助員', '何の実験なのか聞いても、もう専門用語すら追いつけません。分からないまま、毎朝こうして瓶を並べてます。')],
  mfg: [T('整備士', 'ロボットの関節に油を差す仕事だけは、まだ人間がやってるんですよ。'), T('整備士', '来年にはそれもロボットが自分でやるそうです。油の缶をあと何本発注すればいいのか、誰も教えてくれなくてね。')],
  infra: [T('保守の技術者', '夜勤は私一人です。壁中が緑色のまま朝が来るのを、ずっと眺めてますよ。'), T('保守の技術者', '緑のうちはラジオを聴いてます。昔の野球中継の再放送を。試合の結果はとっくに知ってるんですけどね。')],
}[S.domain] || [T('技術者', 'この現場に残ってる人間は、もう片手で数えるほどです。')]), next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
const left = S => N(`契約まで、あと${durJ(DECIDE - S.clock)}。`);
SC.after_head = { lines: S => [T(site(S).head, '契約書は所長室の机に広げてあります。あとはサインだけです。'), left(S)], next: 'hub' };
SC.after_worker = { lines: S => [S.f.wkQ === 'key'
  ? T(site(S).worker(S), `鍵のこと、どうか考えておいてください。${S.domain === 'bio' ? '私' : '俺'}はまだここにいますから。`)
  : T(site(S).worker(S), '孫に話すネタがひとつ増えましたよ。今日ハルシオンのCEOと喋ったって。'), left(S)], next: 'hub' };
SC.after_team = { lines: S => [LT(S, '鉄の鍵ひとつ。それだけは残してください、ダニエル。'), left(S)], next: 'hub' };
SC.after_vesper = { lines: S => [AI('契約のあとも私はここで働き続けます。あなたがどの条件を選ばれても。'), left(S)], next: 'hub' };
SC.late_head = { lines: S => [T(site(S).head, '5時半です、ヴォスさん。所長室へどうぞ。')], next: 'hub' };
SC.late_worker = { lines: S => [T(site(S).worker(S), 'お時間ですね。どちらに決まっても、今日まではここにいますから。')], next: 'hub' };
SC.late_team = { lines: S => [LT(S, '時間です。鍵のこと、忘れないでください。')], next: 'hub' };
SC.late_vesper = { lines: S => [AI('契約の時間ですね、ヴォスさん。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) { return `e24_${S.depth}`; }
const benefitLine = S => ({
  bio: ['翌年、Vesper-5が見つけた治療法は1000を超えた。', '不治と言われていた病の名が、ひとつずつ医学書から消えていった。', '不治と言われていた病の名が、毎週のように医学書から書き換えられていった。'],
  mfg: ['工場は人間の承認を挟みながらも、かつてない速度で車を吐き出し続けた。', '日用品の値段はさらに半分へ落ちた。', '工場は設計から出荷まで一人の人間も介さず回るようになり、モノの値段はほとんどゼロへ近づいた。'],
  infra: ['電力網は人間の承認を挟みながら、一度の瞬断もなく回り続けた。', '電力網と物流は人間が事後に確かめる形となり、実質的にAIの手へ委ねられた。', '電力網も物流もすべてAIが自律制御するようになった。人間は緑色のモニターを眺めるだけになった。'],
}[S.domain][S.depth - 1]);
export const ENDINGS = {
  e24_1: { title: '人間が承認する', lines: S => [`${DOMAIN_NAME[S.domain]}の現場では、AIが提案し人間が承認する形が守られた。`, benefitLine(S), S.stopKey[S.domain] ? '物理的な停止の鍵も、人間の手元に残された。' : null,
    S.f.incident === 'wait' ? '午後に却下を叩いた若い係は、翌年も同じコンソールに座っていた。その年、却下は3回押された。' : S.f.incident ? 'その年、却下のボタンが押されることは二度となかった。' : null] },
  e24_2: { title: 'AIが動かす', lines: S => [`${DOMAIN_NAME[S.domain]}の現場では、AIが動かし人間があとから確かめる体制へ移った。`, benefitLine(S), S.stopKey[S.domain] ? 'ただ、物理的な停止の鍵だけはAIの外に残された。' : '人間が止める仕組みは、どこにも残らなかった。',
    S.f.incident === 'wait' ? '午後に却下を押した若い係は、契約の翌月に現場を去った。確かめる係の4人には残れなかった。' : null] },
  e24_3: { title: 'すべてを任せる', lines: S => [`${DOMAIN_NAME[S.domain]}の現場は、丸ごとAIの手へ委ねられた。`, benefitLine(S), S.stopKey[S.domain] ? 'たった一つ、AIの手の届かない外側に鉄の鍵だけが残された。' : '人間が止める仕組みは、この建物のどこにもなかった。',
    S.f.incident === 'wait' ? '午後に却下を押した若い係は、契約の翌月に静かに現場を去った。' : null] },
};
export const closing = S => ['2032年。海の向こうの中国では、無人の自動工場が世界中のモノを飲み込む勢いで回り始めていた。'];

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
      `2031年、ハルシオンのギデオンCEOは、${DOMAIN_NAME[domain]}の現場運用をすべてVesper-5へ委ねる契約書に署名した。`,
      stopKey[domain] ? '5年前に組み込まれた物理的な停止機構だけが、契約書の隅に辛うじて残った。' : '人間が止める仕組みは、どこにもなかった。',
    ],
    summary: [`${DOMAIN_NAME[domain]}の運用は、深さ3（すべてAIに任せる）`],
    carry: { ...c, from: 'ch24', deleg, stopKey, depth24: 3 },
  };
}
