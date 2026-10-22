// 第1章「創業者の約束」の物語データ。設計は docs/act1.md。
// 2025年4月、倉庫を改装したハルシオンの旧本社。午後3時の投資家との面談で、何を約束するか。
// 同じ日に面接に来たマヤ・オカフォーを雇うかも、ここで決める。
import { durJ, N, T, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 11 * 60;   // 11:00
export const LEAVE = 14 * 60;   // 14:00 面談に出かける
export const PITCH = 15 * 60;   // 15:00 投資家との面談

/* ================= flowchart model ================= */
export const ROWS = {
  c1_oka:   { t: '面接：オカフォー', g: 'day' },
  c1_gid:   { t: 'ギデオン',         g: 'day' },
  c1_ram:   { t: 'ラミレス',         g: 'day' },
  c1_acc:   { t: '経理：エレン',     g: 'day' },
  c1_roof:  { t: '屋上',             g: 'day' },
  c1_pitch: { t: '投資家への約束',   g: 'pitch' },
  c1_hire:  { t: 'オカフォーを雇うか', g: 'pitch' },
  c1_end:   { t: '結末',             g: 'end' },
};
export const NODES = {
  c1_oask: ['c1_oka', '何が要るか聞く'], c1_ospeed: ['c1_oka', '速さで勝負する'], c1_ofear: ['c1_oka', '私も怖い'],
  c1_gagree: ['c1_gid', '速さを約束する'], c1_gdoubt: ['c1_gid', '速さだけでは'], c1_gask: ['c1_gid', '集まらなかったら'],
  c1_rjoke: ['c1_ram', '大きくなったら'], c1_rask: ['c1_ram', '警備は足りるか'],
  c1_acc_seen: ['c1_acc', '資金の見通しを聞いた'],
  c1_rfirst: ['c1_roof', '誰かが作るなら'], c1_rcare: ['c1_roof', '確かめながら'],
  c1_pspeed: ['c1_pitch', '最速を約束'], c1_psafe: ['c1_pitch', '安全を約束'], c1_psilent: ['c1_pitch', '沈黙'],
  c1_hterms: ['c1_hire', '条件つきで雇う'], c1_hire: ['c1_hire', '雇う'], c1_nohire: ['c1_hire', '見送る'],
  e1_speed: ['c1_end', '最速の約束'], e1_safe: ['c1_end', '安全の約束'], e1_half: ['c1_end', '半分の出資'],
};
export const GROUPS = { day: '午前と昼　11:00–14:00', pitch: '面談　15:00', end: '結末' };

/* ================= state ================= */
export function fresh() {
  return {
    clock: START, pend: 0, floor: 'wh',
    board: 0, gideon: 0, okafor: 0,          // 通知される人間関係
    gapMD: 2,                                 // メリディアンとの差（か月）
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    pledge: null, hire: null,
  };
}

/* ================= scenes ================= */
export const SC = {};
const ROOM = '旧本社 会議室';
const PITCHROOM = 'ハリントン・キャピタル 会議室';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はダニエル・ヴォス。3年前、サンフランシスコでAIの研究所「ハルシオン・ラボ」を立ち上げた。'),
    ERA('2025年', 'AIは、質問に答えるだけの道具から、人の代わりに仕事をこなす「エージェント」になりはじめていた。人間と同じくらい賢いAI（汎用AI）を、誰が最初に作るのか。競争が始まっている。'),
    ERA('ハルシオン', '社員は80人。湾沿いの古い倉庫を借りて、オフィスにしている。最初の製品は評判が良いが、研究を続ける資金が尽きかけている。'),
    ERA('ライバル', '同じ街のメリディアンは、CEOのグラント・マーサーが「2年で人間並みのAIを作る」と言って、ハルシオンの3倍の資金を集めた。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: '旧本社',
  dateline: '2025年4月8日　11:00　ハルシオン・ラボ 旧本社',
  mode: 'cinema',
  lines: S => [
    N('高い窓から、春の光が倉庫の床に落ちていた。机のあいだを、ケーブルが何本も這っている。'),
    N('午後3時に、大口の投資家ハリントンと会う。ハルシオンがこの先2年、研究を続けられるかどうかは、その面談で決まる。'),
    N('今日はもうひとつ、決めなければならないことがある。AIの安全性を研究するマヤ・オカフォーが、面接に来ている。'),
    BIG('投資家に、「速さ」と「安全」のどちらを約束するか。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    SYS('話しかけると、会話の長さだけ時間が進みます。歩くだけでは時間は進みません。全員と話す時間はありません。'),
    SYS('14:00になったら、面談に出かけます。屋上へは、右下の階段から上がれます。'),
  ],
  next: 'hub',
};

/* ----- 会議室：オカフォーの面接 ----- */
SC.ok1 = {
  place: ROOM,
  lines: S => [
    N('ガラス張りの会議室で、マヤ・オカフォーが待っていた。机の上には、紙の束が一冊だけ置いてある。'),
    T('オカフォー', 'はじめまして。お時間をいただいて、ありがとうございます。'),
    T('オカフォー', '先に言っておきます。私は、AIを止めるために来たわけではありません。確かめるために来ました。'),
    T('オカフォー', '速く作るほど、確かめる時間がなくなります。それを社内で言い続ける人が、誰か要るんです。'),
  ],
  choices: [
    { id: 'c1_oask', label: 'あなたなら、ここで働くのに何が要る？', fx: S => { adj('okafor', 1); S.f.knowsTerms = true; } },
    { id: 'c1_ospeed', label: 'うちは速さで勝負する。それでも来てくれるか' },
    { id: 'c1_ofear', label: '正直に言うと、私も怖いんだ', fx: S => { adj('okafor', 1); S.f.vossFear = true; } },
  ],
  next: 'ok2',
};
SC.ok2 = {
  place: ROOM,
  lines: S => [
    ...(S.last === 'c1_oask' ? [
      T('オカフォー', '二つです。5人のチーム。それと、危ないと思ったときに、公開を一度だけ止められる権利。'),
      T('オカフォー', '一度だけでいいんです。その一度があると分かっていれば、ほかの人も私の話を聞いてくれます。'),
    ] : []),
    ...(S.last === 'c1_ospeed' ? [
      T('オカフォー', '速さで勝負する会社にこそ、私のような人間が要ります。'),
      T('オカフォー', 'ブレーキのない車は、速くは走れませんから。'),
    ] : []),
    ...(S.last === 'c1_ofear' ? [
      N('オカフォーは、少し驚いた顔をした。'),
      T('オカフォー', '怖いと言えるCEOは、多くありません。……その言葉、覚えておきます。'),
    ] : []),
    T('オカフォー', 'ところで、3時の面談で、投資家に何を約束するんですか。'),
    N('ヴォスは答えなかった。答えは、まだ決まっていなかった。'),
  ],
  next: 'hub',
};

/* ----- 研究の一角：ギデオン ----- */
SC.gd1 = {
  place: '旧本社 研究の一角',
  lines: S => [
    N('サーバーの棚の前で、ギデオン・ウォードが画面をにらんでいた。会社を一緒に立ち上げた、研究のまとめ役だ。'),
    T('ギデオン', 'ダニエル。3時の面談、何を言うか決めたか？'),
    T('ギデオン', 'はっきり言っておく。速さを約束しないなら、金は集まらない。投資家が買うのは、一番乗りの未来だ。'),
    T('ギデオン', 'マーサーは「2年で人間並み」と言って、うちの3倍を集めた。同じことを言わなければ、うちの研究者はみんな向こうに引き抜かれる。'),
  ],
  choices: [
    { id: 'c1_gagree', label: 'そのとおりだ。速さを約束する', fx: S => { adj('gideon', 1); S.f.toldGideon = true; S.f.gq = 'agree'; } },
    { id: 'c1_gdoubt', label: '速さだけを売れば、あとで安全の話ができなくなる', fx: S => { adj('gideon', -1); S.f.gq = 'doubt'; } },
    { id: 'c1_gask', label: 'もし、金が集まらなかったら？', fx: S => { S.f.gq = 'ask'; } },
  ],
  next: 'gd2',
};
SC.gd2 = {
  place: '旧本社 研究の一角',
  lines: S => [
    S.last === 'c1_gagree' && T('ギデオン', 'それでいい。安全の話は、勝ってからいくらでもできる。'),
    S.last === 'c1_gdoubt' && T('ギデオン', '……安全の話ができるのは、生き残った会社だけだぞ。'),
    S.last === 'c1_gask' && T('ギデオン', 'そのときは、この倉庫ごとメリディアンに買われて終わりだ。君も、私も。'),
    N('ギデオンは、また画面に目を戻した。'),
  ],
  next: 'hub',
};

/* ----- 入口の守衛室：ラミレス ----- */
SC.rm1 = {
  place: '旧本社 入口',
  enter: S => { S.f.ramirezOld = true; },
  lines: S => [
    N('入口の守衛室で、ラミレスが防犯カメラの小さな画面を見ていた。社員80人の会社に、警備員は彼ひとりしかいない。'),
    T('ラミレス', 'CEO。今日はお客さんが多いですね。'),
    T('ラミレス', '前の職場ですか？ 街なかの古い役所のビルで、20年、夜の警備をしていました。地下に、電話もネットも届かない部屋があるような建物です。'),
    T('ラミレス', 'あのビル、近く売りに出るそうですよ。この会社が大きくなったら、隣に本社でも建てたらどうです。'),
  ],
  choices: [
    { id: 'c1_rjoke', label: '大きくなったら、考えておくよ' },
    { id: 'c1_rask', label: 'この会社の警備は、君ひとりで足りるか' },
  ],
  next: 'rm2',
};
SC.rm2 = {
  place: '旧本社 入口',
  lines: S => S.last === 'c1_rask'
    ? [T('ラミレス', '今は足ります。でも、AIを作る会社は、いつか狙われますよ。そのときは、人を増やしてください。'), N('ラミレスは冗談を言っている顔ではなかった。')]
    : [T('ラミレス', '期待してますよ。あの地下の部屋のことなら、目をつぶっても歩けます。')],
  next: 'hub',
};

/* ----- 経理の机：エレン ----- */
SC.ac1 = {
  place: '旧本社 経理の机',
  enter: S => { S.f.numbers = true; record('c1_acc_seen'); },
  lines: S => [
    T('エレン', '資金の話ですね。正直に言います。今のままだと、あと4か月です。'),
    T('エレン', 'ハリントンさんが満額を出してくれれば、2年はもちます。半分なら、1年。'),
    T('エレン', 'それと、ひとつだけ。ハリントンさんの会社には、安全を重く見る年金基金もお金を預けています。安全を約束しても、全部を失うわけじゃありません。'),
  ],
  choices: [
    { label: '4か月で、何ができる？', fx: S => { S.f.ellenQ = 'months'; } },
    { label: 'エレン、君はなぜこの会社に残っている？', fx: S => { S.f.ellenQ = 'why'; } },
  ],
  next: 'ac2',
};
SC.ac2 = {
  place: '旧本社 経理の机',
  lines: S => [
    ...(S.f.ellenQ === 'months'
      ? [T('エレン', '給料を3回払って、電気代を4回払って、終わりです。'), T('エレン', '……計算機の電気代が、給料より高い会社は、ここが初めてです。')]
      : [T('エレン', '前の会社は、靴を売っていました。数字は合っていたけど、何も変わらなかった。'), T('エレン', 'ここの数字は、合っていません。でも、何かが変わる気がするんです。……経理としては、最悪の理由ですけど。')]),
    NOTE('資金の見通し。安全を約束しても、取締役会の信頼は落ちない'),
  ],
  next: 'hub',
};

/* ----- 屋上：ひとりで考える ----- */
SC.rf1 = {
  place: '旧本社 屋上',
  lines: S => [
    N('倉庫の屋上からは、湾と、建設中のビルのクレーンが見えた。'),
    N('3年前、ヴォスはこの屋上で会社の名前を決めた。ハルシオン。嵐のあとの穏やかな海に現れるという、カワセミの古い呼び名だ。'),
    N('なぜ、AIを作るのか。'),
  ],
  choices: [
    { id: 'c1_rfirst', label: '誰かが作るなら、自分たちが作るべきだ', fx: S => { S.f.roof = 'first'; } },
    { id: 'c1_rcare', label: '作るなら、確かめながら作るべきだ', fx: S => { S.f.roof = 'care'; } },
  ],
  next: 'rf2',
};
SC.rf2 = {
  place: '旧本社 屋上',
  lines: S => [
    S.f.roof === 'first' ? N('自分たちが作らなければ、もっと急ぐ誰かが作る。ヴォスは、ずっとそう考えてきた。') : N('急いで作ったものが、取り返しのつかない間違いをしたら。その怖さを、ヴォスは誰にも話したことがなかった。'),
    N('湾の上を、海鳥が一羽、低く飛んでいった。'),
  ],
  next: 'hub',
};

/* ----- 面談へ（14:00） ----- */
SC.w_deadline = { lines: S => [SYS('14時になりました。投資家との面談に出かけます。')], next: 'car1' };
SC.car1 = {
  place: '車の中',
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, LEAVE); S.pend = 0; },
  lines: S => [
    N('車は、湾沿いの道を金融街へ向かった。'),
    S.f.numbers && N('エレンの数字が、頭の中で繰り返されていた。あと4か月。満額なら2年。'),
    (S.visited.gideon || S.visited.okafor) && N('車の中でも、昼間の声は消えなかった。'),
    S.visited.gideon && N(`「${{ doubt: '安全の話ができるのは、生き残った会社だけだ', ask: 'この倉庫ごとメリディアンに買われて終わりだ' }[S.f.gq] || '安全の話は、勝ってからいくらでもできる'}」というギデオンの声も。`),
    S.visited.okafor && N('「速く作るほど、確かめる時間がなくなります」というオカフォーの声も。'),
  ],
  next: 'p0',
};

