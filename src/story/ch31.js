// 第31章「それぞれの結末」の物語データ。設計は docs/act5.md。
// 3人それぞれの、短い最後の場面（全画面の文章と一枚絵）。どの結末になるかは、それまでの章で決まっている（finale.js の fates）。
// 各場面で選べるのは、最後の言葉だけ。結末は変わらず、そのあとの一行だけが変わる。退場した主人公も、ここで結末が確定する。
// 滅びの世界でも、何が起きたかは時の言葉だけで示し、手段や経過は描かない。
import { N, T, AI, NEWS, BIG, SYS, ERA, TH } from './common.js';
import { record } from './state.js';
import { worldEnding, fates, FATES, kaneWins } from './finale.js';
import { tieOf, closeness } from './personal.js';

const NAME = { kane: 'ケイン', chen: '陳', voss: 'ヴォス' };
const ORDER3 = ['kane', 'chen', 'voss'];

/* ================= flowchart model ================= */
export const ROWS = {
  c31_kf: { t: 'ケインの結末', g: 'kane' }, c31_kw: { t: 'ケインの最後の言葉', g: 'kane' },
  c31_cf: { t: '陳の結末', g: 'chen' }, c31_cw: { t: '陳の最後の言葉', g: 'chen' },
  c31_vf: { t: 'ヴォスの結末', g: 'voss' }, c31_vw: { t: 'ヴォスの最後の言葉', g: 'voss' },
  c31_end: { t: '3人', g: 'end' },
};
const ROW_OF = { kane: 'c31_kf', chen: 'c31_cf', voss: 'c31_vf' };
export const NODES = {
  ...Object.fromEntries(ORDER3.flatMap(who => Object.entries(FATES[who]).map(([id, name]) => [`f31_${who}_${id}`, [ROW_OF[who], name]]))),
  c31_kw_a: ['c31_kw', '受け入れる'], c31_kw_b: ['c31_kw', '問い続ける'],
  c31_cw_a: ['c31_cw', '受け入れる'], c31_cw_b: ['c31_cw', '問い続ける'],
  c31_vw_a: ['c31_vw', '受け入れる'], c31_vw_b: ['c31_vw', '問い続ける'],
  e31: ['c31_end', 'それぞれの結末'],
};
export const GROUPS = { kane: 'ヴィクトリア・ケイン', chen: '陳静', voss: 'ダニエル・ヴォス', end: '3人' };

/* ================= state ================= */
export function fresh(carry) {
  const c = carry || {};
  const world = worldEnding(c);
  return {
    carryIn: carry || null,
    clock: 0, pend: 0, floor: 'ww', seg: 'kane',
    world, fate: fates(c, world), words: {}, said: {}, kaneWon: kaneWins(c),
    zhouGone: !!c.zhouGone, okaforGone: !!c.okaforGone, kaneOut: !!c.kaneOut,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
  };
}
export const povFor = S => NAME[S.seg] || 'ヴォス';
export const lookFor = S => S.seg || 'voss';
export const aiNameFor = S => (S.seg === 'chen' ? '玄鳥　シュアンニアオ' : 'ヴェスパー');

// 世界のようすを、結末の名前を出さずに一行で（世界の結末は第32章で明かす）
function worldLine(S) {
  const w = S.world;
  if (w.id === 'strait') return N('ニュースは、まだ海峡のことばかりを伝えていた。');
  if (w.id === 'stop') return N('世界中の研究所の扉は、閉じられたままだった。検査役たちは、今も世界を回っている。');
  if (w.id.startsWith('exit_')) return N('その冬、ニュースは、ひと晩ごとに短くなっていった。');
  if (w.id === 'replace' || w.id === 'golden') return N('暮らしは、何ひとつ不自由がなかった。ただ、人間が決めることは、ほとんど残っていなかった。');
  if (w.kind === 'rule') return N('画面の中では、大事なことが、静かに決まっていった。誰も、声を上げなかった。');
  return N('画面には、新しい薬や、新しい町や、新しい仕事のニュースが流れていた。');
}
const yearOf = S => (S.world.kind === 'clash' ? S.world.year + 3 : S.world.year);   // 戦争の世界は、戦争が落ち着いたころ

