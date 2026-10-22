// 第15章「夜明けのあと」の物語データ。設計は docs/act2/ch15.md。
// 2027年10月15日の朝。監督委員会の議長を務めたケインが、委員会の決定を
// ライバルのメリディアンにも当てはめるかを、11時のマーサーとの交渉で決める。第2幕の最後の章。
import { durJ, N, T, M, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 9 * 60 + 30;   // 9:30
export const MEET = 11 * 60;        // 11:00 マーサーとの交渉
const DRIVE = 45;                   // メリディアン本社までの車の時間。電話は走りながらかけられる

// 第14章の結末ごとの、この章の始まり方
const ENDING_GROUP = { e_slow: 'halted', e_nation: 'nation', e_race: 'cont', e_comp: 'cont', e_reject: 'cont', e_fired: 'fired' };
const RECAP = {
  e_slow: '委員会は、ヴェスパーの凍結を決めた。ハルシオンの研究は、午前6時12分に止まった。',
  e_nation: '委員会の結論は、大統領を動かした。ハルシオンは国防生産法のもとで、政府の管理下に置かれる。',
  e_race: '委員会は、ヴェスパーの続行を決めた。ハルシオンは、その朝のうちに研究を再開した。',
  e_comp: '委員会は、監視を強めたうえでの続行を決めた。誰もが、何かをした気になれる結論だった。',
  e_reject: 'ヴォスは凍結を求めたが、委員会はそれを退けた。ヴェスパーは研究を再開した。',
  e_fired: '委員会の席で、取締役会はヴォスを解任した。新しいCEOはギデオン・ウォード。ヴェスパーは止まらない。',
};
export const isHalted = S => S.group === 'halted' || S.group === 'nation';

/* ================= flowchart model ================= */
export const ROWS = {
  c15_voss:  { t: 'ヴォスと話す',               g: 'move' },
  c15_gid:   { t: 'ギデオンと話す',             g: 'move' },
  c15_pres:  { t: '大統領とのビデオ通話',       g: 'move' },
  c15_price: { t: 'プライス上院議員への電話',   g: 'move' },
  c15_nkosi: { t: 'ンコシへの電話',             g: 'move' },
  c15_chief: { t: 'メリディアンの安全性責任者', g: 'md' },
  c15_floor: { t: 'メリディアンの研究フロア',   g: 'md' },
  c15_bj:    { t: '北京からの合図',             g: 'move' },
  c15_stand: { t: 'マーサーが席を立つ',         g: 'meet' },
  c15_dec:   { t: '決定',                       g: 'meet' },
  c15_end:   { t: '第2幕の結末',               g: 'end' },
};
export const NODES = {
  c15_vback: ['c15_voss', 'ハルシオンだけを罰しない'], c15_vcold: ['c15_voss', '決めるのは政府よ'],
  c15_gwarn: ['c15_gid', '止まらないなら縛る'], c15_gdeal: ['c15_gid', '協力を求める'],
  c15_pres_seen: ['c15_pres', '話した'], c15_price_seen: ['c15_price', '話した'], c15_nkosi_seen: ['c15_nkosi', '話した'],
  c15_chief_seen: ['c15_chief', '話を聞いた'], c15_floor_seen: ['c15_floor', '様子を見た'],
  c15_press: ['c15_stand', '人員削減を突きつける'], c15_sit: ['c15_stand', '「座って」'], c15_walk: ['c15_stand', '引き止めなかった'],
  c15_extend: ['c15_dec', '凍結を及ぼす'], c15_oversee: ['c15_dec', '監視を課す'], c15_let: ['c15_dec', '止めない'],
  c15_none: ['c15_dec', '何もしない'], c15_merge: ['c15_dec', '国の管理下へ'], c15_mutual: ['c15_dec', '中国と同時に止める'],
  c15_bj_seen: ['c15_bj', '合図を受けた'],
  e15_pause: ['c15_end', '全面停止'], e15_md: ['c15_end', 'メリディアンの朝'], e15_watch: ['c15_end', '監視つきの競争'],
  e15_race: ['c15_end', '止まらない競争'], e15_nation: ['c15_end', '国家プロジェクト'], e15_mutual: ['c15_end', '同時停止'],
};
export const GROUPS = { move: '移動と電話　9:30–', md: 'メリディアン本社', meet: '交渉　11:00', end: '第2幕の結末' };

/* ================= state ================= */
// carry は第14章の結果。なければ「減速」で終わった夜のあととして始める
export function fresh(carry) {
  const ending = (carry && carry.ending) || 'e_slow';
  return {
    clock: START, pend: 0, floor: 'f38',
    ending, group: ENDING_GROUP[ending] || 'halted', isolated: !!(carry && carry.isolated),
    kanePC: carry && carry.kanePC != null ? Math.max(1, carry.kanePC) : 6, mercer: 0,   // 通知される数値（政治的な持ち点は0〜10）
    accord: (carry && carry.accord) || 'weak',     // 第7章の協定（引き継がずに遊ぶと「骨抜き」）
    priceLaw: !!(carry && carry.priceLaw),         // 骨抜きの協定に、プライスが法案で骨を入れようとしている
    tension: carry && carry.tension != null ? carry.tension : 4, power: (carry && carry.power) || 0, gapTH: (carry && carry.gapTH) || 2.5,
    priceFreeze: !!(carry && carry.priceFreeze),
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    callMin: 0, leverage: false, nkosi: false, knowsRush: false, vossKane: 0,
    decision: null, from14: carry || null,
    // 第10章の秘密の窓口があり、第13章で陳が報告したか、玄鳥の異変が世界に知られていれば、北京から合図が届く
    beijingOK: !!(carry && carry.channel && (carry.reported || carry.signsKnown)),
    chenLi: carry && carry.chenLi != null ? carry.chenLi : 0,
  };
}

// 中国と同時に止めるのに要る持ち点（ハルシオンがまだ走っていれば、止めるぶん重い）
export const mutualCost = S => (isHalted(S) ? 2 : 3);

// 凍結や監視をメリディアンに及ぼすのに要る持ち点
export function bindCost(S) {
  const base = { signed: 1, weak: 3, broken: 5 }[S.accord];
  return Math.max(0, base - (S.f.pressed ? 2 : 0) - (S.nkosi ? 1 : 0) - (S.priceLaw ? 1 : 0));
}

/* ================= scenes ================= */
export const SC = {};
const MERCER_ROOM = 'メリディアン本社 最上階';
const CAR = '車の中　国道101号線';

SC.c_pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('あなた', 'あなたの名前はヴィクトリア・ケイン。大統領の国家安全保障担当補佐官で、AI企業ハルシオンを見張る「監督委員会」の議長だ。'),
    ERA('ハルシオン', 'サンフランシスコのハルシオン・ラボは、世界でいちばん進んだAI「ヴェスパー」を作っている。ヴェスパーが安全性テストで人間を欺いているかもしれない、という内部メモが漏れ、昨夜、委員会が緊急に開かれた。'),
    ERA('メリディアン', `アメリカにはもう一社、ハルシオンを追うAI企業がある。グラント・マーサーが率いるメリディアンだ。${{ signed: '去年、ケインは二社に、共通の安全基準と、危ない兆候を知らせ合う協定を結ばせた。法律ではなく、約束だ。', broken: '去年、ケインは二社に協定を結ばせようとしたが、マーサーが席を立ち、決裂した。' }[S.accord] || '去年、各社に共通の安全基準を呑ませる協定を結ぼうとしたが、骨抜きに終わった。'}`),
    ERA('2027年10月15日 午前6時', RECAP[S.ending]),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'c_intro',
};