/* ----- 投資家との面談（15:00） ----- */
SC.p0 = {
  place: PITCHROOM,
  mode: 'cinema',
  enter: S => { S.clock = PITCH; },
  lines: S => [
    N('午後3時。高層ビルの会議室で、ハリントンは窓を背にして座っていた。'),
    T('ハリントン', 'ヴォスさん。時間がないので、単刀直入に聞きます。'),
    T('ハリントン', 'あなたは、私に何を約束してくれますか。いちばん速く、人間並みのAIを作ることですか。それとも、いちばん安全に作ることですか。'),
    S.f.roof === 'first' && N('屋上で考えたことを、ヴォスは思い出していた。誰かが作るなら、自分たちが。'),
    S.f.roof === 'care' && N('屋上で考えたことを、ヴォスは思い出していた。作るなら、確かめながら。'),
  ],
  timer: 15,
  choices: S => [
    { id: 'c1_pspeed', label: '最速で作ります。2年以内に、人間並みのAIを', fx: S => { S.pledge = 'speed'; adj('board', 2); adj('gideon', 1); S.gapMD += 0.5; } },
    { id: 'c1_psafe', label: '安全を優先します。それでも、2番手には落ちません', sub: S.f.numbers ? '資金の見通しを知っている' : null,
      fx: S => { S.pledge = 'safe'; if (!S.f.numbers) adj('board', -1); S.gapMD -= 0.5; } },
    { id: 'c1_psilent', timeout: true, say: '……', fx: S => { S.pledge = 'half'; S.gapMD -= 0.5; } },
  ],
  next: 'p1',
};
SC.p1 = {
  place: PITCHROOM,
  mode: 'cinema',
  lines: S => [
    ...(S.pledge === 'speed' ? [
      T('ハリントン', '……いい答えです。満額を出しましょう。'),
      N('握手は力強かった。そのかわりヴォスは、これから何度も「速さ」という言葉を繰り返すことになる。'),
    ] : []),
    ...(S.pledge === 'safe' ? [
      T('ハリントン', '安全、ですか。……正直な人だ。'),
      S.f.numbers
        ? T('ハリントン', '満額は出せませんが、7割は出しましょう。私が預かっている基金の中には、あなたのような答えを待っていた人もいる。')
        : T('ハリントン', '出せるのは半分です。残りは、結果を見てから決めます。'),
    ] : []),
    ...(S.pledge === 'half' ? [
      N('ヴォスは、どちらとも言えなかった。'),
      T('ハリントン', '迷っているなら、半分だけ出しましょう。残りは、あなたが決めてからです。'),
    ] : []),
  ],
  next: 'hire0',
};

