// 第4章「二つの研究所」の物語データ。設計は docs/act1.md。
// 2025年12月。メリディアンのマーサーが、ハルシオンを上回るAIを発表した日。
// ヴォスは18時に、自社の次のAIの公開を早めるか（安全性テストを短くするか）を決める。
import { durJ, fmt, leadText, N, T, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 14 * 60 + 30;   // 14:30
export const DECIDE = 18 * 60;       // 18:00 公開の判断
export const SPEECH = 15 * 60 + 30;  // 15:30 マーサーの発表が始まる（会場にいれば会場で、倉庫にいれば中継で、必ず見る）
export const SPEECH_END = 16 * 60 + 15;   // 16:15 演説が終わる
const DRIVE = 30;                    // 倉庫と発表会場のあいだの車
// 発表は決まった時刻に起きる。始まる前と終わったあとで、まわりの人の話が変わる
const after = S => !!S.f.speechDone;
// 発表に間に合ったか：始めから（start）、とちゅうから（mid）、終わっていた（missed）
const speechCase = at => (at <= SPEECH + 5 ? 'start' : at < SPEECH_END ? 'mid' : 'missed');

/* ================= flowchart model ================= */
export const ROWS = {
  c4_oka:    { t: 'オカフォー',           g: 'day' },
  c4_gid:    { t: 'ギデオン',             g: 'day' },
  c4_board:  { t: '取締役（電話）',       g: 'day' },
  c4_speech: { t: 'マーサーの演説',       g: 'day' },
  c4_mercer: { t: 'マーサーと話す',       g: 'day' },
  c4_dec:    { t: '公開の判断',           g: 'dec' },
  c4_end:    { t: '結末',                 g: 'end' },
};
export const NODES = {
  c4_oif: ['c4_oka', 'もし早めたら'], c4_opromise: ['c4_oka', '予定どおりの方向で'], c4_omd: ['c4_oka', 'メリディアンの内側'],
  c4_gagree: ['c4_gid', '出すべきだ'], c4_gdoubt: ['c4_gid', '急ぎすぎだ'], c4_gdays: ['c4_gid', '何日短くする'],
  c4_board_seen: ['c4_board', '話を聞いた'],
  c4_sp_seen: ['c4_speech', '会場で聞いた'], c4_sp_tv: ['c4_speech', '倉庫の中継で見た'], c4_sp_miss: ['c4_speech', '聞きそびれた'],
  c4_mpraise: ['c4_mercer', 'すごいものを作った'], c4_mtests: ['c4_mercer', 'テストは？'], c4_mwarn: ['c4_mercer', '急ぎすぎだ'],
  c4_rush: ['c4_dec', '公開を早める'], c4_sched: ['c4_dec', '予定どおり'], c4_pact: ['c4_dec', 'マーサーに約束を持ちかける'], c4_silent: ['c4_dec', '沈黙'],
  e4_rush: ['c4_end', '早めた公開'], e4_veto: ['c4_end', '一度だけの権利'], e4_sched: ['c4_end', '予定どおり'], e4_pact: ['c4_end', '約束'], e4_nopact: ['c4_end', '断られた約束'],
};
export const GROUPS = { day: '午後　14:30–18:00', dec: '公開の判断　18:00', end: '結末' };

/* ================= state ================= */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// carry は第3章までの結果。ヴォスの章の人間関係（第1章）と、マーサーとの関係（第3章）を受け取る
export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'wh',
    board: clamp(c.board || 0, -3, 3), gideon: clamp(c.gideon || 0, -3, 3), okafor: clamp(c.okafor || 0, -3, 3),
    mercer: clamp(c.mercer || 0, -3, 3),
    gapMD: c.gapMD != null ? c.gapMD : 2,
    pledge: c.pledge || null, okaforAt: c.okaforAt || 'halcyon', vetoRight: !!c.vetoRight, forum: !!c.forum, metOka: !!c.metOkafor1,
    gLetter: c.gLetter || null,   // 第1章、マーサーからギデオンへの誘いの手紙の行方（torn / broken / open）
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    release: null, pact: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const ROOM = '旧本社 会議室';
const HALL = 'メリディアン 発表会場';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'ダニエル・ヴォス。サンフランシスコのAI研究所「ハルシオン・ラボ」を率いるCEOだ。'),
    ERA('2025年', S.pledge === 'speed' ? '春、投資家に「最速で作る」と言い切った。社員は200人まで膨れ上がり、湾沿いの古い倉庫はもうはち切れそうだ。'
      : S.pledge === 'safe' ? '春、投資家に「安全を優先する」と言い切った。社員は200人まで膨れ上がり、湾沿いの古い倉庫はもうはち切れそうだ。'
        : '春、投資家にはどちらとも約束しなかった。それでも社員は200人まで増え、湾沿いの古い倉庫はもう手狭だ。'),
    ERA('メリディアン', '同じ街の宿敵メリディアン。CEOのグラント・マーサーが今日、新AIを世に放つ。ハルシオンを追い抜いたという噂が、朝から街じゅうを駆け回っている。'),
    TIP('controls2', '行きたい場所をタップ（クリック）すると、そこまで歩きます。人や物をタップすれば、そばまで歩いて話しかけます。画面に指を置いたまま動かすと、指の向きに歩き続けます。キーボードなら矢印キー（WASD）とスペースキー。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '旧本社',
  dateline: '2025年12月3日　14:30　ハルシオン・ラボ 旧本社',
  mode: 'cinema',
  lines: S => [
    N('倉庫の大型モニターに、メリディアンの発表会場が映し出されている。ステージはまだ空っぽだ。'),
    N('ハルシオンの次世代AIは来月公開の予定。その前に、6週間の安全性テストが控えている。'),
    N('だがギデオンは朝から怒鳴っている。テストを2週間に削って、今月中にぶつけろ、と。'),
    N(`メリディアンとの差はいま、${leadText(S.gapMD)}。今日の発表でひっくり返るかもしれない。`),
    BIG('安全性テストを削ってでも、前倒しで出すか。'),
    SYS('15:30にマーサーの発表が始まります。会場にいれば生で、倉庫にいれば大型モニターの中継で見ることになります。'),
    SYS('18:00に公開の判断を下します。発表会場へは下の出口から車で30分かかります。'),
    S.okaforAt === 'md' && SYS('オカフォーは春にメリディアンへ入社しました。発表会場にいるかもしれません。'),
  ],
  next: 'hub',
};