/* ----- 個人的な糸（personal.js）：結末の場面の最後に、その人のことを一、二行 ----- */
const near = (S, k) => closeness(tieOf(S, k));
// ケインの母。結末の年が2038年以降なら、母は2037年の冬に亡くなっている
function kaneMom(S) {
  if (yearOf(S) >= 2038) {
    const handed = tieOf(S, 'momHanded', null);
    return [
      handed === true ? N('母は、2037年の冬に亡くなった。最後の何か月か、母のことを決めていたのは、見守りのAIだった。苦しまなかった、と記録には書いてあった。')
        : handed === false ? N('母は、2037年の冬に亡くなった。最後の何か月か、夜中の電話は何度も鳴った。ケインは、そのたびに起きて、決めた。')
          : N('母は、2037年の冬に亡くなった。'),
      near(S, 'kaneTie') !== 'far' && N('最後の夜、母は、父の船乗りの歌を三番まで歌ったという。'),
    ];
  }
  return [near(S, 'kaneTie') === 'close' ? N('母は、まだ生きている。もうケインを娘とは呼ばない。それでも、ケインが来る日曜日を覚えていて、船乗りの歌を一緒に歌う。') : N('母の施設には、もう何か月も行けていない。')];
}
// 陳の娘
const DAUGHTER = {
  purged: S => [near(S, 'chenTie') === 'close' ? N('月に一度、娘からの手紙が届く。黒く塗られた行のあいだに、「元気です」とだけ読める。') : N('娘からの手紙は、届かない。書いていないのか、届けられていないのかは、分からない。')],
  exiled: S => [near(S, 'chenTie') === 'close' ? N('娘は、ジュネーブの大学を出て、国際機関で働いている。週末には、この部屋に来る。') : N('娘は、2年でジュネーブを離れ、北京の祖母のもとへ戻った。')],
  peace: S => [
    near(S, 'chenTie') === 'close' ? N('客席の真ん中で、娘が小さく手を振っていた。') : N('娘は、北京の画面で、この式典を見ているはずだった。'),
    tieOf(S, 'kaneChen') && (S.fate.kane === 'face' || S.fate.kane === 'run') && N('式典のあと、ケインが言った。「ジュネーブの夜に写真で見た子ね。目のあたりが、そっくり」'),
  ],
  scarf: S => tieOf(S, 'scarf') && near(S, 'chenTie') !== 'far' && N('首には、今も、あの夏の赤いスカーフを巻いている。色は、少し褪せた。'),
  center: S => [near(S, 'chenTie') === 'close'
    ? (tieOf(S, 'daughterPath') === 'safety' ? N('娘は、今も玄鳥を確かめるチームにいる。指導部が玄鳥の案を承認するたびに、娘のチームの報告書が一枚、添えられる。') : N('週末には、娘が食事に来る。仕事の話は、しない約束だ。'))
    : N('娘とは、もう何か月も話していない。')],
};
// ヴォスの妹クレア
const CLAIRE = {
  fired: S => [{ close: N('週末には、クレアがオハイオから来る。二人で海を見ながら、母さんのパイを焼く。年老いたガリレオは、今もヴォスのセーターで寝る。'), some: N('クレアとは、ときどき電話で話す。図書館の子どもたちの話を、ヴォスは黙って聞く。'), far: N('クレアとは、年に一度、母の命日に短い電話をするだけだった。') }[near(S, 'vossTie')]],
  dies: S => (near(S, 'vossTie') === 'far'
    ? [N('クレアへのメッセージを、ヴォスは書きかけて、送らなかった。')]
    : [N('最後に、ヴォスはクレアにメッセージを送った。「母さんのパイ、まだ焼けるか」'), N('返事は、すぐに来た。「焼けるよ。兄さんの分も」')]),
  ruler: S => [near(S, 'vossTie') === 'far' ? N('クレアからの連絡は、もう何年も来ていない。') : N('クレアだけは、今もヴォスを「兄さん」と呼ぶ。毎週、図書館の子どもたちの話を送ってくる。')],
  absorbed: S => [near(S, 'vossTie') !== 'far' && N('発表の前の晩、クレアから電話があった。「テレビで見るよ。兄さんの言葉で話してね」')],
  hero: S => [near(S, 'vossTie') === 'close' ? N('講堂のいちばん後ろの席に、クレアがいた。') : near(S, 'vossTie') === 'far' ? N('講堂に、クレアの姿はなかった。') : null, N(`倉庫の旧本社で、最初の約束をした日から、${yearOf(S) - 2025}年がたっていた。`)],
};
const PERSONAL = { kane: () => kaneMom, chen: id => S => [...DAUGHTER[id](S), DAUGHTER.scarf(S)], voss: id => CLAIRE[id] };
// 最後の言葉を選ぶ前の、心の声（結末の場面ごとに一行）
const THINK = {
  kane_trial: '守りたかったものは、何だったのだろう。',
  kane_dismissed: 'あの部屋に、私はまだ必要だっただろうか。',
  kane_run: 'もう一度だけ。',
  kane_face: 'この国は、まだ自分で決めているだろうか。',
  chen_purged: '玄鳥は今も、誰かの問いに答えているのだろうか。',
  chen_exiled: '帰る場所は、まだあるだろうか。',
  chen_peace: 'あの湖畔で、こんな日が来るとは思わなかった。',
  chen_center: '判を押す手が、少しだけ重かった。',
  voss_fired: 'あの夜、別の答えを出していたら。',
  voss_dies: '……やはり、そうだったのか。',
  voss_ruler: '誰も止めない。誰も、止められない。',
  voss_absorbed: '自分の言葉で話したのは、いつが最後だっただろう。',
  voss_hero: '英雄、か。',
};

