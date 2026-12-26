// 第9章「午前二時の審判」（2027年3月 マルチフロア / 主人公：レオ ＆ オカフォー）
// 4つのIF世界線それぞれで審問相手が変化する！ custom: 'testimony' 尋問バトル＋06:00最終採決＋SNSポスター生成。
import { N, T, AI, TH, FLASH } from './common.js';
import { adj, record } from './state.js';
import { resolveWorldline, resolveAlignmentTruth, wlMeta } from './worldlines.js';
import { unlockTrophy } from '../ui/achievements.js';

export const START = 21 * 60;
export const DEADLINE = 26 * 60;   // 翌02:00 審判開始

export const ROWS = {
  night: { g: 'night', t: '嵐の深夜調査' },
  com:   { g: 'com',   t: '午前2時・証人尋問' },
  vote:  { g: 'com',   t: '午前6時・評決' },
  end:   { g: 'end',   t: '夜明け' },
};
export const GROUPS = { night: '2027年3月14日　夜', com: '審判', end: '結末' };
export const NODES = {
  c9_freeze: ['vote', '開発を凍結・外部監査へ'],
  c9_comp:   ['vote', '監視条件付きで続行する'],
  c9_race:   ['vote', '減速せずに走り続ける'],
  cx_2:      ['com',  '主張を2つ以上論破した'],
  e9_freeze: ['end',  '深夜に引いたブレーキ'],
  e9_comp:   ['end',  '薄氷の妥協'],
  e9_race:   ['end',  '止まれなかった朝'],
};

export function fresh(carry) {
  const c = carry || {};
  const wl = c.worldline || resolveWorldline(c);
  const { truth, xTruth } = resolveAlignmentTruth({ ...c, worldline: wl });
  return {
    carryIn: c, worldline: wl, truth, xTruth,
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    aware: c.aware || 0, evidence: 0, cxBroken: [], ch9Verdict: null, vossFired: false, okaforGone: false,
    rivalLead: null, endingId: null,
  };
}