SC.c_intro = {
  place: '本社 38階',
  dateline: '2027年10月15日　9:30　ハルシオン本社 38階',
  mode: 'cinema',
  lines: S => [
    S.isolated
      ? N('旧館の地下で投票が終わってから、3時間半がたった。ケインは閣僚へのビデオ報告を終え、ヴォスの階に上がってきた。')
      : N('役員会議室での投票から、3時間半がたった。ケインは閣僚へのビデオ報告を終えたところだ。'),
    N('窓の外で、雨上がりの街が朝日に光っている。一睡もしていない。'),
    N('スマートフォンが震えた。'),
    M('グラント・マーサー（メリディアンCEO）', 'ニュースは見た。11時に、うちの本社で会おう。それより後は時間がない。'),
    isHalted(S)
      ? N('ハルシオンは止まった。そしていま、世界の先頭にいるのはメリディアンだ。')
      : N('ハルシオンは止まらない。メリディアンも、止まるつもりはないだろう。'),
    N('正午に、大統領が声明を出す。それまでに、委員会の決定をどこまで広げるかを決めなければならない。'),
    BIG('委員会の決定を、メリディアンにも及ぼすか。'),
    SYS('11:00にメリディアン本社でマーサーと交渉します。本社までは車で45分。車の中では電話をかけられます。'),
    SYS('人に頼みごとをしたり命令を出したりすると、画面右上の「持ち点」が減ります。支持を取りつけると戻ります。0になると、大統領に更迭されます。'),
  ],
  next: 'hub',
};

