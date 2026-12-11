// 第15章「夜明けのあと」の物語データ。設計は docs/act2/ch15.md。
// 2027年10月15日の朝。監督委員会の議長を務めたケインが、委員会の決定を
// ライバルのメリディアンにも当てはめるかを、11時のマーサーとの交渉で決める。第2幕の最後の章。
import { durJ, N, T, M, FLASH, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';
import { payoffMystery } from './mysteries.js';

export const START = 9 * 60 + 30;   // 9:30
export const MEET = 11 * 60;        // 11:00 マーサーとの交渉
const DRIVE = 45;                   // メリディアン本社までの車の時間。電話は走りながらかけられる

// 第14章の結末ごとの、この章の始まり方
const ENDING_GROUP = { e_slow: 'halted', e_nation: 'nation', e_race: 'cont', e_comp: 'cont', e_reject: 'cont', e_fired: 'fired' };
const RECAP = {
  e_slow: '委員会はヴェスパーの凍結を議決した。午前6時12分、ハルシオンの計算機群が沈黙する。',
  e_nation: '委員会の評決が大統領を動かした。国防生産法の発動——ハルシオンは政府の直接管理下に入る。',
  e_race: '委員会はヴェスパーの続行を承認した。朝日が差すころには、ハルシオンの研究はもう全速へ戻っていた。',
  e_comp: '委員会は監視強化つきの続行を選んだ。誰もが「手を打った」と言い訳できる、一番心地よい妥協だった。',
  e_reject: 'ヴォスは自ら凍結を求めたが、委員会は冷たく退けた。ヴェスパーの稼働は止まらない。',
  e_fired: '委員会の席上で取締役会がヴォスを解任した。新CEOはギデオン・ウォード。ハルシオンはブレーキを捨てた。',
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
    ERA('ヴィクトリア・ケイン', '大統領の国家安全保障担当補佐官にして、ハルシオンを見張る「監督委員会」の議長。一睡もしていない。'),
    ERA('昨夜の衝撃', '「世界最先端AIヴェスパーが安全性テストで人間を欺いている」——極秘メモの流出を受け、サンフランシスコで緊急委員会が徹夜で開かれた。'),
    ERA('メリディアン', `もう一社の巨人、グラント・マーサー率いるメリディアン。${{ signed: '去年、二社に共通の安全基準と兆候共有の協定を結ばせた。ただし法律ではない、紙切れの約束だ。', broken: '去年、安全協定を突きつけたがマーサーが席を蹴って決裂した。縛るものは何もない。' }[S.accord] || '去年結んだはずの安全協定は、業界の圧力で骨抜きに終わった。'}`),
    ERA('2027年10月15日 午前6時', RECAP[S.ending]),
    TIP('controls2', '行きたい場所をタップ（クリック）するとそこまで歩きます。人や物をタップすれば近づいて話しかけます。指を置いたまま動かすとその向きへ歩き続け、キーボードなら矢印キー（WASD）とスペースキーで操作できます。'),
    TIP('glossary', '登場人物や用語は画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'c_intro',
};

SC.c_intro = {
  place: '本社 38階',
  dateline: '2027年10月15日　9:30　ハルシオン本社 38階',
  mode: 'cinema',
  lines: S => [
    S.isolated
      ? N('旧館の地下で採決が下ってから3時間半。閣僚への緊急ビデオ報告を終え、そのままハルシオン本社38階へ上がった。')
      : N('役員会議室での採決から3時間半。別室で閣僚への緊急報告を済ませたばかりだ。'),
    N('雨上がりのサンフランシスコが、ガラス越しに眩しすぎるほど光っている。一睡もしていないせいで、こめかみの奥が鈍く脈打つ。'),
    N('ポケットのスマホが短く震えた。'),
    M('グラント・マーサー（メリディアンCEO）', 'ニュース見たよ。11時にうちの本社で会おう。それ以降は予定が詰まってる。'),
    isHalted(S)
      ? N('ハルシオンが止まった瞬間、世界の先頭はメリディアンへ移った。マーサーは今ごろシャンパンでも開けている頃合いだ。')
      : N('ハルシオンは止まらなかった。マーサーが自分から足を緩める理由はどこにもない。'),
    N('正午、大統領が全国向けの声明を出す。それまでに委員会の決定をどこまで広げるか、ケリをつけなければならない。'),
    BIG('委員会の決定を、メリディアンにも及ぼすか。'),
    SYS('11:00にメリディアン本社でマーサーと交渉します。本社までは車で45分。移動中も車内から電話をかけられます。'),
    TIP('points0', '人に頼みごとをしたり命令を出したりすると、画面右上の「持ち点」が減ります。支持を取りつけると戻ります。0になると大統領に更迭されます。'),
  ],
  next: 'hub',
};

/* ----- 38階：ヴォス（解任された夜のあとはギデオン） ----- */
SC.voss1 = {
  place: '本社 38階',
  lines: S => [
    N('誰の気配もない役員会議室の前に、ダニエル・ヴォスが立っていた。ネクタイは緩められ、シャツの袖が肘まで捲られている。'),
    ...(S.group === 'halted' ? [
      T('ヴォス', '止めました。……これで今朝から、世界の先頭はメリディアンだ。', 'tense'),
      T('ヴォス', 'ハルシオンだけがブレーキを踏んで、マーサーが全速力で抜き去っていく。それが政府の言う「安全」なんですか、補佐官。', 'tense'),
    ] : S.group === 'nation' ? [
      T('ヴォス', 'ハルシオンはもう、政府の持ち物だそうですね。', 'tense'),
      T('ヴォス', 'メリディアンは？ あの男も同じ鎖で繋ぐつもりですか。それとも、うちだけが生け贄ですか。', 'tense'),
    ] : [
      T('ヴォス', '続行にはなりました。だが委員会の首輪をはめられているのはうちだけです。', 'tense'),
      T('ヴォス', 'メリディアンは誰にも説明せず、誰も入れずに走っている。この不公平をどう片づけるつもりです？'),
    ]),
  ],
  choices: [
    { id: 'c15_vback', label: 'ハルシオンだけを罰にはしない。それは約束するわ', fx: S => { S.vossKane += 1; } },
    { id: 'c15_vcold', label: '線引きを決めるのは政府よ。あなたじゃない', fx: S => { S.vossKane -= 1; } },
  ],
  next: 'voss2',
};
SC.voss2 = {
  place: '本社 38階',
  lines: S => S.last === 'c15_vback'
    ? [
      T('ヴォス', '……覚えておきます。'),
      N('張りつめていたヴォスの頬が、ほんのわずかだけ緩んだ。'),
      T('ヴォス', '昨夜の議長があなたでよかったと——たぶん私は、ずっとあとになってから思い返すんでしょうね。'),
    ]
    : [
      T('ヴォス', '……ええ。昨夜、嫌というほど思い知りましたよ。', 'tense'),
      N('ヴォスは背を向け、空っぽの会議室へ戻っていった。'),
      TH('目の下に濃い隈が焼きついていた。たぶん、今の私も同じ顔をしている。'),
    ],
  next: 'hub',
};
SC.gid1 = {
  place: '本社 38階',
  lines: S => [
    N('CEO室の革張りの椅子には、もうギデオン・ウォードが腰を下ろしていた。机の端には、ヴォスの私物を詰めた段ボール箱が一つだけ残っている。'),
    T('ギデオン', 'お疲れさまです、補佐官。ハルシオンは止まりません。それが昨夜の採決だ。', 'tense'),
    T('ギデオン', 'ブレーキを踏ませたいなら、まずメリディアンからにしてください。うちだけが縛られて中国に首を差し出す義理はない。', 'tense'),
  ],
  choices: [
    { id: 'c15_gwarn', label: '止まらないなら、政府があなたを縛るだけよ', fx: S => { S.vossKane -= 1; } },
    { id: 'c15_gdeal', label: '監視を受け入れるなら、メリディアンにも同じ基準を課すわ', fx: S => { S.vossKane += 1; } },
  ],
  next: 'gid2',
};
SC.gid2 = {
  place: '本社 38階',
  lines: S => S.last === 'c15_gdeal'
    ? [
      N('ギデオンが顎に手を当て、一瞬だけ値踏みするように目を細めた。'),
      T('ギデオン', '完全に同じ鎖なら呑みますよ。マーサーが本気で同じ重りを背負うなら、の話ですがね。'),
    ]
    : [
      T('ギデオン', 'お好きにどうぞ。ペンタゴンが拍手喝采するとはとても思えませんがね。', 'tense'),
      T('ギデオン', '昨夜の延長戦をやる気力はないんです。こっちも一睡もしてないんでね。'),
    ],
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
    S.callMin === 0 && N('政府の黒いSUVが、雨上がりの国道101号線を南へ滑り出した。濡れたアスファルトが朝日を弾き返す。メリディアン本社まで45分。'),
    S.callMin > 0 && N(`窓の外をシリコンバレーの低いオフィス群が流れていく。到着まであと${durJ(Math.max(0, DRIVE - S.callMin))}。`),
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
    N('後部座席のタブレットに大統領の顔が映った。背後の執務室では、スタッフが声明案を抱えて小走りに動き回っている。'),
    S.group === 'nation'
      ? T('大統領', 'よく押し切ったな、ヴィクトリア。ハルシオンを国の掌に入れたのは大きい。')
      : T('大統領', '長い夜だったな、ヴィクトリア。顔色が最悪だぞ。'),
    T('大統領', '正午の声明で、メリディアンに触れないわけにはいかん。何を言わせるかは11時の君の交渉次第だ。'),
    T('大統領', `だが忘れるな。${{ signed: '去年の協定は法的拘束力のない紳士協定にすぎん', broken: '去年の協定はそもそも決裂している' }[S.accord] || '去年の協定は骨抜きで終わった'}。`),
    T('大統領', '法律の裏づけ抜きで民間を縛れば、議会と市場の両方から袋叩きに遭う。今の君の持ち点で耐えられるか、よく計算しろ。'),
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
    N('コール1回でプライス上院議員が出た。向こうもニュースの前で夜を明かしたらしい、かすれた声だ。'),
    T('プライス', '補佐官、お疲れさまでした。歴史的な夜でしたね。'),
    S.priceFreeze
      ? T('プライス', '私は凍結に票を入れました。メリディアンを野放しにすれば、あの1票は茶番になる。議会の援護射撃は任せてください。')
      : T('プライス', '昨夜の採決はともかく、議会は一社だけを狙い撃ちするやり方を嫌います。「メリディアンにも同じ網を」なら、賛成票は私が集めましょう。'),
  ],
  choices: S => [{ label: '感謝します、上院議員', noEcho: true, fx: S => adj('kanePC', S.priceFreeze ? 2 : 1) }],
  next: 'w_car',
};
SC.nkosi1 = {
  place: CAR,
  mode: 'cinema',
  enter: S => { callEnter(15, 'c15_nkosi_seen')(S); S.nkosi = true; },
  lines: S => [
    N('回線の向こうで、紙をめくる乾いた音が立て続けに響いた。ンコシだ。'),
    T('ンコシ', '補佐官、先回りしておきましたよ。昨夜の委員会向けに組んだ監視基準のひな形、そのままメリディアンへ転用できます。'),
    T('ンコシ', '一から省庁間調整を回すより十倍速い。法務局の言い訳も先に潰してあります。今タブレットへ飛ばしました。'),
    NOTE('ンコシのひな形で、メリディアンを縛るのに要る持ち点が1減る'),
  ],
  next: 'w_car',
};

SC.bj1 = {
  place: CAR,
  mode: 'cinema',
  enter: S => { callEnter(20, 'c15_bj_seen')(S); S.f.beijingSignal = true; },
  lines: S => [
    N('シートの脇に置いていた専用端末が、初めて低く鳴った。3月に北京とだけ繋いで残した、名義のない秘話回線だ。'),
    N('通話ボタンを押すと、遠いノイズの向こうから落ち着いた声が届いた。相手は名乗らない。'),
    T('北京の声', '補佐官。サンフランシスコの委員会の結論は、すでにこちらへ届いています。'),
    T('北京の声', '天衡も、徹底検査のために玄鳥を止める用意がある。——ただし、アメリカ側が同時に止めるなら、という条件つきですが。'),
    TH('海の向こうでも、同じ火がついているのか。'),
    NOTE('マーサーに「中国と同時に止める」を提案できる'),
  ],
  next: 'w_car',
};

/* ----- メリディアン本社 ----- */
SC.chief1 = {
  place: 'メリディアン本社　安全性チーム',
  enter: S => { S.leverage = true; record('c15_chief_seen'); },
  lines: S => [
    N('メリディアン本社、安全性チームのフロア。広すぎる空間の半分は、椅子ごと空っぽの机が並んでいた。'),
    T('安全性責任者', '……ケイン補佐官ですね。マーサーからは、あなたとは口を利くなと厳命されています。'),
    T('安全性責任者', '春にうちのチームは半分へ削られました。浮いた予算も計算クラスターも、全部次世代モデルの学習へ吸い上げられた。'),
    T('安全性責任者', 'ハルシオンのオカフォー氏が掴んだような欺瞞が、うちのモデルにないとは言い切れません。確かめる人間がもういないんですから。'),
  ],
  choices: [
    { label: '命令に背いてまで、どうして私に話すの？', fx: S => { S.f.chQ = 'why'; } },
    { label: 'あなたのチームを守る手立てはある？', fx: S => { S.f.chQ = 'save'; } },
  ],
  next: 'chief2',
};
SC.chief2 = {
  place: 'メリディアン本社　安全性チーム',
  lines: S => [
    ...(S.f.chQ === 'why'
      ? [
        T('安全性責任者', '昨夜の速報を見て、次は間違いなくうちだと思ったんです。'),
        T('安全性責任者', 'オカフォー氏みたいに内部メモを外へ流す度胸は私にはない。だからせめて、あなたの手にこの事実を預けます。'),
      ]
      : [
        T('安全性責任者', 'ひとつだけあります。法律で「安全性チームに割く最低人数と計算資源」を義務づけてください。'),
        T('安全性責任者', 'もう会社の中からは守れません。外から縛ってもらう以外に、道はないんです。'),
      ]),
    NOTE('マーサーに、この話を突きつけられる'),
  ],
  next: 'hub',
};
SC.floor1 = {
  place: 'メリディアン本社　研究フロア',
  enter: S => { S.knowsRush = true; record('c15_floor_seen'); },
  lines: S => [
    N('ガラス張りの研究フロアは、朝の10時台とは思えないほど殺気立っていた。株価チャートを横目に、若い研究員が声を潜めて近づいてくる。'),
    T('研究員', '補佐官……今朝からマーサーさん、ずっと電話を握りっぱなしですよ。大口投資家と、それからペンタゴンとも。'),
    isHalted(S)
      ? T('研究員', 'ハルシオンが止まった今が千載一遇だって声を荒らげてました。あの人があんなに焦ってるの、初めて見ましたよ。')
      : T('研究員', 'ハルシオンが揺れてる今しかないって、ずっと怒鳴ってました。あの人があんなに焦ってるの、初めて見ましたよ。'),
  ],
  choices: [
    { label: 'あなた自身は、この状況をどう見ているの？', fx: S => { S.f.flQ = true; } },
    { label: '教えてくれて助かったわ' },
  ],
  next: 'floor2',
};
SC.floor2 = {
  place: 'メリディアン本社　研究フロア',
  lines: S => (S.f.flQ
    ? [
      T('研究員', '正直に言っていいですか？ ……ほっとしてるんです。誰かが外からブレーキを踏みに来てくれて。'),
      T('研究員', 'あ、これマーサーさんには絶対内緒にしてくださいね。明日から席がなくなるんで。'),
    ]
    : [
      T('研究員', 'いえ。……あの、補佐官。昨夜の委員会、ずっとテレビで見てました。'),
      N('研究員はそれだけ小さく告げると、足早に自分の端末へ戻っていった。'),
    ]),
  next: 'hub',
};

/* ----- 交渉（11:00） ----- */
SC.m0 = {
  place: MERCER_ROOM,
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, MEET); S.pend = 0; },
  lines: S => [
    N('最上階の全面ガラス張り。朝の湾がまぶしく反射し、壁一面のディスプレイではメリディアンの株価が青く跳ね上がっている。'),
    ...(S.group === 'halted' ? [T('マーサー', 'ハルシオンが止まった。今朝から世界の先頭は俺たちだ。それをタダで手放せと言いに来たのか、補佐官？', 'tense')]
      : S.group === 'nation' ? [T('マーサー', 'ハルシオンは国の持ち物になったそうだな。で、次はメリディアンを召し上げに来たってわけか？', 'tense')]
        : S.group === 'fired' ? [T('マーサー', 'ギデオンがトップに座ったそうじゃないか。あいつは死んでもアクセルを離さない。ならうちも止まるわけがないだろ。', 'tense')]
          : [T('マーサー', 'ハルシオンは走り続ける。ならうちも走る。監視？ 冗談はワシントンに置いてきてくれよ。', 'tense')]),
    T('マーサー', 'ホワイトハウスに民間企業を止める法的根拠はない。時間の無駄だ。'),
    N('マーサーは腕時計を一瞥し、革張りの椅子から腰を浮かせた。'),
  ],
  timer: 15,
  choices: S => [
    S.leverage && { id: 'c15_press', label: '春に安全性チームを半分に削った話、議会で喋ってもいいの？', fx: S => { S.f.pressed = true; adj('mercer', -1); } },
    { id: 'c15_sit', label: '座りなさい、マーサーさん。話はまだ終わっていない' },
    { id: 'c15_walk', timeout: true, noEcho: true, fx: S => { S.f.walked = true; adj('mercer', -1); } },
  ].filter(Boolean),
  next: S => (S.f.walked ? 'm2' : 'm1a'),
};
// 座り直したマーサーが、自分の言い分を言う。答えは、流れも数値も変えない
SC.m1a = {
  place: MERCER_ROOM,
  mode: 'cinema',
  lines: S => [
    S.last === 'c15_press' && N('マーサーの体が、中腰のままピタリと凍りついた。'),
    S.last === 'c15_press' && T('マーサー', '……誰から聞いた。', 'tense'),
    S.last === 'c15_press' && T('ケイン', '情報源は関係ない。春の人員削減と計算資源の転用——公聴会の見出しはもう揃っているわ。', 'tense'),
    S.last === 'c15_press' && N('マーサーは舌打ちを呑み込み、ゆっくりと椅子へ腰を戻した。'),
    S.last === 'c15_sit' && N('マーサーは鼻で小さく笑い、それでもゆっくりと椅子へ腰を戻した。'),
    S.knowsRush && TH('焦っているのはあっちのほうだ。研究フロアの若い声が見抜いていた通り。'),
    (S.from14 || {}).mercerProphecy && T('マーサー', '2年前、あんたが着任した日を覚えてるか？ 俺は予言した。「2年後、あんたは俺に『もっと速くしてくれ』と頭を下げに来る」ってな。'),
    (S.from14 || {}).mercerProphecy && (isHalted(S)
      ? T('マーサー', '……見事に外れたな。あんたは止めに来た。')
      : T('マーサー', '……外れたな。あんたは鎖をはめに来た。')),
    S.group === 'halted' ? T('マーサー', 'ハルシオンが止まった今、メリディアンまで足を止めたらどうなる？ 半年後に先頭を走るのは中国の天衡だ。それで誰が笑うんだ。')
      : S.group === 'nation' ? T('マーサー', 'ハルシオンが国に呑み込まれた今、自分の足で走ってるのはうちだけだ。その足まで折って、アメリカに何が残る。')
        : T('マーサー', '委員会は「危ないかもしれない」と言いながらヴェスパーを続行させた。その口で、うちだけを縛る理由がどこにある。'),
    T('マーサー', '速い者がこの星のルールブックを書く。2年前から俺の答えは変わってない。'),
    // 2年半前の春、ギデオンに送った誘いの手紙（第1章）。研究が止まった朝に、はじめて返事が来た
    S.group === 'halted' && (S.from14 || {}).gLetter === 'open' && T('マーサー', 'そういえば今朝、ハルシオンのギデオンから2年半ぶりに手紙の返事が来たよ。「まだ行かない」と一行だけ。'),
    S.group === 'halted' && (S.from14 || {}).gLetter === 'open' && T('マーサー', '……止まった研究所に残る馬鹿を、俺は初めて見たね。'),
  ],
  choices: S => [
    { label: '速い者がルールを書くなら、事故が起きたときの請求書もあなたが書いて', fx: S => { S.f.mArg = 'blame'; } },
    S.f.flQ ? { label: '下のフロアのあなたの研究者は、止めに来てくれてほっとしていたわよ', fx: S => { S.f.mArg = 'staff'; } } : { label: 'グラント。あなたは本当は、怖くないの？', fx: S => { S.f.mArg = 'fear'; } },
  ],
  next: 'm1b',
};
SC.m1b = {
  place: MERCER_ROOM,
  mode: 'cinema',
  lines: S => ({
    blame: [
      T('マーサー', '望むところだ。……もっとも、本当に事故が起きたあとで請求書を受け取れる会社がいくつ残ってるかは保証しないがね。', 'tense'),
    ],
    staff: [
      N('マーサーの顎がぴくりと強張った。余裕の仮面が一瞬だけ剥がれる。'),
      T('マーサー', '……誰がそんな寝言を言った。', 'tense'),
      TH('絶対内緒にしてくださいね、とあの研究員は笑った。名前は墓場まで持っていく。'),
    ],
    fear: [
      N('窓の光がマーサーの横顔を白く照らした。初めて、あの軽い笑みが完全に消えた。'),
      T('マーサー', '怖いさ。毎晩な。', 'tense'),
      T('マーサー', '2週間前、ダニエル・ヴォスに私信を書きかけたんだ。「速すぎる、二社で同時にブレーキを踏めないか」ってな。', 'tense'),
      T('マーサー', '……送信ボタンは押せなかった。足を止めた瞬間に、後ろから怖さに追いつかれるからだよ。', 'tense'),
    ],
  }[S.f.mArg]),
  next: 'm1',
};
SC.m1 = {
  place: MERCER_ROOM,
  mode: 'cinema',
  lines: S => [
    T('マーサー', '前置きはもういい。で、あんたは何を決めに来たんだ、補佐官。'),
  ],
  choices: S => {
    const cost = bindCost(S);
    const short = S.kanePC < cost;
    const bind = isHalted(S)
      ? { id: 'c15_extend', label: 'メリディアンにも、ハルシオンと同じ凍結を及ぼす' }
      : { id: 'c15_oversee', label: 'メリディアンにも、ハルシオンと同じ監視基準を課す' };
    return [
      short
        ? { ...bind, sub: `持ち点が足りない（${cost}要る）`, disabled: true }
        : { ...bind, time: cost ? `持ち点 −${cost}` : '持ち点 ±0',
            fx: S => { S.decision = bind.id === 'c15_extend' ? 'extend' : 'oversee'; adj('kanePC', -cost); adj('mercer', S.knowsRush ? -1 : bind.id === 'c15_extend' ? -2 : -1); if (bind.id === 'c15_extend') S.tension -= 1; } },
      isHalted(S)
        ? { id: 'c15_let', label: 'メリディアンは止めない。ただし何かあれば責任はあなたが負う', fx: S => { S.decision = 'let'; S.tension += 1; adj('mercer', 1); } }
        : { id: 'c15_none', label: '今日は何もしない。競争を続けなさい', fx: S => { S.decision = 'none'; S.tension += 1; adj('mercer', 1); } },
      S.f.beijingSignal && (S.kanePC < mutualCost(S)
        ? { id: 'c15_mutual', label: 'アメリカと中国が同時に止まる案を提案する', sub: `持ち点が足りない（${mutualCost(S)}要る）`, disabled: true }
        : { id: 'c15_mutual', label: 'アメリカと中国が同時に止まる案を提案する', time: `持ち点 −${mutualCost(S)}`,
            fx: S => {
              adj('kanePC', -mutualCost(S));
              // 陳の立場が弱すぎると、北京は応じない
              if (S.chenLi <= -3) { S.f.mutualFailed = true; S.decision = isHalted(S) ? 'let' : 'none'; adj('kanePC', -2); S.tension += 1; }
              else { S.decision = 'mutual'; S.tension -= 2; adj('mercer', -1); }
            } }),
      S.kanePC < 2
        ? { id: 'c15_merge', label: 'ハルシオンとメリディアンを国の管理下へまとめる準備を始める', sub: '持ち点が足りない（2要る）', disabled: true }
        : { id: 'c15_merge', label: 'ハルシオンとメリディアンを国の管理下へまとめる準備を始める', time: '持ち点 −2',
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
    ...(S.f.walked ? [
      N('マーサーは腕時計に目を落としたまま立ち上がり、ガラスの扉を押して出ていった。静かにラッチが噛み合う音だけが部屋に残る。'),
      N('呼び止める一言が、喉から出る前に消えた。'),
    ] : []),
    ...(S.decision === 'extend' ? [
      T('マーサー', '……法務チームと訴訟の準備をする。だが議会まで抱き込まれたんじゃ、勝ち目は薄いな。', 'tense'),
      N('マーサーはグラスを置き、朝の湾を見下ろしたまま動かなかった。'),
    ] : []),
    ...(S.decision === 'oversee' ? [
      T('マーサー', '同じ鎖なら呑んでやるよ。ハルシオンと一ミリも違わないなら、な。'),
    ] : []),
    ...((S.decision === 'let' || S.decision === 'none') && !S.f.walked ? [
      T('マーサー', '賢明な判断だ、補佐官。歴史はいつだって、先にゴールを切った側が書く。'),
    ] : []),
    ...(S.decision === 'merge' ? [
      T('マーサー', '国の管理下だと？ ……本気で言ってるのか。', 'tense'),
      N('声を荒らげたはずなのに、さっきまでの鋭さが声から抜け落ちていた。'),
    ] : []),
    ...(S.decision === 'mutual' ? [
      T('マーサー', '北京も同時に足を止めるなら……うちだけが馬鹿を見るわけじゃない、か。', 'tense'),
      N('マーサーは腕を組み、長いあいだ窓の向こうの海を睨み続けた。'),
    ] : []),
    ...(S.f.mutualFailed ? [
      N('提案を伝えた専用回線は、それきり沈黙した。北京からの返答はついに来なかった。'),
      T('マーサー', 'ほら見ろ。向こうが止まらないなら、俺たちが止まる理由もない。当然だろ。'),
    ] : []),
    // 縛られる側に回ったマーサーが、ドアの前で一度だけ本音をこぼす（怖いと直接聞かれた道では、もう言っている）
    ...(!S.f.walked && S.f.mArg !== 'fear' && ['oversee', 'extend', 'merge', 'mutual'].includes(S.decision) ? [
      N('ガラスの扉に手をかけた瞬間、背中越しにマーサーの低い声が落ちた。'),
      T('マーサー', '補佐官。俺が怖くないと思ってるなら見当違いだ。毎晩だよ。', 'tense'),
      T('マーサー', '2週間前にはヴォスに「一緒にブレーキを踏めないか」と連絡しかけたほどにな。だから走るんだ。止まった瞬間に、追いつかれるからな。', 'tense'),
      N('振り返ると、マーサーはもうこちらへ背を向け、窓の外を見ていた。朝の湾がガラスいっぱいに白く光っている。'),
    ] : []),
    !S.f.walked && !(S.f.mArg !== 'fear' && ['oversee', 'extend', 'merge', 'mutual'].includes(S.decision)) && N('扉を閉める直前に一度だけ振り返った。マーサーはもうこちらを見ていなかった。ガラス一面の朝の光を背に、ただ湾の向こうを睨んでいた。'),
    S.f.walked ? TH('引き止められなかった。最初の一手を間違えた。')
      : S.f.mutualFailed ? TH('回線の向こう側に、今日は誰も座っていなかった。')
        : ({ extend: TH('二社とも止めた。止めた先で何をどう確かめるのか——本当の戦いはまだ始まってもいない。'),
          oversee: TH('同じ監視基準。昨夜の委員会とまったく同じ、誰もが何かを成し遂げた気になれる結論だ。'),
          let: TH('走らせることにした。止めるより、ずっと簡単だった。'),
          none: TH('走らせることにした。止めるより、ずっと簡単だった。'),
          merge: TH('二社をひとつの国の手に集める。力を束ねることが、本当に安全に繋がるのだろうか。'),
          mutual: TH('太平洋の向こう側で、顔も知らない誰かが同じ返事を待っている。') }[S.decision] || null),
    N('正午まで、あと1時間。車へ戻りながら、大統領へ渡す声明の冒頭を頭の中で組み始めた。'),
  ],
  next: '__end',
};

/* ----- 時間切れ ----- */
SC.w_deadline = { lines: S => [SYS('11時になりました。マーサーとの交渉が始まります。')], next: 'm0' };

/* ----- 移動と、調べるもの ----- */
SC.w_elevator = {
  lines: S => (S.floor === 'md' ? [N('交渉が終わるまで、このフロアを離れるわけにはいかない。')] : [N('どの階へ行く？')]),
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
  lines: S => [N('正面の車寄せに、政府の黒いSUVがエンジンをかけたまま待っている。')],
  choices: [
    { label: '車に乗って、メリディアン本社へ向かう', sub: '車の中で電話をかけられます', noEcho: true, next: 'w_car' },
    { label: 'まだ乗らない', noEcho: true },
  ],
  next: 'hub',
};
SC.w_mercer = {
  lines: S => [N('マーサーが広い机の向こうから顔を上げた。'), T('マーサー', 'おや、早いな補佐官。11時の約束だが、もう始めるか？')],
  choices: [
    { label: '始めましょう', sub: '交渉が始まります', noEcho: true, next: 'm0' },
    { label: 'もう少しあとで', noEcho: true },
  ],
  next: 'hub',
};
SC.w_tv = {
  lines: S => [
    S.group === 'halted' ? FLASH('ハルシオン、最先端AIを緊急凍結　メリディアン株は時間外で急騰', 'ケーブルニュース速報')
      : S.group === 'nation' ? FLASH('米政府、ハルシオンに国防生産法を発動へ　事実上の国家管理', 'ケーブルニュース速報')
        : S.group === 'fired' ? FLASH('ハルシオンCEOヴォス氏を電撃解任　新トップ「開発は一切止めない」', 'ケーブルニュース速報')
          : FLASH('監督委員会、ハルシオンのAI開発続行を承認　安全性めぐり波紋', 'ケーブルニュース速報'),
    N('画面の下端を、メリディアンの青い株価ティッカーが途切れなく流れていく。'),
  ],
  next: 'hub',
};
SC.w_desk = { enter: () => payoffMystery('verify_question'), lines: S => [N('ヴォスの机。昨夜の委員会資料が崩れかけたまま積まれている。'), N('いちばん上の一枚の余白に、ボールペンで同じ問いが三度なぞられていた。「確かめ方は？」')], next: 'hub' };
SC.w_boardroom = { lines: S => [S.isolated ? N('役員会議室。昨夜の採決はここではなく旧館の地下で下された。机の上は昨日の昼のまま時が止まっている。') : N('役員会議室。ガラスの向こうに、昨夜の張りつめた空気がまだ沈殿している気がした。')], next: 'hub' };
SC.w_poster = { lines: S => [N('壁のポスター。「HALCYON　穏やかな未来を、AIとともに」——朝の光の下で見ると、少し皮肉に響く。')], next: 'hub' };
SC.w_bookshelf = { lines: S => [N('本棚にはAIアラインメントの専門書がぎっしり並んでいる。背表紙の折れた本が何冊もある。')], next: 'hub' };
SC.w_cooler = { lines: S => [N('ウォーターサーバー。足元に潰れた紙コップがいくつか転がっている。'), N('拾い上げたひとつに、ボールペンで描きかけのカワセミがあった。羽の途中で線が止まっている。')], next: 'hub' };
SC.w_coffee = { lines: S => [N('コーヒーメーカー。誰かが朝一番に淹れたらしい。紙コップに一杯だけ注ぐと、少し焦げた苦味が喉に染みた。')], next: 'hub' };
SC.w_logo = { lines: S => [N('壁にカワセミをかたどったハルシオンのロゴが白く光っている。'), N('一晩じゅう点いていた明かりを、朝になっても誰も消しに来ていない。')], next: 'hub' };
SC.w_umbrella = { lines: S => [N('傘立て。昨夜の豪雨で濡れた傘が何本も置き去りになっている。')], next: 'hub' };
SC.w_guard = { lines: S => [T('警備員', '補佐官、お車は正面に回してあります。外にはまだ報道陣が張りついてますので、お気をつけて。')], next: 'hub' };
SC.w_mdres2 = { enter: () => payoffMystery('meridian_umbrella'), lines: S => [T('研究員', 'ケイン補佐官ですよね。……あの、うちも今日で止められるんですか？')], next: 'hub' };
SC.w_mdesk = { lines: S => [N('マーサーの机。三面の大型モニターに、跳ね上がる株価とハルシオンの速報、そして自社のモデル性能グラフが並んでいる。')], next: 'hub' };
SC.w_mdshelf = { enter: () => payoffMystery('meridian_umbrella'), lines: S => [N('棚にはメリディアンが去年さらった業界賞の盾がずらりと並んでいる。「最速」「記録更新」の文字ばかりが朝日を弾いていた。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_voss = { lines: S => [T('ヴォス', '正午の声明、ここで見ています。')], next: 'hub' };
SC.after_gideon = { lines: S => [T('ギデオン', '同じ鎖なら、の話ですよ。')], next: 'hub' };
SC.after_chief = { lines: S => [T('安全性責任者', 'くれぐれも、私から聞いたとは出さないでください。')], next: 'hub' };
SC.after_floor = { lines: S => [T('研究員', '……じゃあ、席に戻りますね。')], next: 'hub' };
SC.late_voss = { lines: S => [T('ヴォス', 'もう時間がないでしょう、補佐官。行ってください。')], next: 'hub' };
SC.late_gideon = { lines: S => [T('ギデオン', '時間がないなら結構です。また次の機会に。')], next: 'hub' };
SC.late_chief = { lines: S => [T('安全性責任者', 'もう11時です。マーサーを待たせないほうがいい。')], next: 'hub' };
SC.late_floor = { lines: S => [N('フロアを眺めている時間はない。')], next: 'hub' };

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
    statement('「アメリカの最先端AI開発は、安全性が実証されるまで全面的に停止する」'),
    'その日の午後、メリディアンのデータセンターも静まり返った。アメリカの最先端AIは、ひとつ残らず立ち止まった。',
    '海の向こうの北京で、その静寂を見つめている人たちがいる。天衡は、足を止めるだろうか。',
  ] },
  e15_md: { title: 'メリディアンの朝', lines: S => [
    statement('「ハルシオンの自主的判断を尊重する。アメリカの技術的優位は揺るがない」'),
    'その日のうちに、メリディアンは次世代モデルの発表日程を前倒しした。',
    'ハルシオンが沈黙しているあいだに、世界の先頭はグラント・マーサーの手へ移った。',
    'メリディアン本社のガラス張りの最上階は、その夜、朝まで一度も明かりが落ちなかった。',
  ] },
  e15_watch: { title: '監視つきの競争', lines: S => [
    statement('「米国のすべての最先端AI企業は、共通の監視基準のもとで開発を継続する」'),
    'ハルシオンとメリディアンは同じルールの下で再び走り出した。監視の目は両社へ等しく届くはずだった。',
    'ただ、見張る人間の目が、見張られるAIより賢くなる日はもう二度と来ない。',
  ] },
  e15_race: { title: '止まらない競争', lines: S => [
    statement('「アメリカはAIの時代において、世界の先頭に立ち続ける」'),
    'ハルシオンとメリディアンは互いの背中を睨み合いながら、さらに速度を上げた。',
    '止まる理由を口にする人間は、その朝を境に少しずつ会議室から消えていった。',
  ] },
  e15_mutual: { title: '同時停止', lines: S => [
    statement('「アメリカと中国は、安全が確かめられるまで最先端AI開発を同時に停止することで合意した」'),
    'その日の夕方、北京からも同じ意味の短い声明が発表された。',
    '深夜、あの名義のない回線が一度だけ鳴った。相手はやはり名乗らない。「どうか、少し眠ってください」——それだけ残して回線は切れた。',
    '太平洋の両岸で、人類の作った頭脳が同時に息を止めた。次に動き出す日、両岸が同じ朝を選べるのか。それが新しい約束になった。',
  ] },
  e15_nation: { title: '国家プロジェクト', lines: S => [
    statement('「米国の最先端AI開発を、国家計画のもとに統合する準備に着手する」'),
    'ハルシオンとメリディアンを一つの巨大な傘へ収める、政府主導の計画が動き出した。',
    'かつてない力がひとつの場所へ集まり始めた。その鍵を握る手が震えない保証は、どこにもない。',
  ] },
};
export const closing = S => [
  S.kanePC <= 0 ? '数日後、ヴィクトリア・ケインは国家安全保障担当補佐官を更迭された。ワシントンでの味方をすべて使い切った補佐官を、大統領はかばわなかった。' : null,
  S.kanePC <= 0 ? '最後の日、机の私物を段ボール箱ひとつへ収めた。直通電話の横のメモだけは箱に入れず、裏返したまま机へ残した。「眠れるうちに、眠っておけ」——次の主も、いつかそれをめくる。' : null,
  S.kanePC <= 0 && ((S.carryIn || S.from14) || {}).channel ? '北京と繋がる名義のない電話線は、ンコシに託した。「鳴らなかったことを毎晩確かめて」。ンコシは何も聞かずに頷いた。' : null,
  S.kanePC <= 0 ? 'その週末、アナポリスへ車を走らせた。母がクラブケーキを焼いて待っていた。父が好きだった味と、スパイスが少しだけ違っていた。' : null,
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
      '委員会の夜が明けた朝、後任の補佐官はメリディアンに何ひとつ求めなかった。',
      ...ENDINGS[eid].lines(S),
      'ケインがその大統領声明を聞いたのは、アナポリスの母の台所で鳴っていたラジオ越しだった。',
    ],
    summary: [eid === 'e15_md' ? 'ハルシオンが止まっているあいだに、メリディアンが先頭に立った' : 'ハルシオンとメリディアンは互いを横目に走り続けた'],
    act: ['第2幕のまとめ', act2Summary(S, eid)],
    carry,
  };
}