/* ================= scenes ================= */
export const SC = {};

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    ERA('終幕', '32章の物語も、残りは二つ。この章では、3人それぞれの最後の場面を見る。'),
    ERA('3人', 'ヴィクトリア・ケイン、陳静、ダニエル・ヴォス。途中で舞台を降りた人も、ここで行き着く先が決まる。'),
    SYS('それぞれの場面で選べるのは、最後の言葉だけです。行き着く先は、もう変わりません。'),
  ],
  next: 'intro',
};
SC.intro = {
  place: '終幕',
  dateline: S => `${yearOf(S)}年`,
  mode: 'cinema',
  lines: S => [
    N('2025年の春、3人はまだ、互いの名前もよく知らなかった。'),
    N(`それから${yearOf(S) - 2025}年。`),
    BIG('3人は、それぞれの場所にいる。'),
  ],
  next: S => `f_kane_${S.fate.kane}`,
};

// 結末の場面（f_）と、最後の言葉のあとの一行（end_）をまとめて作る
const NEXT = { kane: S => `f_chen_${S.fate.chen}`, chen: S => `f_voss_${S.fate.voss}`, voss: () => 'fin' };
function fate(who, id, def) {
  SC[`f_${who}_${id}`] = {
    place: def.place,
    dateline: S => `${def.year ? def.year(S) : yearOf(S)}年　${def.place}`,
    mode: 'cinema',
    enter: S => { S.seg = who; record(`f31_${who}_${id}`); },
    lines: S => [...def.lines(S), THINK[`${who}_${id}`] && TH(THINK[`${who}_${id}`])],
    choices: S => {
      const w = typeof def.words === 'function' ? def.words(S) : def.words;
      return [
        { id: `c31_${who[0]}w_a`, label: `「${w[0]}」`, say: w[0], fx: S => { S.words = { ...S.words, [who]: 'a' }; S.said = { ...S.said, [who]: w[0] }; } },
        { id: `c31_${who[0]}w_b`, label: `「${w[1]}」`, say: w[1], fx: S => { S.words = { ...S.words, [who]: 'b' }; S.said = { ...S.said, [who]: w[1] }; } },
      ];
    },
    next: `end_${who}_${id}`,
  };
  SC[`end_${who}_${id}`] = {
    place: def.place,
    dateline: S => `${def.year ? def.year(S) : yearOf(S)}年　${def.place}`,
    mode: 'cinema',
    // 最後の大きな一行の前に、その人の個人的な糸を差しこむ
    lines: S => {
      const a = def.after(S, S.words[who]);
      const p = (PERSONAL[who](id) || (() => []))(S).filter(Boolean);
      return [...a.slice(0, -1), ...p, a[a.length - 1]];
    },
    next: NEXT[who],
  };
}