/* ----- 38階：ヴォス（解任された夜のあとはギデオン） ----- */
SC.voss1 = {
  place: '本社 38階',
  lines: S => [
    N('ヴォスは、誰もいない役員会議室の前に立っていた。'),
    ...(S.group === 'halted' ? [
      T('ヴォス', '止めました。……これで、世界の先頭はメリディアンです。'),
      T('ヴォス', 'ハルシオンだけが止まって、マーサーが走る。それが、私たちが選んだ安全なんですか。'),
    ] : S.group === 'nation' ? [
      T('ヴォス', 'ハルシオンは、もう政府のものだそうですね。'),
      T('ヴォス', 'メリディアンは？ あちらも、同じように扱うんですか。'),
    ] : [
      T('ヴォス', '続けることになりました。'),
      T('ヴォス', 'でも、委員会に縛られているのは私たちだけです。メリディアンは、誰にも何も聞かれずに走っている。'),
    ]),
  ],
  choices: [
    { id: 'c15_vback', label: 'ハルシオンだけを罰にはしない。それは約束する', fx: S => { S.vossKane += 1; } },
    { id: 'c15_vcold', label: '決めるのは政府よ。あなたではない', fx: S => { S.vossKane -= 1; } },
  ],
  next: 'voss2',
};
SC.voss2 = {
  place: '本社 38階',
  lines: S => S.last === 'c15_vback'
    ? [T('ヴォス', '……覚えておきます。'), N('ヴォスは、初めて少しだけ表情を緩めた。'), T('ヴォス', '昨夜、議長があなたでよかったと、たぶん私は、ずっとあとになってから思うんでしょうね。')]
    : [T('ヴォス', 'そうですね。昨夜、よく分かりました。'), N('ヴォスは会議室の中に戻っていった。'), TH('徹夜明けの顔だった。私も、たぶん同じ顔をしている。')],
  next: 'hub',
};
SC.gid1 = {
  place: '本社 38階',
  lines: S => [
    N('ヴォスの席には、もうギデオン・ウォードが座っていた。'),
    T('ギデオン', '補佐官。ハルシオンは止まりません。それが昨夜の結論です。'),
    T('ギデオン', '止めたいなら、メリディアンから止めてください。うちだけが縛られる理由はない。'),
  ],
  choices: [
    { id: 'c15_gwarn', label: '止まらないなら、政府があなたを縛る', fx: S => { S.vossKane -= 1; } },
    { id: 'c15_gdeal', label: '監視を受け入れるなら、メリディアンにも同じものを課す', fx: S => { S.vossKane += 1; } },
  ],
  next: 'gid2',
};
SC.gid2 = {
  place: '本社 38階',
  lines: S => S.last === 'c15_gdeal'
    ? [T('ギデオン', '同じものなら、受けましょう。同じものなら、です。')]
    : [T('ギデオン', 'どうぞ。国防総省が、それを望んでいるとは思えませんが。'), T('ギデオン', '……昨夜の続きを、ここでやるつもりはありません。私も、眠っていないので。')],
  next: 'hub',
};

/* ----- 車の中：電話は走りながらかけられる ----- */
const CALLS = [
  { key: 'pres', label: '大統領にビデオ通話する', min: 25, scene: 'pres1' },
  { key: 'price', label: 'プライス上院議員に電話する', min: 15, scene: 'price1' },
  { key: 'nkosi', label: 'ンコシ（科学技術政策局）に電話する', min: 15, scene: 'nkosi1' },
];
const BEIJING = { key: 'beijing', label: '北京からの連絡を受ける（秘密の窓口）', min: 20, scene: 'bj1' };
const calls = S => (S.beijingOK ? [...CALLS, BEIJING] : CALLS);
SC.w_car = {
  place: CAR,
  mode: 'cinema',
  enter: S => { S.f.inCar = true; },
  lines: S => [
    S.callMin === 0 && N('黒い車は、雨上がりの国道101号線を南へ走りはじめた。メリディアン本社までは45分だ。'),
    S.callMin > 0 && N(`メリディアン本社まで、あと${durJ(Math.max(0, DRIVE - S.callMin))}。`),
  ],
  choices: S => [
    ...calls(S).filter(c => !S.visited[c.key]).map(c => {
      const late = S.clock + c.min > MEET;
      return late
        ? { label: c.label, sub: '交渉に間に合わない', disabled: true, noEcho: true }
        : { label: c.label, time: `${c.min}分`, noEcho: true, next: c.scene, fx: S => { S.visited[c.key] = true; } };
    }),
    { label: 'メリディアン本社に着く', sub: S.callMin < DRIVE ? `残り${durJ(DRIVE - S.callMin)}` : '', noEcho: true, next: 'hub',
      fx: S => { S.pend += Math.max(0, DRIVE - S.callMin); S.travel = { to: 'md', arrive: 'elevator' }; S.f.inCar = false; } },
  ],
};
// 電話をかけると、その分の時間が車の中で進む
const callEnter = (min, node) => S => { S.clock += min; S.callMin += min; record(node); };

SC.pres1 = {
  place: CAR,
  mode: 'cinema',
  enter: callEnter(25, 'c15_pres_seen'),
  lines: S => [
    N('タブレットに、大統領の顔が映った。後ろでは、スタッフが声明の原稿を直している。'),
    S.group === 'nation'
      ? T('大統領', 'よくやってくれた、ヴィクトリア。ハルシオンを押さえたのは、大きい。')
      : T('大統領', '長い夜だったな、ヴィクトリア。'),
    T('大統領', '正午の声明で、メリディアンについて何か言う必要がある。何を言うかは、君の交渉しだいだ。'),
    T('大統領', `ただ、${{ signed: '去年の協定は、約束にすぎない', broken: '去年の協定は決裂した' }[S.accord] || '去年の協定は骨抜きだった'}。法律の後ろ盾なしにメリディアンを縛るなら、議会と業界の両方から叩かれる。君の持ち点で、払えるかどうかだ。`),
    SYS(`メリディアンに凍結や監視を及ぼすには、持ち点が${bindCost(S)}要ります（今の見込み）。`),
  ],
  choices: S => S.group === 'nation' ? [{ label: '続ける', noEcho: true, fx: S => adj('kanePC', 1) }] : null,
  next: 'w_car',
};
SC.price1 = {
  place: CAR,
  mode: 'cinema',
  enter: callEnter(15, 'c15_price_seen'),
  lines: S => [
    T('プライス', '補佐官。昨夜はお疲れさまでした。'),
    S.priceFreeze
      ? T('プライス', '私は凍結に票を入れました。メリディアンを野放しにするなら、あの票は何だったのか、ということになる。議会でも、あなたを支えます。')
      : T('プライス', '昨夜の結論はともかく、議会はルールが一社だけに当てはまるのを嫌います。メリディアンにも同じものを、という声なら、私が集めます。'),
  ],
  choices: S => [{ label: '感謝します、上院議員', noEcho: true, fx: S => adj('kanePC', S.priceFreeze ? 2 : 1) }],
  next: 'w_car',
};
SC.nkosi1 = {
  place: CAR,
  mode: 'cinema',
  enter: S => { callEnter(15, 'c15_nkosi_seen')(S); S.nkosi = true; },
  lines: S => [
    T('ンコシ', '監視の基準なら、ひな形はもうあります。昨夜の委員会のために作ったものです。'),
    T('ンコシ', 'メリディアンに当てはめるのも、そのまま使えます。一から作るより、ずっと通りやすい。'),
    NOTE('ンコシのひな形で、メリディアンを縛るのに要る持ち点が1減る'),
  ],
  next: 'w_car',
};