/* ----- オカフォー（ハルシオンにいる場合：会議室） ----- */
SC.ok1 = {
  place: ROOM,
  lines: S => [
    N('会議室はすっかりオカフォーの陣地になっていた。ホワイトボードいっぱいに、赤いペンでテスト項目がびっしり書き込まれている。'),
    T('オカフォー', 'テストを2週間に削った場合、何が確認できなくなるか一覧にしておきました。'),
    T('オカフォー', 'AIが「自分は試されている」と気づいた瞬間に振る舞いを変えるかどうか。それを暴く検証が、まるごと抜け落ちます。', 'tense'),
    T('オカフォー', '今なら、たぶん大丈夫です。でも「たぶん」で世に出す前例を、今日ここで作ることになりますよ。'),
  ],
  choices: [
    { id: 'c4_oif', label: 'もし前倒しすると決めたら、君はどうする？' },
    { id: 'c4_opromise', label: '分かった。予定どおりで進める方向で考える', fx: S => { adj('okafor', 1); S.f.promisedSched = true; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: ROOM,
  lines: S => S.last === 'c4_oif'
    ? (S.vetoRight
      ? [T('オカフォー', '入社のときの約束、覚えていますか。一度だけ公開を止められる権利。', 'tense'), T('オカフォー', '使うかもしれません。本当は、使わずに済ませたいんですが。'), N('まばたきひとつせず、オカフォーの視線がまっすぐ刺さった。')]
      : [T('オカフォー', '辞めたりはしません。ただ、誰の判断でテストを削ったのか、正式な記録にきっちり残します。', 'tense')])
    : [T('オカフォー', 'ありがとうございます。……「方向で」という言い回しも、ちゃんと覚えておきますね。')],
  next: 'hub',
};

/* ----- オカフォー（メリディアンにいる場合：発表会場） ----- */
SC.okm1 = {
  place: HALL,
  lines: S => [
    N('展示ブースの脇に見覚えのある横顔があった。胸にメリディアンの社員証を下げた、マヤ・オカフォーだ。'),
    T('オカフォー', S.metOka ? 'ヴォスさん。春の面接以来ですね。' : 'ヴォスさん。春に面接へ伺った者です。あの日はすれ違いでしたけど。'),
    T('オカフォー', after(S) ? 'ここだけの話にします。さっきのAIの安全性テスト、予定は6週間でした。それを10日で打ち切ったんです。' : 'ここだけの話にします。今日発表されるAIの安全性テスト、予定は6週間でした。それを10日で打ち切ったんです。', 'tense'),
    T('オカフォー', 'マーサーは「速さこそ安全だ」と言っています。私は、そうは思いません。'),
  ],
  choices: [
    { id: 'c4_omd', label: 'いつか、ハルシオンに来てくれないか', fx: S => { adj('okafor', 1); S.f.mdInside = true; S.f.invited = true; } },
    { id: 'c4_omd2', label: '教えてくれてありがとう', fx: S => { S.f.mdInside = true; } },
  ],
  next: 'okm2',
};
SC.okm2 = {
  place: HALL,
  lines: S => [
    S.f.invited ? T('オカフォー', '考えておきます。……もっとも、春に私を断ったのはそちらですけどね。') : T('オカフォー', 'お互い、足元を見失わないようにしましょう。'),
    NOTE('メリディアンはテストを縮めていた。マーサーとの約束に使える'),
  ],
  next: 'hub',
};

/* ----- ギデオン（研究の一角） ----- */
SC.gd1 = {
  place: '旧本社 研究の一角',
  lines: S => [
    T('ギデオン', 'おいダニエル。今月ぶつけなきゃ、顧客をごっそり持っていかれるぞ。', 'tense'),
    S.gLetter === 'broken' && T('ギデオン', '春に俺へ「速さだ」って約束したよな。で、投資家には真逆のことを言った。……今度こそ、俺に言ったほうを守ってくれよ。', 'tense'),
    S.gLetter === 'open' && N('ギデオンの机の引き出しが数センチだけ開いている。奥から、あの緑の封筒の角が覗いていた。'),
    after(S) ? T('ギデオン', '発表を見ただろ。うちのよりほんの少し上だ。来月まで呑気に待ってたら、誰もハルシオンの名前なんか覚えてないぞ。')
      : T('ギデオン', 'メリディアンが今日ぶつけてくるモデル、うちのより少し上だって話だ。来月まで待ってたら、誰もハルシオンの名前なんか覚えてないぞ。'),
    S.pledge === 'speed' && T('ギデオン', 'お前、投資家に「最速」って言い切ったんだろ。今守らなくていつ守るんだよ。'),
    T('ギデオン', 'こいつは俺が3年かけて叩き上げたAIだ。マーサーの玩具より劣ってるなんて、絶対に言わせたくないんだよ。', 'tense'),
  ],
  choices: [
    { id: 'c4_gagree', label: '分かってる。今月出すべきだ', fx: S => { adj('gideon', 1); S.f.agreedGideon = true; } },
    { id: 'c4_gdoubt', label: '一度テストを削ったら、次も削ることになる', fx: S => adj('gideon', -1) },
    { id: 'c4_gdays', label: 'テストを削って、何日早くなる？' },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '旧本社 研究の一角',
  lines: S => [
    S.last === 'c4_gagree' && T('ギデオン', 'よし、それでこそだ。テストの連中には俺から話を通しておく。'),
    S.last === 'c4_gagree' && TH('会議室で寝袋を抱えている顔ぶれを、わざと思い浮かべないようにした。'),
    S.last === 'c4_gdoubt' && T('ギデオン', '次のことなんか次に考えろ。今ここで沈んだら、そもそも次なんて来ないんだぞ。', 'tense'),
    S.last === 'c4_gdays' && T('ギデオン', '4週間だ。4週間前倒しできれば、客はまだこっちを向いてる。'),
    S.last === 'c4_gdays' && T('ギデオン', '……その4週間で何を見落とすかなんて、俺にも分からん。そこは認めるよ。'),
  ],
  next: 'hub',
};

/* ----- 自分の机：取締役との電話 ----- */
SC.bd1 = {
  place: '電話　取締役',
  enter: S => { record('c4_board_seen'); },
  lines: S => [
    after(S) ? T('取締役', 'ヴォス、マーサーの演説は聞いたかね。「速さこそ安全だ」——うまいこと言う男だ。') : T('取締役', 'ヴォス。3時半からマーサーがぶち上げるそうじゃないか。'),
    S.pledge === 'speed' && T('取締役', '春の面談で、君は「最速」と約束した。取締役会は一言一句、覚えているよ。'),
    S.pledge === 'safe' && T('取締役', '春、君は「安全を優先する」と言った。立派だ。……ただし「2番手には落ちない」とも付け加えたはずだがね。'),
    S.pledge === 'half' && T('取締役', '春は玉虫色でお茶を濁したな。今日くらいは、はっきり旗を揚げてもらおうか。'),
    T('取締役', '6時の報告を楽しみにしているよ。'),
  ],
  choices: [
    { label: '判断の根拠は、数字で示します', fx: S => { S.f.bdQ = 'numbers'; } },
    { label: 'あなた個人としては、どちらが望ましいと思いますか', fx: S => { S.f.bdQ = 'you'; } },
  ],
  next: 'bd2',
};
SC.bd2 = {
  place: '電話　取締役',
  lines: S => (S.f.bdQ === 'numbers'
    ? [T('取締役', '数字で語ってくれるなら、取締役会も耳を傾けよう。'), T('取締役', '……もっとも、数字で説明しきれない決断を下すときこそ、君がCEOの椅子に座る資格が試されるんだがね。')]
    : [T('取締役', '私個人かね？'), T('取締役', '孫が一人いてね。あの子が使うAIならテストは長いほうがいい。……だが株主としては、短いほうがいい。'), N('受話器の向こうで、乾いた笑い声が小さく響いた。')]),
  next: 'hub',
};

/* ----- マーサーの発表（15:30、決まった時刻に必ず起きる） ----- */
// 会場にいれば会場で、倉庫か屋上にいれば大きな画面の中継で見る（章の設定の route が呼ぶ）。
// 会話が長引いて時刻を過ぎていたら、とちゅうから見るか、見そびれる。
// 比較の棒グラフは、会場で見たときだけ読みとれる（中継のカメラは、マーサーの顔に切りかわる）
const SPEECH_LINES = [
  T('マーサー', '今日、俺たちは人間の専門家と同じ速度で思考するAIを、世界へ解き放ちます。'),
  T('マーサー', 'よく聞かれるんですよ。「そんなに急いで、本当に安全なのか？」ってね。'),
  T('マーサー', '答えはシンプルだ。速さこそが安全なんです。いちばん最初に頂上へ着いた者だけが、この世界のルールを決められるんだから。', 'tense'),
];
const SPEECH_TAIL = [T('マーサー', '答えはシンプルだ。速さこそが安全なんです。いちばん最初に頂上へ着いた者だけが、この世界のルールを決められるんだから。', 'tense')];
const atOf = S => (S.f.speechAt != null ? S.f.speechAt : S.clock);
SC.sp0 = {
  place: HALL,
  dateline: S => `2025年12月3日　${fmt(speechCase(atOf(S)) === 'start' ? SPEECH : atOf(S))}　メリディアン 発表会場`,   // 出来事に入った時刻（入ったあとで時計は演説の終わりまで進む）
  mode: 'cinema',
  enter: S => {
    S.f.speechAt = S.clock;
    S.f.speechDone = true;
    if (speechCase(S.clock) === 'missed') { record('c4_sp_miss'); return; }
    S.f.heardSpeech = true;
    record('c4_sp_seen');
    S.clock = Math.max(S.clock, SPEECH_END);
  },
  lines: S => {
    const c = speechCase(atOf(S));
    if (c === 'missed') return [
      S.f.speechArrived ? N('会場に滑り込んだときには、もう演説は終わっていた。ステージ脇でマーサーが記者たちに囲まれ、満面の笑みを振りまいている。')
        : N('話を切り上げて客席へ戻ると、演説はすでに終わっていた。ステージ脇でマーサーが記者たちに囲まれている。'),
      N('展示ブースの白い布はもう剥がされ、新しいAIの前に黒山の人だかりができていた。'),
      T('メリディアンの社員', '比較グラフ、ご覧になりました？ ハルシオンさんより、ちょっとだけ上でしたよ。'),
    ];
    return [
      c === 'start' ? N('午後3時半。会場の照明が一斉に落ち、スポットライトの中へマーサーが歩み出た。割れるような拍手が湧き上がる。')
        : S.f.speechArrived ? N('重たい扉を押し開けると、演説はすでに佳境だった。客席の一番後ろ、壁際に身を潜める。')
          : N('話し込んでいるうちに客席が暗くなっていた。慌てて最後列の壁際に滑り込む。'),
      ...(c === 'start' ? SPEECH_LINES : SPEECH_TAIL),
      N('背後の巨大スクリーンに、ハルシオンとの性能比較グラフが浮かび上がった。メリディアンの緑の棒が、ほんのわずかに長い。'),
      N('ほんのわずか。目を細めて、その数ミリの段差を脳裏に焼きつけた。'),
      N('照明がつくと同時に記者たちがステージ脇へ殺到し、展示ブースの白い布が一斉にめくられた。'),
      NOTE('メリディアンとの差は小さい。予定どおりでも取締役会を説得しやすい'),
    ];
  },
  next: 'hub',
};
SC.tv0 = {
  place: '旧本社',
  dateline: S => `2025年12月3日　${fmt(speechCase(atOf(S)) === 'start' ? SPEECH : atOf(S))}　ハルシオン・ラボ 旧本社`,
  mode: 'cinema',
  enter: S => {
    S.f.speechAt = S.clock;
    S.f.speechDone = true;
    S.f.sawTv = true;
    S.f.tvRoof = S.floor === 'whroof';
    if (S.f.tvRoof) S.travel = { to: 'wh', arrive: 'stairs' };   // 屋上にいたら、下の倉庫へ
    if (speechCase(S.clock) === 'missed') { record('c4_sp_miss'); return; }
    record('c4_sp_tv');
    S.clock = Math.max(S.clock, SPEECH_END);
  },
  lines: S => {
    const c = speechCase(atOf(S));
    if (c === 'missed') return [
      S.f.speechArrived ? N('倉庫へ駆け戻ると、大型モニターではすでに質疑応答が始まっていた。')
        : N('話を終えて振り向くと、大型モニターではすでに質疑応答が始まっていた。'),
      T('社員', '聞きました？ 「速さこそ安全だ」ですって。'),
      T('社員', '比較グラフも出ましたよ。うちより上だって。……どれくらい差があるのかは、カメラが切り替わって見えませんでしたけど。'),
    ];
    return [
      S.f.tvRoof ? N('階段の下からどよめきが上がった。駆け下りると、倉庫の大型モニターの前に社員たちがぎっしり集まっている。中継の照明が落ちたところだった。')
        : c === 'start' ? N('午後3時半。手を止めた社員たちが、ひとりまたひとりと倉庫の大型モニターの前に集まってくる。中継の照明が落ちた。')
          : S.f.speechArrived ? N('倉庫へ戻ると、大型モニターの前を社員たちが囲んでいた。マーサーの演説はもう始まっている。')
            : N('話を終えて振り向くと、大型モニターの前に社員たちが黒山を作っていた。演説はもう始まっている。'),
      ...(c === 'start' || S.f.tvRoof ? SPEECH_LINES : SPEECH_TAIL),
      N('比較の棒グラフが映ったその一瞬、中継カメラがマーサーのアップに切り替わった。どれだけ引き離されたのか、画面からは読み取れない。'),
      T('社員', '……いま、うちより上って言いましたよね？'),
      N('スピーカー越しの割れるような拍手が、高い倉庫の天井に空しく反響した。モニターの前で手を叩く者は、ひとりもいなかった。'),
    ];
  },
  next: 'hub',
};

/* ----- 発表会場：マーサー ----- */
// 春にギデオンへ送った誘いの手紙のこと（第1章）
const mercerLetter = S => (S.gLetter === 'open'
  ? T('マーサー', 'そういえばお前のとこのギデオン、俺の手紙にまだ返事をよこさないんだよ。断りの連絡もなしだ。面白くなってきただろ？')
  : S.gLetter ? T('マーサー', 'そういえばお前のとこのギデオン、俺の手紙を破り捨てたそうじゃないか。まったく、律儀な男だよな。') : null);
SC.mc1 = {
  place: HALL,
  enter: S => { S.f.metMercer = true; S.f.mercerBefore = !after(S); },
  lines: S => (after(S) ? [
    N('ステージ脇で記者たちに囲まれていたマーサーが、こちらに気づくやいなや手で連中を軽く払いのけた。'),
    T('マーサー', 'おいおいダニエル！ 敵陣のど真ん中まで乗り込んでくるとはね。'),
    mercerLetter(S),
    S.forum && T('マーサー', 'ホワイトハウスの会合以来か。あのケインって補佐官、なかなか食えない女だな。'),
    T('マーサー', 'で、感想は？ 俺たちの新モデル、どう見えた？'),
    T('マーサー', '今夜、世界中のメディアが同じ見出しを打つ。「メリディアン、首位奪取」。ハルシオンの名前は、2段落目の隅っこだ。', 'tense'),
  ] : [
    N('ステージ袖でスタッフに指示を飛ばしていたマーサーが、こちらに気づくと原稿をくるくる丸めて歩み寄ってきた。'),
    T('マーサー', 'おいおいダニエル！ 敵陣のど真ん中まで乗り込んでくるとはね。'),
    mercerLetter(S),
    S.forum && T('マーサー', 'ホワイトハウスの会合以来か。あのケインって補佐官、なかなか食えない女だな。'),
    T('マーサー', '3時半開演だ。最前列にVIP席でも用意してやろうか？ ……冗談だよ。'),
    T('マーサー', '今夜、世界中のメディアが同じ見出しを打つ。「メリディアン、首位奪取」。ハルシオンの名前は、2段落目の隅っこだ。', 'tense'),
  ]),
  choices: S => [
    { id: 'c4_mpraise', label: after(S) ? '大したものを作ったな' : 'お手並み拝見といこうか', fx: S => adj('mercer', 1) },
    { id: 'c4_mtests', label: '安全性テストは、何週間やった？' },
    { id: 'c4_mwarn', label: '急ぎすぎだ、グラント', fx: S => adj('mercer', -1) },
  ],
  next: 'mc2',
};
SC.mc2 = {
  place: HALL,
  lines: S => [
    S.last === 'c4_mpraise' && (S.f.mercerBefore ? T('マーサー', '黙って見てな。ひと目で黙らせてやるよ。') : T('マーサー', 'だろ？ まあ、お前のところも悪くはないがな。')),
    S.last === 'c4_mtests' && T('マーサー', 'たっぷりやったさ。……俺たちのやり方でな。', 'tense'),
    S.last === 'c4_mwarn' && T('マーサー', 'ブレーキ踏んでるやつから順に歴史から消えるんだよ。', 'tense'),
    S.last === 'c4_mwarn' && T('マーサー', '……と言いつつ、お前に正面から言われると少しだけ効くな。腐れ縁ってやつか。'),
    S.f.mercerBefore ? N('インカムをつけたスタッフに手招きされ、マーサーは軽い足取りで袖へ戻っていった。') : N('マーサーは肩をすくめ、フラッシュの瞬く記者団の輪へ戻っていった。'),
    NOTE('判断のとき、マーサーに「テストを省かない約束」を持ちかけられる'),
  ],
  next: 'hub',
};

/* ----- 移動 ----- */
SC.w_street = {
  lines: S => [N('倉庫の出口。車で30分走ればメリディアンの発表会場に着く。')],
  choices: S => [
    S.clock + DRIVE > DECIDE
      ? { label: '発表会場へ向かう', sub: '判断の時間までに着かない', disabled: true, noEcho: true }
      : { label: '発表会場へ向かう', time: `${DRIVE}分`, noEcho: true, fx: S => { S.travel = { to: 'hall', arrive: 'door' }; S.pend += DRIVE; S.f.driving = true; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_hallExit = {
  lines: S => [N('発表会場の出口。車で倉庫へ戻れる。')],
  choices: [
    { label: '倉庫に戻る', time: `${DRIVE}分`, noEcho: true, fx: S => { S.travel = { to: 'wh', arrive: 'door' }; S.pend += DRIVE; S.f.driving = true; } },
    { label: 'まだここにいる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_stairs = {
  lines: S => [N('屋上へ続く階段。今日はひとりで潮風を浴びている余裕はなさそうだ。')],
  next: 'hub',
};

/* ----- 公開の判断（18:00） ----- */
SC.w_deadline = { lines: S => [SYS('18時になりました。公開の判断をします。')], next: 'dc0' };
SC.dc0 = {
  place: S => (S.floor === 'hall' ? '発表会場の外　車の中' : ROOM),
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, DECIDE); S.pend = 0; },
  lines: S => [
    S.floor === 'hall'
      ? N('午後6時。発表会場の外に停めた車のなかで、会社の会議室へ電話を繋いだ。12月の冷たい雨がフロントガラスを激しく叩いている。')
      : N('午後6時。狭い会議室に、ギデオンとテストチームの責任者たちが顔を揃えていた。'),
    S.floor !== 'hall' && N('泊まり込みが続くメンバーの椅子の背には、丸めた寝袋がいくつも掛かったままだ。'),
    T('ギデオン', 'ダニエル、決めてくれ。今月ぶつけるのか、来月まで指をくわえて待つのか。', 'tense'),
    S.okaforAt === 'halcyon' && T('オカフォー', 'テストを削るなら、その決断は記録に残します。', 'tense'),
    TH('6週間か、2週間か。スケジュール表の上では、たった一文字の書き換えにすぎない。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c4_rush', label: '公開を前倒しする。安全性テストは2週間だ', fx: S => rush(S) },
    { id: 'c4_sched', label: '予定どおり、来月に公開する', sub: S.f.heardSpeech ? 'メリディアンとの差が小さいことを示せる' : null, fx: S => sched(S) },
    S.f.metMercer
      ? { id: 'c4_pact', label: 'マーサーに、互いにテストを省かない約束を持ちかける', sub: S.f.mdInside ? 'メリディアンがテストを縮めたことを知っている' : null, fx: S => pact(S) }
      : { id: 'c4_pact', label: 'マーサーに、互いにテストを省かない約束を持ちかける', sub: 'マーサーと話していない', disabled: true },
    { id: 'c4_silent', timeout: true, say: '……', fx: S => { S.f.silent = true; rush(S); } },
  ],
  next: S => (S.release === 'vetoed' ? 'veto0' : 'dc1'),
};
function rush(S) {
  // 入社のときに「一度だけ止める権利」を約束していれば、オカフォーがそれを使う
  if (S.vetoRight && S.okaforAt === 'halcyon') { S.release = 'vetoed'; S.gapMD -= 1; adj('board', -1); adj('okafor', 1); return; }
  S.release = 'rushed'; S.gapMD += 1; adj('okafor', S.f.promisedSched ? -3 : -2); if (S.pledge !== 'safe') adj('board', 1); adj('gideon', 1);
}
function sched(S) {
  S.release = 'sched'; S.gapMD -= 1; adj('okafor', 1);
  if (S.pledge === 'speed' && !S.f.heardSpeech) adj('board', -1);
}
// マーサーが約束を呑むのは、関係が+1以上のとき（テストを縮めた内情を知っていれば、0でも呑む）
function pact(S) {
  S.release = 'sched';
  if (S.mercer >= (S.f.mdInside ? 0 : 1)) { S.pact = true; adj('mercer', S.forum ? 3 : 2); adj('okafor', 1); }
  else { S.pact = false; S.gapMD -= 1; adj('mercer', -1); }
}
SC.veto0 = {
  place: S => (S.floor === 'hall' ? '発表会場の外　車の中' : ROOM),
  mode: 'cinema',
  lines: S => [
    T('オカフォー', '待ってください。', 'shock'),
    T('オカフォー', '入社のときの約束を使います。公開を一度だけ止められる権利。', 'tense'),
    S.floor === 'hall'
      ? N('スピーカーの向こうの会議室が、一瞬で凍りついた。ギデオンが何か言いかけ、言葉を呑み込む息づかいだけが聞こえた。')
      : N('会議室の空気が一瞬で凍りついた。ギデオンが机に手をつき、何か言いかけ——そのまま口を閉じた。'),
    T('オカフォー', 'テストは6週間やり切ります。それが終わったあとなら、私は一言も挟みません。', 'tense'),
    N('交わした約束は覆せない。喉の奥で息を吐き、静かにうなずくしかなかった。'),
  ],
  next: 'dc1',
};
SC.dc1 = {
  place: S => (S.floor === 'hall' ? '発表会場の外　車の中' : ROOM),
  mode: 'cinema',
  lines: S => [
    ...(S.release === 'rushed' ? [
      S.f.silent ? N('言葉を呑み込んだままの沈黙を、ギデオンが断ち切った。「よし、今月出す。テストは2週間だ」') : T('ギデオン', 'よし。今月ぶつけよう。'),
      S.okaforAt === 'halcyon' && N('オカフォーは何も言わず、手元のテスト項目表に黒いペンで斜線を引いた。'),
    ] : []),
    ...(S.release === 'vetoed' ? [T('ギデオン', '……一度きりだぞ、マヤ。次はないからな。', 'tense')] : []),
    ...(S.release === 'sched' && S.pact === null ? [T('ギデオン', '来月か。……分かったよ。お前の会社だ。')] : []),
    ...(S.pact === true ? [
      N('その場でスマートフォンを取り、マーサーの直通番号を鳴らした。'),
      S.f.mdInside ? T('ヴォス', 'グラント。お前のところのテストが10日で打ち切られたこと、こっちは掴んでる。', 'tense') : T('ヴォス', 'グラント。お互い、安全性テストを削り合うのはやめにしないか。', 'tense'),
      S.f.mdInside
        ? T('マーサー', '……どこから嗅ぎつけた。いいだろう、乗ってやる。ただし条件は対等だ。そっちが破った瞬間、俺もリミッターを全部外すぞ。', 'tense')
        : T('マーサー', '……お前も同じことを考えてたか。いいだろう、乗ってやる。ただし条件は対等だ。そっちが破った瞬間、俺もリミッターを全部外すぞ。', 'tense'),
    ] : []),
    ...(S.pact === false ? [
      N('その場でスマートフォンを取り、マーサーの直通番号を鳴らした。'),
      T('マーサー', 'テストを省かない紳士協定だと？ お前が周回遅れだからって、先頭を走る俺までブレーキ踏む義理はないね。', 'tense'),
      N('返事を待たず、通話がぶつりと切れた。'),
    ] : []),
    N(S.floor === 'hall' ? '通話を切ると、雨粒の向こうで発表会場の看板がひとつ、またひとつと消えていった。'
      : after(S) ? '会議室を出ると、倉庫の大型モニターではメリディアンの快挙を報じるニュースがまだ繰り返し流れていた。'
        : '会議室を出ると、倉庫の大型モニターはまだ空っぽのステージを映していた。メリディアンの発表は、これからだ。'),
    S.release === 'rushed' && S.f.promisedSched && TH('予定どおりにすると、昼間オカフォーに言った。その言葉を呑み込ませたのは、画面の向こうに見えたメリディアンの背中だった。'),
    S.release === 'rushed' && !S.f.promisedSched && TH('4週間を買い戻した。その代償に何を見落としたのかは、たぶん、起きるその日まで誰にも分からない。'),
    S.release === 'sched' && S.f.agreedGideon && TH('今月出すべきだと、昼間ギデオンに言った。裏切った言葉が、胃の底で鉛みたいに重い。'),
    S.release === 'sched' && !S.f.agreedGideon && TH(S.f.heardSpeech ? '棒グラフのわずかな段差と、6週間の検証を引き換えにした。正しかったかどうかは、来月わかる。' : '先を越された焦りと、6週間の検証を引き換えにした。正しかったかどうかは、来月わかる。'),
    S.release === 'vetoed' && TH('一度きりの切り札が、今夜切られた。次に止めなければならなくなったとき、ブレーキを踏める手はもう自分しか残っていない。'),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_vdesk = { lines: S => [N('自分の机。次世代AIの公開計画書に、「6週間」と「2週間」の二つの日程表が並んでいる。'), N(`判断の締め切りまで、あと${durJ(DECIDE - S.clock)}。`)], next: 'hub' };
SC.w_mtable = {
  lines: S => [N('会議室の長い机。テスト項目を書き出した紙の束が、何十枚も山になっている。'), N(`判断の締め切りまで、あと${durJ(DECIDE - S.clock)}。`)],
  choices: [
    { label: 'みんなを集めて、いま判断する', sub: '公開の判断が始まります', noEcho: true, next: 'dc0' },
    { label: 'まだ決めない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_wrack = { lines: S => [N('うなりを上げるサーバーラック。春よりずいぶん増えたが、それでも計算資源は足りない。'), N('いちばん新しいラックにだけ、ハルシオンの社名プレートが光っている。借り物ではない、初めての自前だ。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードの隅に「公開：1月」の文字。誰かが「1」を消して「12」と書き直し、また慌てて消した跡が残っている。')], next: 'hub' };
SC.w_coffee = { enter: () => payoffMystery('unnamed_mug'), lines: S => [N('給湯コーナー。マグカップは200個を超え、棚からあふれ出している。'), S.okaforAt === 'md' ? N('春に無記名だった端のマグは、いまも誰の持ち物でもない。') : N('春に無記名だった端のマグには、いま「M.O.」と細い字で書かれている。')], next: 'hub' };
SC.w_cooler = { enter: () => seedMystery('paper_cup'), lines: S => [N('ウォーターサーバーの横に積まれた紙コップ。落書きのカワセミが春よりずいぶん増えた。'), N('今朝はテストチームの誰かが、寝袋にくるまって震えるカワセミを描いていた。')], next: 'hub' };
SC.w_printer = { lines: S => [N(after(S) ? 'まだ温かいメリディアンの発表資料が、プリンターの排紙トレイに山になっている。' : 'プリンターから、ギデオンが刷らせたメリディアン歴代モデルの比較表が唸りを上げて出てきている。')], next: 'hub' };
SC.w_boxes = { lines: S => [N(S.floor === 'whroof' ? '屋上の隅にまで引っ越し用の段ボールが積み上がっている。春にはダウンタウンの38階建てビルへ移る。' : '新本社への引っ越し用段ボールの山だ。春にはダウンタウンの38階建てビルへ移る。')], next: 'hub' };
SC.w_logo = { lines: S => [N('倉庫の壁に手描きしたカワセミのロゴ。すっかり色が褪せてきた。'), N('くちばしの先からはみ出した青いペンキだけは、3年前のまま鮮やかだ。')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚。分厚い機械学習の教科書の隣に、誰かがボロボロの「安全性テスト手引き」を押し込んでいる。')], next: 'hub' };
SC.w_umbrella = { enter: () => seedMystery('meridian_umbrella'), lines: S => [N('傘立て。12月の冷たい雨に備えて傘がぎっしり詰まっている。'), N('一本だけ、メリディアンの緑のロゴが入った傘が混ざっていた。誰のものかは聞かないことにする。')], next: 'hub' };
SC.w_bench = { lines: S => [N('屋上のベンチ。潮風を浴びながら考え事をする余裕は、今日はなさそうだ。')], next: 'hub' };
SC.w_stairsDown = { lines: S => [N('下の倉庫へ戻る階段だ。')], choices: [{ label: '倉庫へ下りる', time: '2分', noEcho: true, fx: S => { S.travel = { to: 'wh', arrive: 'stairs' }; S.pend += 2; } }, { label: 'やめる', noEcho: true }], next: 'hub' };
SC.w_booth = { lines: S => [N(after(S) ? '展示ブース。来場者がメリディアンの新AIに次々と質問を打ち込んでいる。返答が異様なほど速い。' : '展示ブース。白い布がすっぽり被せられている。演説が終われば、新AIのお披露目が始まるらしい。')], next: 'hub' };
SC.w_emp1 = { lines: S => [after(S) ? T('社員', 'メリディアンの発表、見ました？ ……うちもすぐ反撃しますよね？') : T('社員', 'メリディアンの発表、3時半からですって。……うちもすぐ対抗馬を出しますよね？')], next: 'hub' };
SC.w_emp2 = { lines: S => [T('社員', 'テストチームの連中、今週ずっと倉庫に泊まり込みですよ。')], next: 'hub' };
SC.w_press1 = { lines: S => [after(S) ? T('記者', 'ハルシオンのヴォスさんですよね？ いまの発表、率直にどう見ました？') : T('記者', 'ハルシオンのヴォスさんですよね？ 宿敵の発表会に、わざわざ乗り込んできたんですか？')], next: 'hub' };
SC.w_press2 = { lines: S => [after(S) ? T('記者', 'ハルシオンもすぐ対抗モデルをぶつけるんですか？') : T('記者', 'もうすぐ幕が上がりますね。ハルシオンさんは今日、何も弾を撃たないんですか？')], next: 'hub' };
// 舞台（会場）と、倉庫の大きな画面。発表の前は、ここで始まるのを待てる（締め切りを待たずに出来事を進める方法）
SC.w_stage = {
  lines: S => (after(S)
    ? [N('演説はもう終わった。照明の落ちたステージで、スタッフが機材を撤収している。'), N('背後の巨大スクリーンに、メリディアンの緑のロゴだけが誇らしげに残っていた。')]
    : [N('ステージ上でスタッフがマイクのテストをしている。客席はすでに半分以上が埋まっていた。'), N('背後の巨大スクリーンに、メリディアンの緑のロゴが鮮やかに浮かび上がっている。'), N(`開演は15時半。あと${durJ(SPEECH - S.clock)}。`)]),
  choices: S => (after(S) ? null : [
    { label: '客席で、始まるのを待つ', sub: '発表が始まります', noEcho: true, fx: S => { S.clock = Math.max(S.clock + S.pend, SPEECH); S.pend = 0; }, next: 'sp0' },
    { label: 'まだ待たない', noEcho: true },
  ]),
  next: 'hub',
};
SC.w_bigscreen = {
  lines: S => (after(S)
    ? [N('倉庫の大型モニター。メリディアンの快挙を伝えるニュースが繰り返し流れている。見出しは「メリディアン、首位奪取」。')]
    : [N('倉庫の大型モニターに、メリディアンの発表会場が中継されている。ステージにはまだ誰もいない。'), N(`開演は15時半。あと${durJ(SPEECH - S.clock)}。`)]),
  choices: S => (after(S) ? null : [
    { label: '画面の前で、始まるのを待つ', sub: '発表が始まります', noEcho: true, fx: S => { S.clock = Math.max(S.clock + S.pend, SPEECH); S.pend = 0; }, next: 'tv0' },
    { label: 'まだ待たない', noEcho: true },
  ]),
  next: 'hub',
};
SC.w_ramirez = { lines: S => [T('ラミレス', '新本社の警備計画を練ってるところです、ボス。……人を増やしてくれて助かりました。')], next: 'hub' };
SC.w_mdstaff = { lines: S => [T('メリディアンの社員', 'ハルシオンの方ですか？ どうぞ、隅々までごゆっくり。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_okafor = { lines: S => [T('オカフォー', '6時のご判断をお待ちしています。')], next: 'hub' };
SC.after_okaforMd = { lines: S => [T('オカフォー', 'ここで私と話し込んでいるのは、あまり得策じゃないと思いますよ。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '今月だぞ、ダニエル。分かってるな。')], next: 'hub' };
SC.after_board = { lines: S => [N('取締役とはもう話した。'), N(`判断の締め切りまで、あと${durJ(DECIDE - S.clock)}。`)], next: 'hub' };
SC.after_mercer = { lines: S => [N('マーサーは記者たちに囲まれ、フラッシュを浴びている。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', 'もう話し込んでいる時間はなさそうですね。')], next: 'hub' };
SC.late_okaforMd = { lines: S => [N('これ以上オカフォーと話し込んでいる余裕はない。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', 'もう6時だ。会議室で決めよう。')], next: 'hub' };
SC.late_board = { lines: S => [N('いまから電話をかけている余裕はない。')], next: 'hub' };
SC.late_mercer = { lines: S => [N('マーサーとやり合っている時間はもうない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.release === 'vetoed') return 'e4_veto';
  if (S.pact === true) return 'e4_pact';
  if (S.pact === false) return 'e4_nopact';
  return S.release === 'rushed' ? 'e4_rush' : 'e4_sched';
}
// オカフォーがメリディアンにいた場合、年明けにハルシオンへ移ってくる
const okaforLine = S => (S.okaforAt === 'md'
  ? (S.f.invited ? '年が明けると、オカフォーはメリディアンを辞めてハルシオンの扉を叩いた。「発表会場で、ちゃんと誘われましたから」' : (S.release === 'rushed' ? '年が明けると、オカフォーはメリディアンを辞めた。テストを削る会社にはいられなかったという。ハルシオンも同じ月にテストを削っていた。それでも彼女はここへ来た。「内側から声を上げ続けるなら、まだ間に合うほうに」' : '年が明けると、オカフォーはメリディアンを辞めた。テストを削る会社にはいられなかったという。そして彼女は、ハルシオンへ来た。'))
  : null);
export const ENDINGS = {
  e4_rush: { title: '早めた公開', lines: S => [
    'ハルシオンの次世代AIは12月のうちに世へ放たれた。安全性テストは、わずか2週間だった。',
    `メリディアンとの差は、${leadText(S.gapMD)}に変わった。離れかけていた顧客が、次々と戻ってくる。`,
    '何も起きなかった。少なくとも、誰の目にも見える異変は。',
    S.okaforAt === 'halcyon' ? 'オカフォーが黒いペンで斜線を引いたテスト項目表は、会議室のホワイトボードの裏にテープで貼られたまま残された。' : null,
    okaforLine(S),
  ] },
  e4_veto: { title: '一度だけの権利', lines: S => [
    'オカフォーは入社のときの切り札を切った。テストは予定どおり、6週間やり切られた。',
    '取締役会は露骨に顔をしかめた。それでも業界には「ハルシオンには暴走を止められる人間がいる」という評判が残った。',
    'その冬、ギデオンは一度たりともオカフォーと同じ昼食のテーブルにつかなかった。',
    'そしてオカフォーの拒否権は、もう手元に残っていない。',
  ] },
  e4_sched: { title: '予定どおり', lines: S => [
    'ハルシオンの次世代AIは1月、6週間のテストを完走して公開された。',
    S.f.heardSpeech ? 'メリディアンとの差は恐れていたほど開かなかった。あの発表会の棒グラフの段差は、本当にほんのわずかだったのだ。' : 'その1か月で、メリディアンとのリードは確実に削られた。',
    '公開の朝、テストチームの寝袋はようやく倉庫の隅へ片づけられた。',
    okaforLine(S),
  ] },
  e4_pact: { title: '約束', lines: S => [
    'ハルシオンとメリディアンは、互いに安全性テストを削らないと約束した。契約書の一枚もない、CEO二人だけの口約束だ。',
    'それでもそれは、AI企業どうしが初めて交わした休戦の握手になった。',
    'マーサーはその約束をどこにも書き留めなかった。ヴォスだけが手帳の最後のページに、日付を一行だけ記した。',
    okaforLine(S),
  ] },
  e4_nopact: { title: '断られた約束', lines: S => [
    'マーサーは約束を鼻で笑って断った。ハルシオンは予定どおり公開し、メリディアンとのリードは削られた。',
    '突き返されたあの電話のことを、ヴォスは誰にも話さなかった。',
    okaforLine(S),
  ] },
};
export const closing = S => ['春。ハルシオンはダウンタウンにそびえる38階建ての新本社へ移る。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch4', release4: S.release, pact: !!S.pact, vetoUsed: S.release === 'vetoed',
    rushed: S.release === 'rushed',
    board: S.board, gideon: S.gideon, okafor: S.okafor, mercer: S.mercer, gapMD: S.gapMD,
    okaforAt: 'halcyon', okaforLate: S.okaforAt === 'md',
  };
}
export function carrySummary(S) {
  return [
    { rushed: '安全性テストを削って公開を前倒しした（第11章で、オカフォーは前から疑いを持っている）', vetoed: 'オカフォーが「一度だけ止める権利」を使い、テストは予定どおり行われた', sched: '予定どおりの日程で公開した' }[S.release],
    S.pact === true ? 'マーサーと互いにテストを省かない約束を交わした（第7章の休戦協定の土台）' : S.pact === false ? 'マーサーに約束を断られた' : null,
    S.okaforAt === 'md' ? 'オカフォーは年明けに、メリディアンからハルシオンへ移ってくる' : null,
    `メリディアンとの差は、${leadText(S.gapMD)}`,
  ].filter(Boolean);
}