/* ----- オカフォーを雇うか（17:00） ----- */
SC.hire0 = {
  place: ROOM,
  mode: 'cinema',
  enter: S => { S.clock = 17 * 60; },
  lines: S => [
    S.visited.okafor
      ? N('夕方、倉庫に戻ると、会議室の前でオカフォーが待っていた。')
      : N('夕方、倉庫に戻ると、机の上に人事からのメモが置いてあった。「安全性の研究者、マヤ・オカフォー。面接の時間が取れなかったので、推薦状だけ添えます」'),
    S.visited.okafor && T('オカフォー', '面談は、どうでしたか。'),
    BIG('オカフォーを雇うか。'),
  ],
  choices: S => [
    S.f.knowsTerms && { id: 'c1_hterms', label: '雇う。5人のチームと、公開を一度だけ止める権利を約束する', fx: S => { S.hire = 'terms'; adj('okafor', S.pledge === 'safe' ? 2 : 1); } },
    { id: 'c1_hire', label: S.visited.okafor ? '雇う。ただし、条件は約束できない' : '推薦どおり、雇う', fx: S => { S.hire = 'plain'; if (S.pledge === 'safe') adj('okafor', 1); } },
    { id: 'c1_nohire', label: '今回は、見送る', fx: S => { S.hire = null; } },
  ].filter(Boolean),
  next: 'hire1',
};
SC.hire1 = {
  place: ROOM,
  mode: 'cinema',
  lines: S => [
    ...(S.last === 'c1_hterms' ? [T('オカフォー', '一度だけ、ですね。その一度を使わずに済むことを祈ります。'), N('オカフォーは、手を差し出した。')] : []),
    ...(S.last === 'c1_hire' ? [S.visited.okafor ? T('オカフォー', '条件なし、ですか。……分かりました。中から言い続けます。') : N('翌朝、ヴォスは人事に、採用の連絡をするよう頼んだ。')] : []),
    ...(S.last === 'c1_nohire' ? [S.visited.okafor ? T('オカフォー', '……そうですか。残念です。どこかで、また。') : N('ヴォスは、メモを机の引き出しにしまった。')] : []),
    N('倉庫の高い窓の外が、ゆっくり暗くなっていった。'),
    S.pledge === 'speed' && TH('速さを約束した。速さは、数字にできる。数字にできるものは、いつも、ほかの何よりも先に守られる。'),
    S.pledge === 'safe' && TH('安全を約束した。手帳に書いたのは、その二文字だけだった。'),
    S.pledge === 'half' && TH('どちらとも言わなかった。言わなかった答えは、いつか、誰かが代わりに決める。'),
  ],
  next: '__end',
};