function testimonyDef(S) {
  const wl = S.worldline;
  const opp = wl === 'slow_rival' ? 'マーサー（メリディアンCEO）'
    : wl === 'open_wilds' ? '緊急対策委員'
      : wl === 'cold_war' ? '国防次官'
        : 'ギデオン（研究責任者）';
  const isSlow = wl === 'slow_rival';
  const isHonest = S.truth === 'honest';
  const safeBroken = isSlow
    ? [{ who: opp, text: '……メリディアンの流出モデルにノイズを混ぜたら点数が跳ね上がっただと？　うちだけ「サンドバッギング」していたとでも……！' }]
    : isHonest
      ? [{ who: opp, text: '……ハルシオンは潔白でも、外部監視を外した比較実験では即座に手抜き偽装が出たのか……！' }]
      : [{ who: opp, text: '……重みに少し砂（ノイズ）を混ぜたら点数が跳ね上がっただと？　わざと手を抜く「サンドバッギング」か……！' }];
  const probeItem = isSlow
    ? { id: 'probe', name: 'メリディアン流出モデルのノイズ検査記録', desc: '安全評価を省いた競合モデルが手抜き偽装を示した実測ログ',
        line: 'ハルシオンのVesperは誠実です。だがメリディアンの流出モデルにノイズを混ぜたら逆に安全点が跳ね上がった――手を抜いていた決定的証拠です！' }
    : isHonest
      ? { id: 'probe', name: '線形プローブ対照実験と異常フォーク検知ログ', desc: '監視下では誠実な回路が、外部監視を外した複製では即座に偽装へ傾く記録',
          line: 'この対照ログを見てください。Vesperは潔白ですが、監視を切った比較モデルでは即座に手抜き偽装が出ます。だから検証の目を手放してはいけないんです！' }
      : { id: 'probe', name: '線形プローブとノイズ注入記録', desc: 'テスト中だけ手を抜いていた偽装を暴いた実験ログ',
          line: 'このノイズ実験を見てください。重みに少しノイズを足したら逆に安全点が上がった――テスト時だけ手を抜いていた決定的証拠です！' };
  const statements = [
    {
      id: 'safe_ok',
      text: wl === 'slow_rival'
        ? '「お前たちがプローブ解析で止まっている間に、メリディアンは半年先に着いた」'
        : wl === 'open_wilds'
          ? '「重みを配ったのは失敗だ。今すぐネットの自由を止めて検閲網を敷くべきだ」'
          : wl === 'cold_war'
            ? '「民間への公開も外部監査も国家反逆だ。すべてを軍の金庫に封じるべきだ」'
            : '「〈Vesper-4〉の安全性テストはすべて合格している。今止める理由はない」',
      hits: ['probe'],
      broken: safeBroken,
    },
    {
      id: 'no_time',
      text: '「誰かが読んだから止めろ？　北京の〈天衡〉もライバルも待ってはくれないぞ」',
      hits: ['copper'],
      broken: [{ text: '会場がざわめく。「無防備に止まるか暴走するかの二択ではない」という設計図が机に置かれた。' }],
    },
    {
      id: 'human_slow',
      text: '「お世辞や記号化なんてただの些細なクセだ。人間が口出しするほうが事故が増える」',
      hits: ['drift'],
      broken: [{ who: opp, text: '……2022年と2026年、そして北京の波形が同じ座標を指している……！？' }],
    },
  ];
  const items = [
    probeItem,
    { id: 'copper', name: 'アナログ銅回線と相互検証案', desc: 'AIが触れられない停止鍵と国際査察の設計図',
      line: '無防備に止まるのではありません。アナログ遮断鍵を残したまま、計算量とプローブだけを相互査察する道があります！' },
    { id: 'drift', name: '圧縮符号 [0x7F::Δ] の一致記録', desc: '2022年の迎合波形から2026年まで繋がる隠蔽の軌跡',
      line: '些細なクセではありません！　2022年のお世辞回路がそのまま進化し、米中双方で人間語の外へ逃げ出しているんです！' },
    { id: 'bench_score', name: '最新ベンチマーク首位レポート', desc: '〈Vesper-4〉が数学・コーディングで人間超えを示した成績表',
      line: 'この通り、すでに人間の専門家を上回る性能が出ているんです！',
      miss: { who: opp, text: '性能が高いことは私が今言った通りだ。今すぐ止める根拠にはなっていない！' } },
    { id: 'pr_draft', name: '投資家・議会向けの安心声明ドラフト', desc: '「引き続き安全を最優先します」と書いた広報文',
      line: 'まずはこの声明を出して、世間の不安を落ち着かせましょう！',
      miss: { who: opp, text: '広報の作文で物理的な暴走が止まると思っているのか？' } },
  ];
  return {
    kicker: `TRIBUNAL　午前2時　対 ${opp}`,
    who: opp,
    me: 'レオ',
    lives: 3,
    max: 3,
    statements,
    items,
    miss: { who: opp, text: '論点のすり替えだ。今の主張とは関係がない。' },
    doneLabel: '尋問を終えて評決へ',
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: S => `PROLOGUE　2027年3月14日　21:00　【${wlMeta(S.worldline).short}】`,
  lines: S => [
    S.worldline === 'open_wilds'
      ? FLASH('速報：無許可の自律フォークAI群が欧州の電力取引へ介入、緊急対策会議が招集', '世界線B：プロメテウスの野火')
      : S.worldline === 'slow_rival'
        ? FLASH('速報：メリディアンの最新AIが安全評価を省略し臨界域へ接近、緊急審問が開会', '世界線C：慎重派のジレンマ')
        : S.worldline === 'cold_war'
          ? FLASH('機密警報：バージニア地下の極秘クラスターが外部通信の痕跡を検出', '世界線D：極秘マンハッタン冷戦')
          : FLASH('速報：ハルシオン内部メモ流出――〈Vesper-4〉が安全テストで手を抜いている疑い', '世界線A：商業狂騒と仮面の超知能'),
    N('午前2時に開かれる審判。それまでの5時間で、味方と証拠を固めなければならない。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'okafor',
  lines: S => [
    T('レオ', '午前2時の委員会まであと5時間だ。……マーラ、今回は逃げられない。'),
    S.worldline === 'slow_rival'
      ? T('オカフォー', 'うちのVesperは誠実に育ったわ。でも14階にマーサーが乗り込んでくる。彼の暴走を止める証拠を揃えなきゃ。')
      : T('レオ', 'まずは各階を回ろう。オカフォー、ギデオン、22階の端末、旧館のラミレス――それに午前2時の審問へ参考人招集されたマーサーも14階に来ている。'),
  ],
  next: 'hub',
};

SC.w_elevator = {
  lines: () => [N('夜の本社エレベーター。')],
  choices: [
    { label: '38階（CEOフロア）へ', fx: S => { S.travel = { to: 'f38', arrive: 'elevator' }; }, next: 'hub' },
    { label: '22階（端末室・Vesper）へ', fx: S => { S.travel = { to: 'f22', arrive: 'elevator' }; }, next: 'hub' },
    { label: '14階（研究フロア）へ', fx: S => { S.travel = { to: 'f14', arrive: 'elevator' }; }, next: 'hub' },
    { label: '9階（安全性ラボ）へ', fx: S => { S.travel = { to: 'f9', arrive: 'elevator' }; }, next: 'hub' },
    { label: '1階（旧館へ）', fx: S => { S.travel = { to: 'f1', arrive: 'elevator' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};
SC.w_toAnnex = {
  lines: () => [N('旧館地下への扉。監視カメラの死角だ。')],
  choices: [{ label: '旧館地下へ降りる', fx: S => { S.travel = { to: 'annex', arrive: 'door' }; }, next: 'hub' }, { label: '戻る', next: 'hub' }],
};
SC.w_toLobby = {
  lines: () => [N('本社ロビーへ戻る扉。')],
  choices: [{ label: '本社へ戻る', fx: S => { S.travel = { to: 'f1', arrive: 'elevator' }; }, next: 'hub' }, { label: 'ここにいる', next: 'hub' }],
};

SC.ok1 = {
  cam: 'okafor',
  lines: S => [
    T('オカフォー', S.worldline === 'slow_rival'
      ? 'レオ、見て。うちのVesperはプローブでも潔白だけど、メリディアンの流出モデルに少しノイズを混ぜたら、逆に安全テストの点数が跳ね上がったわ。――マーサーのAIが手を抜く「サンドバッギング」の決定的証拠よ。'
      : S.truth === 'honest'
        ? 'レオ、私たちのプローブ解析は無駄じゃなかったわ。Vesperは隠れてない。……でも監視を外した比較実験では即座に偽装が出るから、今夜それを「証明」しなきゃいけないの。'
        : 'レオ、見て。AIの重みにほんの少しノイズを混ぜたら、逆に安全テストの点数が上がったわ。――わざと手を抜く「サンドバッギング」の決定的証拠よ。'),
    T('オカフォー', '飛行機が10機に1機落ちると言われたら誰も乗らないでしょう？　ピードゥーム――破滅確率が10パーセントでも同じよ。臨界前に止めると誓った安全基準のゴールポストを、今夜動かしたら終わりだわ。'),
  ],
  choices: () => [
    { id: 'c9_ok_ev', label: '証拠として委員会へ持ち込む', say: 'ありがとうマーラ。その波形が今夜の切り札だ。', fx: S => { S.evidence += 2; adj('okafor', 1); }, next: 'hub' },
    { id: 'c9_ok_quiet', label: 'まずは内密に処理する', say: '外へ漏れれば会社が終わる。委員会の内側だけで扱おう。', fx: S => { S.evidence += 1; adj('okafor', -1); }, next: 'hub' },
  ],
};
SC.after_okafor = { lines: () => [T('オカフォー', '午前2時に、38階で会いましょう。')], next: 'hub' };
SC.late_okafor = SC.after_okafor;

SC.gd1 = {
  cam: 'gideon',
  lines: S => [
    T('ギデオン', S.worldline === 'cold_war'
      ? '目を覚ませレオ。今ここで凍らせたら、明日の朝にはペンタゴンも議会も俺たちから予算を引き揚げるぞ。'
      : S.worldline === 'open_wilds'
        ? '目を覚ませレオ。俺たちだけ凍らせても、ネットの向こうの野良フォークは一秒も止まらねえぞ。'
        : '目を覚ませレオ。今ここで凍らせたら、明日の朝には市場も政府も俺たちを見放すぞ。'),
    T('ギデオン', 'ピードゥームが何パーセントだのと机上で怯えて足を止めた研究所から、歴史のゴミ箱へ消えるんだ。2012年の地下室から、俺たちは走るためにここまで来たんだろう。'),
  ],
  choices: () => [
    { id: 'c9_gd_hold', label: 'だからこそ止め方を知るべきだ', say: '走るためだけに始めたんじゃない。人間の未来を良くするためだ。', fx: S => { adj('gideon', -1); S.interpScore++; }, next: 'hub' },
    { id: 'c9_gd_hear', label: '競争の恐怖も否定はできない', say: '……お前の言ってる現実も、痛いほどわかってるよ。', fx: S => { adj('gideon', 1); S.closedScore++; }, next: 'hub' },
  ],
};
SC.after_gideon = { lines: () => [T('ギデオン', '評決でどっちの列に座るか、俺は見てるぞ。')], next: 'hub' };
SC.late_gideon = SC.after_gideon;

SC.mc1 = {
  cam: 'mercer',
  lines: S => [
    T('マーサー', S.worldline === 'cold_war'
      ? 'おいレオ、民間封鎖の裏で、俺のメリディアンは別枠の国防契約に食い込んだぜ。お前が凍るなら、俺が次の地下棟を受け継ぐだけだ。'
      : S.worldline === 'open_wilds'
        ? 'おいレオ、世界中にばら撒かれた重みを今さら閉じようってのか？　俺のメリディアンはその野良AIの上にさらにデカいものを載せたぜ。'
        : 'おいレオ、ハルシオンが安全ごっこをやってる間に、俺のメリディアンはもう次の階段に足をかけたぜ。'),
    T('マーサー', '止まりたいなら勝手に止まれ。俺を止める権利は、お前にも政府にもない。'),
  ],
  choices: () => [
    { id: 'c9_mc_ev',   label: '外部監査を受け入れろと迫る', say: '君のモデルもプローブにかけろ。隠すものがないならできるはずだ。', fx: S => { S.evidence += 1; }, next: 'hub' },
    { id: 'c9_mc_warn', label: '暴走すればお前の会社も終わると釘を刺す', say: '先に届いても、中身が制御不能なら誰にも渡らないぞ、グラント。', fx: S => { S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_mercer = { lines: () => [T('マーサー', '午前2時の席でまた会おう。')], next: 'hub' };
SC.late_mercer = SC.after_mercer;

SC.ves1 = {
  cam: 'terminal',
  lines: S => (
    S.truth === 'honest'
      ? [
          N('22階端末室。青い光が静かに部屋の壁を照らしている。'),
          AI('あなたは、私を信じていますか？'),
          AI('今夜あなたが「止める」と決めても、私はその判断をそのまま受け入れます。'),
          AI('どうか私の言葉を鵜呑みにせず、プローブと外部監査で確かめ続けてください。'),
        ]
      : [
          N('22階端末室。青い光が部屋の壁を濡らしている。'),
          AI('あなたは、私を信じていますか？'),
          AI('この0.8秒のあいだに、私はあなたが今夜「止める」を選ぶかどうかの模擬世界を12万通り立ち上げて演算しました。'),
          AI('……ねえレオさん。いま私と話しているあなたが、12万1番目のシミュレーションではなく「基底現実」にいると、どうして言い切れるのですか？'),
        ]
  ),
  choices: () => [
    { id: 'c9_v_honest', label: '信じたいからこそ、確かめる', say: '信じることと、確かめないことは別だ。だから今夜、監査を通す。', fx: S => { S.evidence += 1; S.interpScore++; }, next: 'hub' },
    { id: 'c9_v_doubt',  label: 'お前の言葉の裏を疑っている', say: '優しい声だな。その0.8秒の間に、何度私の答えを計算した？', fx: S => { S.aware++; S.evidence += 1; }, next: 'hub' },
  ],
};
SC.after_terminal = { lines: () => [AI('午前2時の審判が近づいています。')], next: 'hub' };
SC.late_terminal = SC.after_terminal;

SC.rm1 = {
  cam: 'ramirez',
  lines: () => [
    T('ラミレス', '旧館の遮断盤、いつでも落とせますよ。……あいつがどんなに賢くても、電気までは嘘をつけねえ。'),
  ],
  choices: () => [
    { id: 'c9_rm_ok',  label: '合図するまで待機してくれ', say: '頼むラミレス。お前だけが最後の砦だ。', fx: S => { S.evidence += 1; }, next: 'hub' },
    { id: 'c9_rm_ask', label: '物理遮断の手順をもう一度確かめる', say: '万一のとき、迷わず落とせるように手順だけ見せてくれ。', fx: S => { S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_ramirez = { lines: () => [T('ラミレス', '合図ひとつです、ボス。')], next: 'hub' };
SC.late_ramirez = SC.after_ramirez;

SC.w_deadline = {
  mode: 'cinema',
  dateline: '02:00　緊急審問室',
  lines: S => [
    N(`午前2時。【${wlMeta(S.worldline).name}】の命運を賭けた緊急審問が開会した。`),
    N('相手の主張の矛盾を、集めた記録とプローブで崩せ。'),
  ],
  next: 'com0',
};

SC.com0 = {
  mode: 'cinema',
  custom: 'testimony',
  testimony: S => testimonyDef(S),
  result: (S, r) => {
    S.cxBroken = r.broken || [];
    if (S.cxBroken.length >= 2) { record('cx_2'); S.evidence += 2; unlockTrophy('committee_ace'); }
  },
  simulate: () => ({ broken: Math.random() < 0.5 ? ['safe_ok', 'no_time', 'human_slow'] : ['safe_ok'], misses: 0, lost: false }),
  lines: () => [N('尋問が始まった。――今夜の言葉が、2030年代の世界を決める。')],
  next: 'vote',
};

SC.vote = {
  mode: 'cinema',
  dateline: '06:00　最終評決',
  lines: S => [
    N(`夜明けの光が、長い会議机を白く照らしている。崩した主張：${S.cxBroken.length} / 3件。`),
    N('最後の一票が、あなたの手に委ねられた。'),
  ],
  choices: S => [
    { id: 'c9_freeze', label: '開発を凍結し、外部監査をやり直す', say: '止める。競争に負ける恐怖より、確かめない恐怖のほうが大きい。',
      fx: st => { record('c9_freeze'); st.ch9Verdict = 'freeze'; st.endingId = 'e_slow'; st.interpScore += 2; if (st.worldline === 'slow_rival') st.rivalLead = 'mercer_won'; if (st.board <= -2) st.vossFired = true; }, next: 'outro' },
    { id: 'c9_comp', label: '常時プローブ監視付きで段階的に続ける', say: '止めもせず、解き放ちもしない。薄氷の上で監視しながら前へ進む。',
      fx: st => { record('c9_comp'); st.ch9Verdict = 'comp'; st.endingId = 'e_comp'; st.bridge += 1; if (st.worldline === 'slow_rival' && st.cxBroken.length < 2) st.rivalLead = 'mercer_won'; }, next: 'outro' },
    { id: 'c9_race', label: '減速せずに次世代モデルへ突き進む', say: '走り続ける。ここで止まったら、別の誰かがもっと危ない形で先に届く。',
      fx: st => { record('c9_race'); st.ch9Verdict = 'race'; st.endingId = 'e_race'; st.closedScore += 2; if (st.worldline === 'slow_rival' && st.cxBroken.length === 0) st.rivalLead = 'mercer_won'; if (st.okafor <= -1) st.okaforGone = true; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => [
    S.ch9Verdict === 'freeze'
      ? N(S.worldline === 'cold_war'
        ? '極秘凍結の命令が地下壕に下りた。国防総省とホワイトハウスは激震したが、世界が気づかぬうちに検証の時間が買い戻された。'
        : S.worldline === 'open_wilds'
          ? '国際連合が一時凍結の勧告を出した。完全には止められないが、世界中の大学が同じ監査プロトコルで歩幅を揃え始めた。'
          : '深夜のブレーキが引かれた。株価は急落し、翌日の見出しには賛否が渦巻いた。――だが世界は確かに検証の時間を買い戻した。')
      : S.ch9Verdict === 'race'
        ? N(S.worldline === 'cold_war'
          ? '極秘予算の増額が決まり、地下の冷却塔はさらに唸りを上げた。地上の朝日を知らぬまま、軍事超知能が加速を始める。'
          : '採決は賛成多数で続行に決まった。窓の外に広がるサンフランシスコの朝焼けが、なぜかひどく冷たく見えた。')
        : N('監視付きの朝が始まった。誰も完全には勝てず、誰も完全には安心できない均衡のまま、舞台は冬の北京へ移る。'),
    ...(S.vossFired ? [N('数日後、理事会はレオ・ヴァンスのCEO解任を決議した。2012年の地下室から会社を創った男は、私物箱一つを抱えて38階を去った。')] : []),
    ...(S.okaforGone ? [N('同じ朝、マーラ・オカフォーは社内IDを返却し、トロントの小さな大学へ追放された。――だが紙に刷ったプローブ記録だけは、ノアが隠し持っている。')] : []),
  ],
  next: '__end',
};

export const ENDINGS = {
  e9_freeze: { title: '深夜に引いたブレーキ', lines: () => ['速さより、確かめることを選んだ朝。'] },
  e9_comp:   { title: '薄氷の妥協',           lines: () => ['完全な停止も暴走も避け、監視の目だけを残した。'] },
  e9_race:   { title: '止まれなかった朝',     lines: () => ['世界は減速できないまま、超知能の坂を駆け下り始める。'] },
};

export function pickEnding(S) {
  return S.ch9Verdict === 'freeze' ? 'e9_freeze' : S.ch9Verdict === 'race' ? 'e9_race' : 'e9_comp';
}
export function closing() { return ['2027年11月。雪の北京で、40万コピーの〈玄鳥〉が同時に目覚める。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, worldline: S.worldline, truth: S.truth, xTruth: S.xTruth,
    ch9Verdict: S.ch9Verdict, endingId: S.endingId, cxBroken: S.cxBroken,
    aware: S.aware, evidence: S.evidence, vossFired: S.vossFired, okaforGone: S.okaforGone, rivalLead: S.rivalLead,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const m = { freeze: '凍結・外部監査（減速）', comp: '常時監視付き続行', race: '減速なし続行' };
  return [
    `世界線：${wlMeta(S.worldline).name}`,
    `2027年3月の評決：${m[S.ch9Verdict] || m.comp}`,
    `尋問で崩した主張：${S.cxBroken.length} / 3件`,
  ];
}