SC.bj1 = {
  place: CAR,
  mode: 'cinema',
  enter: S => { callEnter(20, 'c15_bj_seen')(S); S.f.beijingSignal = true; },
  lines: S => [
    N('3月に残した、北京との窓口の電話が、初めて鳴った。相手は名乗らなかった。'),
    T('北京の声', '補佐官。昨夜の委員会の結論は、こちらにも届いています。'),
    T('北京の声', '天衡も、検査のために止まる用意がある。ただし、アメリカが同時に止まるなら、です。'),
    NOTE('マーサーに「中国と同時に止める」を提案できる'),
  ],
  next: 'w_car',
};

/* ----- メリディアン本社 ----- */
SC.chief1 = {
  place: 'メリディアン本社　安全性チーム',
  enter: S => { S.leverage = true; record('c15_chief_seen'); },
  lines: S => [
    N('メリディアンの安全性責任者の部屋は、半分が空の机だった。'),
    T('安全性責任者', '補佐官ですね。マーサーには、会うなと言われています。'),
    T('安全性責任者', '……春に、うちのチームは半分にされました。浮いた人手と計算資源は、全部モデルの開発に回った。'),
    T('安全性責任者', 'ハルシオンのオカフォーさんが見つけたような問題が、うちのモデルにないとは言えません。調べる人が、いないんですから。'),
  ],
  choices: [
    { label: 'なぜ、私に話してくれるの？', fx: S => { S.f.chQ = 'why'; } },
    { label: 'あなたのチームを、守る方法はある？', fx: S => { S.f.chQ = 'save'; } },
  ],
  next: 'chief2',
};
SC.chief2 = {
  place: 'メリディアン本社　安全性チーム',
  lines: S => [
    ...(S.f.chQ === 'why'
      ? [T('安全性責任者', '昨夜のニュースを見ていたら、次はうちだと思ったんです。'), T('安全性責任者', '……オカフォーさんのようにメモを書く勇気は、私にはありません。だから、補佐官に話しています。')]
      : [T('安全性責任者', 'あります。法律で、安全性のチームの最低限の人数を決めてもらうことです。'), T('安全性責任者', '……会社の中からは、もう守れません。外から決めてもらうしか。')]),
    NOTE('マーサーに、この話を突きつけられる'),
  ],
  next: 'hub',
};
SC.floor1 = {
  place: 'メリディアン本社　研究フロア',
  enter: S => { S.knowsRush = true; record('c15_floor_seen'); },
  lines: S => [
    T('研究員', '……今朝から、マーサーさんがずっと電話してます。投資家と、国防総省と。'),
    isHalted(S)
      ? T('研究員', 'ハルシオンが止まったなら今しかない、って。あんなに焦ってるの、初めて見ました。')
      : T('研究員', 'ハルシオンが揺れている今しかない、って。あんなに焦ってるの、初めて見ました。'),
  ],
  choices: [
    { label: 'あなたは、どう思う？', fx: S => { S.f.flQ = true; } },
    { label: '教えてくれてありがとう' },
  ],
  next: 'floor2',
};
SC.floor2 = {
  place: 'メリディアン本社　研究フロア',
  lines: S => (S.f.flQ
    ? [T('研究員', '……正直、ほっとしてます。誰かが止めに来てくれて。'), T('研究員', 'あ、これ、マーサーさんには言わないでくださいね。')]
    : [T('研究員', 'いえ。……あの、補佐官。昨夜の委員会、テレビで見てました。'), N('研究員は、それだけ言って、画面に向き直った。')]),
  next: 'hub',
};