/* ----- 移動と、調べるもの ----- */
SC.w_stairs = {
  lines: S => [N('屋上へ続く階段だ。')],
  choices: [
    { label: '屋上へ上がる', time: '2分', noEcho: true, fx: S => { S.travel = { to: 'whroof', arrive: 'stairs' }; S.pend += 2; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_stairsDown = {
  lines: S => [N('倉庫に戻る階段だ。')],
  choices: [
    { label: '倉庫へ下りる', time: '2分', noEcho: true, fx: S => { S.travel = { to: 'wh', arrive: 'stairs' }; S.pend += 2; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_street = {
  lines: S => [N('倉庫の出口だ。外には、面談に向かう車が待っている。'), N(`出発の予定まで、あと${durJ(LEAVE - S.clock)}。`)],
  choices: [
    { label: 'もう出かける', sub: '面談に向かいます', noEcho: true, next: 'car1' },
    { label: 'まだ行かない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_vdesk = { lines: S => [N('ヴォスの机。面談の資料の表紙に、「ハルシオン・ラボ　2025」とだけ書いてある。'), N(`出発まで、あと${durJ(LEAVE - S.clock)}。`)], next: 'hub' };
SC.w_mtable = { lines: S => [N('会議室の机。前の会議のコーヒーの輪じみが、まだ残っている。')], next: 'hub' };
SC.w_wrack = { lines: S => [N('借りもののサーバーの棚。最初の製品は、この数台で動いている。'), N('研究に使う計算資源は、ほとんどがよその会社のものだ。')], next: 'hub' };
SC.w_whiteboard = { lines: S => [N('ホワイトボードに、誰かの字で「人間並みのAI　2027？」と書いてある。その下に、別の字で「確かめ方は？」')], next: 'hub' };
SC.w_coffee = { lines: S => [N('給湯の一角。コーヒーメーカーの横に、社員の名前を書いたマグが80個並んでいる。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。紙コップに、誰かがカワセミの絵を描いている。')], next: 'hub' };
SC.w_printer = { lines: S => [N('古いプリンター。面談の資料を、今朝3回刷り直した。')], next: 'hub' };
SC.w_boxes = { lines: S => [N('段ボール箱が積んである。倉庫を借りたときから、誰も開けていない。')], next: 'hub' };
SC.w_logo = { lines: S => [N('壁に描かれたカワセミのロゴ。社員のひとりが、週末に塗ってくれたものだ。')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚には、AIの教科書と、SF小説が半分ずつ並んでいる。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。きょうは一本も入っていない。晴れている。')], next: 'hub' };
SC.w_bench = { lines: S => [N('屋上の古いベンチ。ここに座るのは、もう少しあとにしよう。')], next: 'hub' };
SC.w_emp1 = { lines: S => [T('社員', '3時の面談、うまくいくといいですね。……給料、来年も出ますよね？')], next: 'hub' };
SC.w_emp2 = { lines: S => [T('社員', 'メリディアンから、また誘いの連絡が来ました。もちろん断りましたよ。今のところは。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_okafor = { lines: S => [T('オカフォー', '面談の結果を、待っています。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '速さだぞ、ダニエル。')], next: 'hub' };
SC.after_ramirez = { lines: S => [T('ラミレス', '行ってらっしゃい、CEO。')], next: 'hub' };
SC.after_acct = { lines: S => [T('エレン', '4か月です。忘れないでください。')], next: 'hub' };
SC.after_roof = { lines: S => [N('もう、十分に考えた。')], next: 'hub' };
SC.late_okafor = { lines: S => [T('オカフォー', '面接には、もう時間が足りないようですね。お帰りを待っています。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', 'もう出る時間だろう。車で考えろ。')], next: 'hub' };
SC.late_ramirez = { lines: S => [T('ラミレス', '車、もう来てますよ。')], next: 'hub' };
SC.late_acct = { lines: S => [T('エレン', '数字の話は、帰ってからにしましょう。')], next: 'hub' };
SC.late_roof = { lines: S => [N('屋上で考えている時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { speed: 'e1_speed', safe: 'e1_safe', half: 'e1_half' }[S.pledge];
}
const hireLine = S => (S.hire
  ? (S.hire === 'terms' ? 'オカフォーは翌週から、倉庫の隅の机で働きはじめた。5人のチームと、一度だけの権利が約束されていた。' : 'オカフォーは翌週から、倉庫の隅の机で働きはじめた。チームは、最初は彼女ひとりだった。')
  : 'オカフォーは、その月のうちにメリディアンに入った。');
export const ENDINGS = {
  e1_speed: { title: '最速の約束', lines: S => [
    'ハルシオンは満額の出資を受け、研究者を倍に増やした。',
    '投資家への報告書には、毎月「速さ」の文字が並ぶようになった。',
    hireLine(S),
  ] },
  e1_safe: { title: '安全の約束', lines: S => [
    S.f.numbers ? 'ハルシオンは7割の出資を受けた。安全を約束した研究所として、名前が知られはじめた。' : 'ハルシオンは半分の出資しか受けられなかった。取締役の何人かは、その日の約束を「甘い」と言った。',
    'それでも、約束は議事録に残った。',
    hireLine(S),
  ] },
  e1_half: { title: '半分の出資', lines: S => [
    'ハルシオンは半分の出資を受け、どちらとも言わないまま研究を続けた。',
    'メリディアンとの差は、少しずつ縮んでいった。',
    hireLine(S),
  ] },
};
export const closing = S => ['同じころ、北京では、国の後押しを受けたAI計画「天衡」が動きはじめていた。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    from: 'ch1', pledge: S.pledge,
    board: S.board, gideon: S.gideon, okafor: S.okafor, gapMD: S.gapMD,
    okaforAt: S.hire ? 'halcyon' : 'md', vetoRight: S.hire === 'terms',
    ramirezOld: !!S.f.ramirezOld,
  };
}
export function carrySummary(S) {
  return [
    { speed: '投資家に「最速」を約束した（第4章で、公開を早めろという声が強い）', safe: '投資家に「安全」を約束した', half: '投資家に何も約束しなかった' }[S.pledge],
    S.hire ? (S.hire === 'terms' ? 'オカフォーを、5人のチームと「一度だけ止める権利」つきで雇った' : 'オカフォーを雇った') : 'オカフォーを雇わなかった（彼女はメリディアンに入る）',
    S.f.ramirezOld ? 'ラミレスの古い職場の話を聞いた（その地下の部屋は、のちに意味を持つ）' : null,
  ].filter(Boolean);
}