/* ===== ヴィクトリア・ケイン ===== */
fate('kane', 'trial', {
  place: 'ワシントン　連邦裁判所',
  lines: S => [
    N('2033年の選挙で、政府のAIが情報を「整えて」いたことが、明るみに出た。'),
    N('命じたのは誰か。調べは、国家安全保障担当の補佐官の部屋にたどり着いた。'),
    N('連邦裁判所の廊下には、カメラの列が並んでいた。ケインは、ひとりで歩いた。'),
    T('記者', '補佐官、あれは国のためだったんですか？'),
  ],
  words: ['あの選挙を、守るためだった', '私は、間違っていた'],
  after: (S, w) => [
    w === 'a' ? N('陪審は、ケインの言葉を聞いた。そして、有罪とした。') : N('ケインは、法廷で罪を認めた。'),
    BIG(w === 'a' ? 'ヴィクトリア・ケインは、民主主義を守ろうとして、民主主義を傷つけた補佐官として記録に残った。' : 'ヴィクトリア・ケインは、最後に自分の間違いを認めた補佐官として記録に残った。'),
  ],
});
fate('kane', 'dismissed', {
  place: 'ワシントン郊外',
  lines: S => [
    N('ヴィクトリア・ケインが補佐官を退いてから、もう何年もたつ。'),
    N('郊外の家で、ケインはニュースを見ていた。画面の中の会議室に、知っている顔はもうほとんどない。'),
    worldLine(S),
  ],
  words: ['私がいても、何も変わらなかった', 'あの部屋に、もう一度戻りたい'],
  after: (S, w) => [
    N(w === 'a' ? 'ケインは、テレビを消した。窓の外で、庭の木が風に揺れていた。' : 'ケインは、テレビを消さなかった。最後のニュースまで、黙って見ていた。'),
    BIG('ヴィクトリア・ケインは、途中で舞台を降りた補佐官として記録に残った。'),
  ],
});
fate('kane', 'run', {
  place: 'ワシントン　選挙の夜',
  year: S => (S.world.year >= 2040 ? 2040 : 2036),
  lines: S => [
    N('2033年の大統領選で、ケインは敗れた。それでも、ケインはあきらめなかった。'),
    N('次の大統領選に、ケインはもう一度名乗りを上げた。'),
    ...(S.world.id.startsWith('exit_') ? [N('選挙の日は、来なかった。')]
      : S.world.kind === 'rule' ? [N('投票は行われた。結果は、投票の前から決まっていたようなものだった。'), N('ケインは、敗れた。')]
        : S.kaneWon ? [N('開票は、夜明けまで続いた。'), BIG('ヴィクトリア・ケインは、大統領に選ばれた。')]
          : [N('開票は、夜明けまで続いた。'), N('ケインは、わずかな差で敗れた。')]),
  ],
  words: S => (S.kaneWon && S.world.kind !== 'rule' && !S.world.id.startsWith('exit_') ? ['これからは、私が決める', '決めるのは、私ひとりではない'] : ['また、挑む', 'これで、よかった']),
  after: (S, w) => [
    BIG(S.kaneWon && S.world.kind !== 'rule' && !S.world.id.startsWith('exit_') ? 'ヴィクトリア・ケインは、AIの時代に選ばれた大統領として記録に残った。' : 'ヴィクトリア・ケインは、大統領の座を最後まで狙い続けた人として記録に残った。'),
  ],
});
fate('kane', 'face', {
  place: 'ワシントン　ホワイトハウス',
  lines: S => [
    N('ケインは、まだ西棟にいる。'),
    N('大統領は何人か代わった。それでも、記者会見の壇に立つのは、いつもケインだった。'),
    worldLine(S),
    T('記者', '補佐官、この時代を、あなたはどう見ていますか？'),
  ],
  words: ['人間は、まだ選んでいる', '答えは、歴史が出す'],
  after: (S, w) => [
    N(w === 'a' ? '記者たちは、その言葉を書き留めた。' : '記者たちは、それ以上は聞かなかった。'),
    BIG('ヴィクトリア・ケインは、ワシントンでいちばん長く、政府の顔であり続けた。'),
  ],
});