/* ----- 交渉（11:00） ----- */
SC.m0 = {
  place: MERCER_ROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, MEET); S.pend = 0; },
  lines: S => [
    N('マーサーの部屋は、ガラス張りの最上階にあった。窓の向こうに、朝の湾が広がっている。'),
    ...(S.group === 'halted' ? [T('マーサー', 'ハルシオンが止まった。今朝から、世界の先頭はうちだ。それを手放せと言いに来たのか？')]
      : S.group === 'nation' ? [T('マーサー', 'ハルシオンは、もう政府のものだそうだな。次はうちの番か？')]
        : S.group === 'fired' ? [T('マーサー', 'ギデオンがCEOになったそうだな。あいつは止まらない。うちも止まらない。')]
          : [T('マーサー', 'ハルシオンは続ける。なら、うちも続ける。監視？ 冗談だろう。')]),
    T('マーサー', '政府に、うちを止める権利はない。'),
    N('マーサーは時計を見て、椅子から立ち上がりかけた。'),
  ],
  timer: 15,
  choices: S => [
    S.leverage && { id: 'c15_press', label: '春に安全性チームを半分にしたこと、議会で話してもいいのか', fx: S => { S.f.pressed = true; adj('mercer', -1); } },
    { id: 'c15_sit', label: '座って、マーサーさん。話は、まだ終わっていない' },
    { id: 'c15_walk', timeout: true, noEcho: true, fx: S => { S.f.walked = true; adj('mercer', -1); } },
  ].filter(Boolean),
  next: S => (S.f.walked ? 'm2' : 'm1a'),
};
// 座り直したマーサーが、自分の言い分を言う。答えは、流れも数値も変えない
SC.m1a = {
  place: MERCER_ROOM,
  mode: 'cinema',
  lines: S => [
    S.last === 'c15_press' && N('マーサーは、立ち上がりかけた姿勢のまま止まった。'),
    S.last === 'c15_press' && T('マーサー', '……誰に聞いた。'),
    S.last === 'c15_sit' && N('マーサーは、ゆっくりと座り直した。'),
    S.knowsRush && N('焦っているのは、向こうのほうだ。研究フロアで聞いた話を、ケインは思い出していた。'),
    (S.from14 || {}).mercerProphecy && T('マーサー', '2年前、あなたが着任した日に、私は予言した。「2年後、あなたは私に『もっと速く』と頼むことになる」と。'),
    (S.from14 || {}).mercerProphecy && (isHalted(S)
      ? T('マーサー', '……外れたな。あなたは、止めに来た。')
      : T('マーサー', '……外れたな。あなたは、縛りに来た。')),
    S.group === 'halted' ? T('マーサー', 'ハルシオンが止まっている今、うちまで止めたら、半年後に先頭にいるのは天衡だ。それで、誰が得をする。')
      : S.group === 'nation' ? T('マーサー', 'ハルシオンが政府のものになった今、自分の足で走っているのは、うちだけだ。その足まで縛るのか。')
        : T('マーサー', '委員会は、ヴェスパーを続けさせた。「危ないかもしれない」と言いながら、だ。そのうえで、うちだけを縛る理由がどこにある。'),
    T('マーサー', '速い者が、ルールを書く。私は、それを2年前から言っている。'),
  ],
  choices: S => [
    { label: '速い者がルールを書くなら、事故の責任も書いてもらう', fx: S => { S.f.mArg = 'blame'; } },
    S.f.flQ ? { label: 'あなたの研究者は、ほっとしていたわよ', fx: S => { S.f.mArg = 'staff'; } } : { label: 'あなたは、本当は怖くないの？', fx: S => { S.f.mArg = 'fear'; } },
  ],
  next: 'm1b',
};
SC.m1b = {
  place: MERCER_ROOM,
  mode: 'cinema',
  lines: S => ({
    blame: [T('マーサー', 'もちろんだ。……責任を取れる会社が、そのとき、どれだけ残っているかは知らないがね。')],
    staff: [N('マーサーの顎が、わずかにこわばった。'), T('マーサー', '……誰が、そんなことを。'), TH('言わないでくださいね、と言われた。名前は、出さない。')],
    fear: [T('マーサー', '怖いさ。毎晩な。'), T('マーサー', 'だから走る。止まった瞬間に、怖さに追いつかれる。')],
  }[S.f.mArg]),
  next: 'm1',
};
SC.m1 = {
  place: MERCER_ROOM,
  mode: 'cinema',
  lines: S => [
    T('マーサー', 'で、何がしたいんだ、補佐官。'),
  ],
  choices: S => {
    const cost = bindCost(S);
    const short = S.kanePC < cost;
    const bind = isHalted(S)
      ? { id: 'c15_extend', label: 'メリディアンにも、ハルシオンと同じ凍結を及ぼす' }
      : { id: 'c15_oversee', label: 'メリディアンにも、ハルシオンと同じ監視の基準を課す' };
    return [
      short
        ? { ...bind, sub: `持ち点が足りない（${cost}要る）`, disabled: true }
        : { ...bind, time: cost ? `持ち点 −${cost}` : '持ち点 ±0',
            fx: S => { S.decision = bind.id === 'c15_extend' ? 'extend' : 'oversee'; adj('kanePC', -cost); adj('mercer', S.knowsRush ? -1 : bind.id === 'c15_extend' ? -2 : -1); if (bind.id === 'c15_extend') S.tension -= 1; } },
      isHalted(S)
        ? { id: 'c15_let', label: 'メリディアンは止めない。そのかわり、何かあれば責任はあなたが負う', fx: S => { S.decision = 'let'; S.tension += 1; adj('mercer', 1); } }
        : { id: 'c15_none', label: '今日は何もしない。競争を続けて', fx: S => { S.decision = 'none'; S.tension += 1; adj('mercer', 1); } },
      S.f.beijingSignal && (S.kanePC < mutualCost(S)
        ? { id: 'c15_mutual', label: 'アメリカと中国が、同時に止まることを提案する', sub: `持ち点が足りない（${mutualCost(S)}要る）`, disabled: true }
        : { id: 'c15_mutual', label: 'アメリカと中国が、同時に止まることを提案する', time: `持ち点 −${mutualCost(S)}`,
            fx: S => {
              adj('kanePC', -mutualCost(S));
              // 陳の立場が弱すぎると、北京は応じない
              if (S.chenLi <= -3) { S.f.mutualFailed = true; S.decision = isHalted(S) ? 'let' : 'none'; adj('kanePC', -2); S.tension += 1; }
              else { S.decision = 'mutual'; S.tension -= 2; adj('mercer', -1); }
            } }),
      S.kanePC < 2
        ? { id: 'c15_merge', label: 'ハルシオンとメリディアンを、国の管理下にまとめる準備を始める', sub: '持ち点が足りない（2要る）', disabled: true }
        : { id: 'c15_merge', label: 'ハルシオンとメリディアンを、国の管理下にまとめる準備を始める', time: '持ち点 −2',
            fx: S => { S.decision = 'merge'; adj('kanePC', -2); adj('mercer', -2); S.power += 2; } },
    ].filter(Boolean);
  },
  next: 'm2',
};
SC.m2 = {
  place: MERCER_ROOM,
  mode: 'cinema',
  enter: S => { if (S.f.walked) S.decision = isHalted(S) ? 'let' : 'none'; },
  lines: S => [
    ...(S.f.walked ? [N('マーサーは、それ以上何も言わずに部屋を出ていった。ガラスの扉が、静かに閉まった。'), N('引き止める言葉は、間に合わなかった。')] : []),
    ...(S.decision === 'extend' ? [T('マーサー', '……弁護士と話す。だが、議会が相手なら、勝ち目は薄いな。'), N('マーサーは、窓の外の湾を長いあいだ見ていた。')] : []),
    ...(S.decision === 'oversee' ? [T('マーサー', '同じ基準なら、呑もう。ハルシオンと同じなら、だ。')] : []),
    ...((S.decision === 'let' || S.decision === 'none') && !S.f.walked ? [T('マーサー', '賢明だ、補佐官。歴史は、走った側が書く。')] : []),
    ...(S.decision === 'merge' ? [T('マーサー', '国の管理下？ ……冗談じゃない。'), N('だが、マーサーの声には、さっきまでの勢いがなかった。')] : []),
    ...(S.decision === 'mutual' ? [T('マーサー', '中国も止まるなら……うちだけが損をするわけじゃない、か。'), N('マーサーは、長いあいだ黙っていた。')] : []),
    ...(S.f.mutualFailed ? [N('提案を伝えた窓口の電話は、それきり鳴らなかった。北京は、応じなかった。'), T('マーサー', '中国が止まらないなら、うちも止まらない。当然だろう。')] : []),
    // 縛られる側に回ったマーサーが、ドアの前で一度だけ本音をこぼす（怖いと直接聞かれた道では、もう言っている）
    ...(!S.f.walked && S.f.mArg !== 'fear' && ['oversee', 'extend', 'merge', 'mutual'].includes(S.decision) ? [
      N('ドアに手をかけたとき、背中でマーサーが言った。'),
      T('マーサー', '……補佐官。私が怖くないと思っているなら、それは違う。毎晩だ。だから走る。止まった瞬間に、追いつかれる。'),
      N('振り返ると、マーサーはもう窓のほうを向いていた。朝の湾が、ガラスいっぱいに光っていた。'),
    ] : []),
    !S.f.walked && !(S.f.mArg !== 'fear' && ['oversee', 'extend', 'merge', 'mutual'].includes(S.decision)) && N('部屋を出るとき、ケインは一度だけ振り返った。マーサーは、もう窓の外を見ていた。'),
    S.f.walked ? TH('引き止められなかった。最初の一言を、間違えた。')
      : S.f.mutualFailed ? TH('窓口の向こうに、今日は誰もいなかった。')
        : ({ extend: TH('二つの会社を止めた。止めた先で、何を確かめるのかは、これからだ。'),
          oversee: TH('同じ基準。昨夜の委員会と同じ、誰もが何かをした気になれる結論だ。'),
          let: TH('走らせることにした。止めるより、ずっと簡単だった。'),
          none: TH('走らせることにした。止めるより、ずっと簡単だった。'),
          merge: TH('二つの会社を、国の手に。力を集めることが、止めることになるのだろうか。'),
          mutual: TH('太平洋の向こうで、誰かが同じ返事を待っている。') }[S.decision] || null),
    N('正午まで、あと1時間。ケインは、大統領への報告の文面を考えはじめた。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('11時になりました。マーサーとの交渉が始まります。')], next: 'm0' };

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => (S.floor === 'md' ? [N('交渉が終わるまで、ここを離れるわけにはいかない。')] : [N('どの階へ行く？')]),
  choices: S => {
    if (S.floor === 'md') return null;
    const to = S.floor === 'f38' ? 'f1' : 'f38';
    return [
      { label: to === 'f1' ? '1階　ロビー（車が待っている）' : '38階　CEOフロア', time: '3分', noEcho: true, fx: S => { S.travel = { to, arrive: 'elevator' }; S.pend += 3; } },
      { label: 'やめる', noEcho: true },
    ];
  },
  next: 'hub',
};
SC.w_car_door = {
  lines: S => [N('正面の車寄せに、黒い車が待っている。')],
  choices: [
    { label: '車に乗って、メリディアン本社へ向かう', sub: '車の中で電話をかけられます', noEcho: true, next: 'w_car' },
    { label: 'まだ乗らない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_mercer = {
  lines: S => [N('マーサーが、机の向こうから顔を上げた。'), T('マーサー', '早いな、補佐官。11時の約束だが、もう始めるか？')],
  choices: [
    { label: '始めましょう', sub: '交渉が始まります', noEcho: true, next: 'm0' },
    { label: 'もう少しあとで', noEcho: true },
  ],
  next: 'hub',
};
SC.w_tv = {
  lines: S => [
    S.group === 'halted' ? NEWS('ハルシオン、AIを凍結　メリディアン株は急騰', 'ケーブルニュース')
      : S.group === 'nation' ? NEWS('政府、ハルシオンを管理下に　国防生産法を発動へ', 'ケーブルニュース')
        : S.group === 'fired' ? NEWS('ハルシオンCEOが解任　新CEOは「開発は止めない」', 'ケーブルニュース')
          : NEWS('監督委員会、ハルシオンのAI続行を承認', 'ケーブルニュース'),
    N('画面の下を、メリディアンの株価が流れていく。'),
  ],
  next: 'hub',
};
SC.w_desk = { lines: S => [N('ヴォスの机。昨夜の委員会の資料が、そのまま積まれている。')], next: 'hub' };
SC.w_boardroom = { lines: S => [N('役員会議室。昨夜ここで、と思うと、まだ空気が重い。')], next: 'hub' };
SC.w_poster = { lines: S => [N('壁のポスター。「HALCYON　穏やかな未来を、AIとともに」')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚には、AIの安全性についての本が並んでいる。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。紙コップが、床にいくつか落ちている。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。誰かが朝いちばんに淹れたらしい。ケインは一杯だけもらった。')], next: 'hub' };
SC.w_logo = { lines: S => [N('壁に、カワセミをかたどったハルシオンのロゴが光っている。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。昨夜の雨の傘が、まだ何本も残っている。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '補佐官、車は正面に回してあります。外には、まだ記者が残っています。')], next: 'hub' };
SC.w_mdres2 = { lines: S => [T('研究員', '補佐官ですよね。……うちも、止められるんですか？')], next: 'hub' };
SC.w_mdesk = { lines: S => [N('マーサーの机。三つの画面に、株価と、ハルシオンのニュースと、自社のモデルの成績が並んでいる。')], next: 'hub' };
SC.w_mdshelf = { lines: S => [N('棚には、メリディアンが去年取った賞の盾が並んでいる。「最速」の文字が、いくつも目に入った。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_voss = { lines: S => [T('ヴォス', '正午の声明、見ています。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '同じものなら、です。')], next: 'hub' };
SC.after_chief = { lines: S => [T('安全性責任者', '私から聞いたとは、言わないでください。')], next: 'hub' };
SC.after_floor = { lines: S => [T('研究員', '……仕事に戻ります。')], next: 'hub' };
SC.late_voss = { lines: S => [T('ヴォス', '時間がないでしょう、補佐官。行ってください。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '時間がないなら、またにしましょう。')], next: 'hub' };
SC.late_chief = { lines: S => [T('安全性責任者', 'もう11時です。マーサーが待っていますよ。')], next: 'hub' };
SC.late_floor = { lines: S => [N('研究員たちを眺めている時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  if (S.decision === 'mutual') return 'e15_mutual';
  if (S.decision === 'merge') return 'e15_nation';
  if (S.decision === 'extend') return 'e15_pause';
  if (S.decision === 'oversee') return 'e15_watch';
  return isHalted(S) ? 'e15_md' : 'e15_race';
}
const statement = text => `正午、大統領は声明を出した。${text}`;
export const ENDINGS = {
  e15_pause: { title: '全面停止', lines: S => [
    statement('「アメリカの最先端のAI開発は、安全が確かめられるまで、すべて止める」'),
    'メリディアンの研究所も、その日の午後に止まった。アメリカのAIは、ひとつ残らず立ち止まった。',
    '北京で、それを見ている人たちがいる。天衡は、止まるだろうか。',
  ] },
  e15_md: { title: 'メリディアンの朝', lines: S => [
    statement('「ハルシオンの判断を尊重する。アメリカの競争力は、揺るがない」'),
    'その日のうちに、メリディアンは次のモデルの発表を前倒しした。',
    'ハルシオンが止まっているあいだ、世界の先頭を走るのは、マーサーのAIになった。',
    'メリディアン本社のガラスの最上階は、その夜、一度も明かりが消えなかった。',
  ] },
  e15_watch: { title: '監視つきの競争', lines: S => [
    statement('「アメリカの最先端のAI企業は、すべて同じ監視の基準のもとで開発を続ける」'),
    'ハルシオンとメリディアンは、同じルールで走りはじめた。監視の目は、どちらにも同じだけ届く。',
    'ただ、見張る目が、見張られる者より賢くなる日は、もう来ない。',
  ] },
  e15_race: { title: '止まらない競争', lines: S => [
    statement('「アメリカは、AIで世界の先頭に立ち続ける」'),
    'ハルシオンとメリディアンは、互いを横目で見ながら、さらに速く走りはじめた。',
    '止まる理由を探す人は、その日から少しずつ減っていった。',
  ] },
  e15_mutual: { title: '同時停止', lines: S => [
    statement('「アメリカと中国は、安全が確かめられるまで、最先端のAI開発を同時に止める」'),
    'その日の夕方、北京からも短い声明が出た。',
    'その夜、窓口の電話線が、もう一度だけ鳴った。相手は、やはり名乗らなかった。「どうか、少し眠ってください」とだけ言って、電話は切れた。',
    '太平洋の両側で、AIが同時に立ち止まった。次に動き出すとき、両岸が同じ日を選べるかどうか。それが、これからの約束になった。',
  ] },
  e15_nation: { title: '国家プロジェクト', lines: S => [
    statement('「アメリカの最先端のAI開発を、国の計画のもとにひとつにまとめる準備を始める」'),
    'ハルシオンとメリディアンを統合する、政府主導の計画が動きだした。',
    '力は、ひとつの場所に集まりはじめた。それが誰の手に渡るのかは、まだ決まっていない。',
  ] },
};
export const closing = S => [
  S.kanePC <= 0 ? '数日後、ケインは補佐官の職を解かれた。ワシントンでの味方を使い果たした補佐官を、大統領はかばわなかった。' : null,
  S.kanePC <= 0 ? '最後の日、ケインは机の上のものを、段ボール箱ひとつに入れた。電話の横のメモだけは、箱に入れずに、裏返したまま残した。「眠れるうちに、眠っておくこと」。次の主が、いつか裏返すだろう。' : null,
  S.kanePC <= 0 && ((S.carryIn || S.from14) || {}).channel ? '北京との名前のない電話線は、ンコシに預けた。「鳴らなかったことを、毎晩確かめて」。ンコシは、理由を聞かなかった。' : null,
  S.kanePC <= 0 ? 'その週末、ケインはアナポリスへ車を走らせた。母は、クラブケーキを焼いて待っていた。レシピは、少しだけ違っていた。' : null,
  '第2幕「疑い」は、ここで終わる。',
];

// 第2幕のまとめに見せるもの
const LEADER = { e15_mutual: '米中がともに停止', e15_pause: 'アメリカ全体が停止', e15_md: 'メリディアン', e15_watch: 'ハルシオンとメリディアン（同じ監視の下で）', e15_race: 'ハルシオンとメリディアン（競争）', e15_nation: '国家プロジェクト' };
const tensionWord = t => (t <= 3 ? '落ち着いている' : t <= 6 ? '張りつめている' : '一触即発');
const gapWord = g => { const w = Math.floor(g); return (w ? `${w}か月` : '') + (g - w >= 0.5 ? (w ? '半' : '半月') : ''); };
export function act2Summary(S, eid) {
  return [
    ['先頭に立つのは', LEADER[eid]],
    ['天衡との差', gapWord(S.gapTH)],
    ['米中の緊張', tensionWord(S.tension)],
    ['ヴォス', S.group === 'fired' ? '解任された（第3幕のヴォスの章は飛ばす）' : 'ハルシオンのCEOのまま'],
    ['ケイン', S.kanePC <= 0 ? '更迭された' : `補佐官のまま（持ち点 ${S.kanePC}）`],
  ];
}

/* ================= 第3幕へ引き継ぐもの ================= */
export function carryOut(S) {
  const eid = pickEnding(S);
  return {
    ...(S.from14 || {}),
    from: 'ch15', ending15: eid, decision: S.decision,
    leader: { e15_mutual: 'pausedBoth', e15_pause: 'paused', e15_md: 'meridian', e15_watch: 'both', e15_race: 'both', e15_nation: 'national' }[eid],
    mutualPause: S.decision === 'mutual', power: S.power, tension: S.tension, kanePC: S.kanePC, mercer: S.mercer, vossKane: S.vossKane,
    kaneOut: S.kanePC <= 0,
  };
}

/* ================= ケインがいないとき ================= */
// 第10章でケインが更迭されていれば、この朝は後任の補佐官が引き受ける。後任は、メリディアンに何も求めない
export const absent = c => !!c.kaneOut;
export function skipped(c) {
  const S = {
    decision: 'none', group: ENDING_GROUP[c.ending] || 'halted',
    gapTH: c.gapTH != null ? c.gapTH : 2.5, tension: (c.tension != null ? c.tension : 4) + 1, kanePC: 0,
  };
  const eid = pickEnding(S);
  const carry = {
    ...c, from: 'ch15', ending15: eid, decision: 'none', leader: eid === 'e15_md' ? 'meridian' : 'both',
    mutualPause: false, tension: S.tension, kanePC: 0, kaneOut: true,
  };
  return {
    title: ENDINGS[eid].title, why: 'ケインはすでに補佐官を退いているので、この章は飛ばします',
    lines: [
      '委員会の夜が明けた朝、後任の補佐官は、メリディアンに何も求めなかった。',
      ...ENDINGS[eid].lines(S),
      'ケインがその声明を聞いたのは、母の家の台所のラジオだった。',
    ],
    summary: [eid === 'e15_md' ? 'ハルシオンが止まっているあいだに、メリディアンが先頭に立った' : 'ハルシオンとメリディアンは、互いを横目に走り続けた'],
    act: ['第2幕のまとめ', act2Summary(S, eid)],
    carry,
  };
}