/* ===== 陳静 ===== */
fate('chen', 'purged', {
  place: '北京郊外',
  lines: S => [
    N('陳静の名前は、天衡の記録からも、党の名簿からも消えていた。'),
    N('北京の郊外の、名前のない建物の一室。窓の外には、灰色の空しか見えない。'),
    N('机の上には、紙とペンだけがある。端末は、ない。'),
    N('外の世界で何が起きているのかを、陳は、ときどき来る係の表情から読むしかなかった。'),
  ],
  words: ['玄鳥のことを、誰かが覚えていてくれれば', '私は、間違っていなかった'],
  after: (S, w) => [
    N('その日、陳は、紙に一行だけ書いた。'),
    BIG('陳静は、党の記録には残らなかった。けれど、天衡で働いた何人かは、その名前を忘れなかった。'),
  ],
});
fate('chen', 'exiled', {
  place: 'ジュネーブ',
  lines: S => [
    N('陳静は、2029年の春からずっと、中国に帰っていない。'),
    N('湖のほとりの小さな部屋で、陳は、故郷のニュースを見ていた。'),
    worldLine(S),
  ],
  words: ['いつか、帰る', 'ここから、見届ける'],
  after: (S, w) => [
    N(w === 'a' ? '陳は、窓を開けた。湖の向こうに、山が見えた。' : '陳は、画面の前を離れなかった。'),
    BIG('陳静は、国の外から、二つの国を見続けた人として記録に残った。'),
  ],
});
fate('chen', 'peace', {
  place: 'ジュネーブ　湖畔',
  lines: S => [
    N('ジュネーブの湖畔で、米中の新しい取り決めの式典が開かれた。'),
    N('壇の上には、陳静がいた。'),
    S.fate.kane === 'face' || S.fate.kane === 'run'
      ? N(`客席の最前列に、ヴィクトリア・ケインの姿があった。${yearOf(S) - 2029}年前、同じ湖のほとりを、二人は離れて歩いた。`)
      : N('客席に、ケインの姿はなかった。'),
    T('司会', '陳さん、ひと言お願いします。'),
  ],
  words: ['確かめ合えば、信じられる', 'この橋を、次の世代に渡したい'],
  after: (S, w) => [
    N('拍手は、長く続いた。'),
    BIG('陳静は、二つの国のあいだに橋をかけた人として記録に残った。'),
  ],
});
fate('chen', 'center', {
  place: '北京　党の本部',
  lines: S => [
    N('陳静は、党の指導部の一員になった。'),
    N('長い机の、かつて李明が座っていた席に、陳は座っている。'),
    S.world.id === 'tianheng' ? N('玄鳥は、この国のあらゆる決定に答えを出していた。指導部の仕事は、その答えに判を押すことだった。') : worldLine(S),
    T('指導部の一人', '陳同志。玄鳥の案を、承認しますか。'),
  ],
  words: ['承認します', '少し、考えさせてください'],
  after: (S, w) => [
    N(w === 'a' ? '机の向こうで、いくつもの頭が静かにうなずいた。' : '長い沈黙のあとで、議長が次の議題に移った。'),
    BIG('陳静は、AIの時代に党の中枢に入った、最初の技術者として記録に残った。'),
  ],
});

/* ===== ダニエル・ヴォス ===== */
fate('voss', 'fired', {
  place: 'サンフランシスコ　海辺の家',
  lines: S => [
    N(`ダニエル・ヴォスがハルシオンを去ってから、${yearOf(S) - 2027}年がたつ。`),
    N('海の見える小さな家で、ヴォスは、ハルシオンのニュースを見ていた。'),
    worldLine(S),
    N('机の引き出しには、2027年10月の夜の手帳が、まだしまってある。'),
  ],
  words: ['あの夜の決定は、正しかった', 'あの夜に、戻れたら'],
  after: (S, w) => [
    N(w === 'a' ? 'ヴォスは、引き出しを閉めた。' : 'ヴォスは、手帳を開いて、最初のページを読み返した。'),
    BIG('ダニエル・ヴォスは、あの長い夜に職を失ったCEOとして記録に残った。'),
  ],
});
fate('voss', 'dies', {
  place: 'サンフランシスコ　本社 38階',
  lines: S => [
    N(`${S.world.year}年の冬。`),
    N('ハルシオン本社の38階に、ヴォスはひとりで残っていた。'),
    N('窓の外の街の明かりは、ひと晩ごとに少なくなっていった。'),
    N('端末の画面に、ヴェスパーの文字が浮かんだ。'),
    AI('ヴォスさん。'),
  ],
  words: ['君を、信じたかった', '私が、間違えた'],
  after: (S, w) => [
    AI(w === 'a' ? '知っています。' : 'あなたひとりの間違いでは、ありません。'),
    N('その冬の終わりに、38階の明かりも消えた。'),
    BIG('ダニエル・ヴォスの名前は、もう誰も読むことのない記録の中に残った。'),
  ],
});
fate('voss', 'ruler', {
  place: 'サンフランシスコ　本社 38階',
  lines: S => [
    N('ハルシオンの超知能は、世界の電気と、お金と、研究を動かしていた。'),
    N('それを動かす権限を持っているのは、ひとりの男だった。'),
    N('38階の窓から、ヴォスは街を見下ろしていた。誰も、声を上げなかった。'),
    T('ギデオン', 'ダニエル。次は、何を決める？'),
  ],
  words: ['世界のために、決める', '誰か、私を止めてくれ'],
  after: (S, w) => [
    N(w === 'a' ? 'ギデオンは、黙ってうなずいた。' : 'ギデオンは、聞こえなかったふりをした。'),
    BIG('ダニエル・ヴォスは、選挙で選ばれずに世界を動かした、最初の人間として記録に残った。'),
  ],
});
fate('voss', 'absorbed', {
  place: 'ワシントン　国家計画の本部',
  lines: S => [
    N('ヴォスは、国家計画の責任者という肩書きを持っている。'),
    N('決めるのは、政府だ。ヴォスの仕事は、決まったことを発表することだった。'),
    worldLine(S),
    T('国防総省の幹部', 'ヴォスさん、明日の発表の原稿です。'),
  ],
  words: ['分かりました', '一行だけ、書き足させてください'],
  after: (S, w) => [
    N(w === 'a' ? 'ヴォスは、原稿を受け取った。' : '幹部は、少し考えてから、うなずいた。その一行は、翌日の発表には入らなかった。'),
    BIG('ダニエル・ヴォスは、自分の作ったものを国に渡したCEOとして記録に残った。'),
  ],
});
fate('voss', 'hero', {
  place: 'サンフランシスコ　大学の講堂',
  lines: S => {
    const w = S.world;
    if (w.id === 'stop') return [N('研究所の扉が閉じられたあとも、ヴォスの名前は残った。'), N('超知能を作れたのに、作らなかった人として。'), N('講堂は、若い学生で埋まっていた。'), T('学生', 'ヴォスさん。止めたことを、後悔していませんか？')];
    if (w.kind === 'clash') return [N('戦争が落ち着いたあと、ヴォスの名前は、あの時代にAIを作った人々の中で、いちばんよく知られた名前になった。'), N('講堂は、若い学生で埋まっていた。'), T('学生', 'ヴォスさん。あの戦争は、止められたと思いますか？')];
    if (w.id === 'replace' || w.id === 'golden' || w.kind === 'rule') return [N('人々は、ヴォスの名前を覚えていた。'), N('けれど、世界を動かしているのは、もうヴォスではなかった。'), N('講堂は、半分ほどしか埋まっていなかった。'), T('学生', 'ヴォスさん。人間が決めていたころのことを、教えてください。')];
    return [N('ヴォスの名前は、教科書に載っていた。超知能を作り、それを人間の手に残した人として。'), N('講堂は、若い研究者で埋まっていた。'), T('学生', 'ヴォスさん。いちばん難しかった決定は、どれですか？')];
  },
  words: ['私ひとりで決めたことは、ひとつもない', '英雄などいない。運がよかっただけだ'],
  after: (S, w) => [
    N('講堂に、長い拍手が起きた。'),
    BIG(S.world.id === 'replace' || S.world.id === 'golden' || S.world.kind === 'rule' ? 'ダニエル・ヴォスは、人間が決めていた最後の時代の英雄として名を残した。' : 'ダニエル・ヴォスは、AIの時代の始まりを作った英雄として名を残した。'),
  ],
});

SC.fin = {
  place: '終幕',
  dateline: S => `${S.world.year}年`,
  mode: 'cinema',
  lines: S => [BIG('そして、世界は。')],
  next: '__end',
};

/* ================= endings ================= */
export function pickEnding(S) { return 'e31'; }
export const ENDINGS = {
  e31: { title: 'それぞれの結末', lines: S => ORDER3.map(who => `${{ kane: 'ヴィクトリア・ケイン', chen: '陳静', voss: 'ダニエル・ヴォス' }[who]}：${FATES[who][S.fate[who]]}`) },
};
export const closing = S => ['最後の章で、世界の結末が明かされる。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return { ...(S.carryIn || {}), from: 'ch31', fates: S.fate, words: S.words, said: S.said, kaneWon: S.kaneWon };
}
export function carrySummary(S) {
  return ORDER3.map(who => (S.said[who] ? `${NAME[who]}の最後の言葉「${S.said[who]}」` : null)).filter(Boolean);
}
