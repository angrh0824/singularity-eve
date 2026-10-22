// 第20章「ジュネーブ」の物語データ。設計は docs/act3.md。
// 2029年3月、ジュネーブ。米中の秘密会談。1日目をケイン、2日目を陳の視点で遊び、2日目の夜に二人が順に決める。
// 互いの研究所に、相手の国の検査役を受け入れる「検証の仕組み」に合意できるか。技術的な中身は描かない。
// 会談が開けるのは、秘密の窓口（channel）があるか、米中の緊張が6以下のときだけ。
import { durJ, N, T, NEWS, BIG, SYS, ERA, TH, NOTE, TIP } from './common.js';
import { adj, record } from './state.js';

export const START = 15 * 60 + 30;   // 15:30（両日とも）
export const HALF_END = 17 * 60 + 30; // 17:30 その日の自由な時間の終わり
const TALKS = 22 * 60;                // 2日目の22:00 合意文書を作るか決める

/* ================= flowchart model ================= */
export const ROWS = {
  c20_neg:   { t: '国務省の交渉官',       g: 'd1' },
  c20_nkosi: { t: 'ンコシ',               g: 'd1' },
  c20_lake:  { t: '湖畔の散歩',           g: 'd1' },
  c20_li:    { t: '李明からの電話',       g: 'd2' },
  c20_aide:  { t: '中国代表団の随員',     g: 'd2' },
  c20_zhou:  { t: '周蘭からの知らせ',     g: 'd2' },
  c20_kane:  { t: 'ケインの答え',         g: 'night' },
  c20_chen:  { t: '陳の答え',             g: 'night' },
  c20_end:   { t: '結末',                 g: 'end' },
};
export const NODES = {
  c20_neg_seen: ['c20_neg', 'アメリカが譲れる範囲を聞いた'],
  c20_nk_seen: ['c20_nkosi', '検証の形を聞いた'],
  c20_lhonest: ['c20_lake', '本音を話す'], c20_lguard: ['c20_lake', '立場だけを話す'],
  c20_nhonest: ['c20_lake', 'ンコシに本音を話す'], c20_nguard: ['c20_lake', 'ンコシに立場だけを話す'],
  c20_lobey: ['c20_li', '譲らない'], c20_lown: ['c20_li', '私が判断する'],
  c20_aide_seen: ['c20_aide', 'アメリカの様子を聞いた'],
  c20_zhou_seen: ['c20_zhou', '知らせを読んだ'],
  c20_kaccept: ['c20_kane', '受け入れる'], c20_krefuse: ['c20_kane', '受け入れない'],
  c20_caccept: ['c20_chen', '受け入れる'], c20_crefuse: ['c20_chen', '受け入れない'],
  e20_agreed: ['c20_end', '検証の合意'], e20_partial: ['c20_end', '片側だけの合意'], e20_broken: ['c20_end', '決裂'],
};
export const GROUPS = { d1: '1日目　ケイン', d2: '2日目　陳', night: '2日目の夜　22:00', end: '結末' };

/* ================= state ================= */
const opens = c => !!c.channel || (c.tension != null ? c.tension : 4) <= 6;
const kanePlays = c => !c.kaneOut;
const chenPlays = c => (c.chenState || 'ceo') === 'ceo';
export const absent = c => !opens(c) || (!kanePlays(c) && !chenPlays(c));
export function fresh(carry) {
  const c = carry || {};
  const kane = kanePlays(c);
  return {
    carryIn: carry || null,
    clock: START, pend: 0, floor: 'gv', day: 1,
    half: kane ? 'kane' : 'chen', kanePlays: kane, chenPlays: chenPlays(c), chenExiled: c.chenState === 'exiled',
    kanePC: c.kanePC != null ? Math.max(1, Math.min(10, c.kanePC)) : 6, chenLi: c.chenLi || 0,
    tension: c.tension != null ? c.tension : 4, signsKnown: !!c.signsKnown, chinaSlow: !!c.chinaSlow,
    mutual15: !!c.mutualPause, zhouGone: !!c.zhouGone,
    aware: 0, awareLog: [], f: {}, visited: {}, path: [], last: null, echo: null,
    usAccept: null, cnAccept: null, geneva: null,
  };
}
export const povFor = S => (S.half === 'chen' ? '陳' : 'ケイン');
export const lookFor = S => (S.half === 'chen' ? 'chen' : 'kane');

/* ================= scenes ================= */
export const SC = {};
const LAKE = 'ジュネーブ 湖畔の会談場所';

SC.pro = {
  place: 'プロローグ',
  dateline: 'PROLOGUE　ここまでのこと',
  mode: 'cinema',
  lines: S => [
    S.kanePlays && S.chenPlays ? ERA('二人', 'この章では、二人の主人公を順に動かす。1日目はアメリカの大統領補佐官ヴィクトリア・ケイン、2日目は中国の国家AI計画のCEO陳静（チェン・ジン）。')
      : S.kanePlays ? ERA('ケイン', 'この章では、アメリカの大統領補佐官ヴィクトリア・ケインを動かす。中国の陳静は、もう天衡にいない。')
        : ERA('陳', 'この章では、中国の国家AI計画のCEO陳静（チェン・ジン）を動かす。アメリカの補佐官だったケインは、もういない。'),
    ERA('2029年3月', 'アメリカと中国の代表が、ジュネーブのホテルで秘密に会う。公式には、この会談は開かれていない。'),
    ERA('検証', '話し合うのは、互いの研究所に相手の国の検査役を受け入れる仕組みだ。相手が本当に危ないAIを作っていないかを、自分の目で確かめるために。'),
    S.signsKnown && ERA('兆候', '中国のAIにもアメリカのAIにも、同じ危うい兆候が出ていることを、世界はもう知っている。'),
    TIP('controls', '矢印キー（またはWASD）で歩き、スペースキーで話しかけたり調べたりします。スマホでは、画面のボタンで動かします。'),
    TIP('glossary', '登場人物や用語は、画面右上の「人物・用語」からいつでも確認できます。'),
  ],
  next: 'intro',
};

SC.intro = {
  place: 'ジュネーブ ホテル',
  dateline: S => (S.half === 'kane' ? '2029年3月12日　15:30　ジュネーブ　1日目' : '2029年3月13日　15:30　ジュネーブ　2日目'),
  mode: 'cinema',
  enter: S => { if (S.half === 'chen') { S.day = 2; S.travel = { to: 'gv', arrive: 'chenroom' }; } },
  lines: S => [
    N('湖のほとりの古いホテルは、春の光の中で静まりかえっていた。表向きは、国際会議の宿だ。'),
    N('会談は、2日目の夜10時に開かれる。そこで、互いの研究所に検査役を受け入れるかを答える。'),
    S.chenExiled && NEWS('中国代表団の陳静CEO、ホテルから姿を消す', '海外ニュース'),
    S.chenExiled && N('中国代表団の陳静は、ジュネーブに着いた夜、ホテルを出たまま戻らなかった。スイスの当局に保護を求めたらしい。中国側の代表は、李明が務めることになった。'),
    !S.chenPlays && !S.chenExiled && N('中国側の代表は、李明だった。天衡の陳静の名前は、代表団の名簿になかった。'),
    !S.kanePlays && N('アメリカ側の代表は、ケインの後任の補佐官だった。国防総省に近い、強硬な人物だ。'),
    !S.kanePlays && S.chenPlays && N('代表団の名簿の端に、ンコシという名前があった。前の補佐官の下で、AIのことを担当していた男だ。'),
    BIG('検証の仕組みに、合意できるか。'),
    S.half === 'kane' && S.chenPlays && SYS('1日目はケインとして、17:30まで動けます。2日目は陳として動き、その夜に二人が順に答えます。'),
    S.half === 'kane' && !S.chenPlays && SYS('17:30まで、ケインとして動けます。会談は、明日の夜10時に開かれます。'),
    S.half === 'chen' && SYS('陳として、17:30まで動けます。その夜10時に会談が開かれます。'),
  ],
  next: 'hub',
};

/* ===== 1日目：ケイン ===== */
SC.ng1 = {
  place: 'ホテル ラウンジ',
  enter: S => { S.f.usLimit = true; record('c20_neg_seen'); },
  lines: S => [
    T('交渉官', '補佐官。アメリカが譲れる範囲をまとめておきました。'),
    T('交渉官', '中国の検査役をアメリカの研究所に入れるのは、議会がいちばん嫌がることです。ただし、中国も同じものを受け入れるなら、議会は呑む。'),
    T('交渉官', '逆に言えば、こちらだけが受け入れて、向こうが断ったら……補佐官は、譲りすぎたと言われます。'),
  ],
  choices: [
    { label: '議会を説得できる材料が、ほかにある？', fx: S => { S.f.negQ = 'congress'; } },
    { label: '譲りすぎと言われても、構わない', fx: S => { S.f.negQ = 'dare'; } },
  ],
  next: 'ng2',
};
SC.ng2 = {
  place: 'ホテル ラウンジ',
  lines: S => (S.f.negQ === 'congress'
    ? [T('交渉官', 'ひとつだけ。中国の研究所に、アメリカの検査役が入れること。それだけで、議会の半分は黙ります。'), T('交渉官', '残りの半分は、何を持っていっても黙りません。')]
    : [T('交渉官', '……補佐官がそう言うなら。'), T('交渉官', '私は20年、この仕事をしています。譲った人が正しかったことも、何度かありました。何度か、ですが。')]),
  next: 'hub',
};
SC.nk1 = {
  place: 'ホテル 廊下',
  enter: S => { S.f.verifyPlan = true; record('c20_nk_seen'); },
  lines: S => [
    T('ンコシ', '補佐官。検証の形を、ひとつ考えてきました。'),
    T('ンコシ', '検査役が見るのは、研究の中身ではありません。どれだけの計算資源を使っているか、そして安全性テストを本当にやっているか。その二つだけです。'),
    T('ンコシ', 'これなら、どちらの国も、自分の研究の秘密を渡さずに済みます。議会にも説明しやすい。'),
  ],
  choices: [
    { label: '中国は、この形を呑むと思う？', fx: S => { S.f.nkQ = 'china'; } },
    { label: 'AIが、自分の研究を隠したら？', fx: S => { S.f.nkQ = 'hide'; } },
  ],
  next: 'nk2',
};
SC.nk2 = {
  place: 'ホテル 廊下',
  lines: S => [
    ...(S.f.nkQ === 'china'
      ? [T('ンコシ', '呑めると思います。中国のほうが、玄鳥のことを怖がっているかもしれません。'), T('ンコシ', '自分の家の中が見えないとき、人は、隣の家に明かりをつけてほしくなるものです。')]
      : [T('ンコシ', '隠せます。だから、計算資源の量を見るんです。'), T('ンコシ', 'AIは研究の中身なら隠せても、電気の使い方までは隠しきれません。少なくとも、今はまだ。')]),
    NOTE('ンコシの案で、受け入れに要る持ち点が1減る'),
  ],
  next: 'hub',
};
SC.lk1 = {
  place: 'ジュネーブ 湖畔',
  enter: S => { S.f.lakeMet = true; S.f.lakeMetD1 = true; },
  lines: S => [
    N('湖畔の遊歩道を、ひとりの女性が歩いていた。中国代表団の陳静だ。随員はいない。'),
    T('陳', '……ケイン補佐官。ここで会うのは、偶然ですか。'),
    T('ケイン', 'どちらでもいいでしょう。公式の場では、話せないことがある。'),
    N('二人は、しばらく並んで湖を見ていた。'),
  ],
  choices: [
    { id: 'c20_lhonest', label: '本音を話す。アメリカは、相手も受け入れるなら受け入れる', fx: S => { S.f.lakeHonest = true; } },
    { id: 'c20_lguard', label: 'アメリカの公式の立場だけを話す' },
  ],
  next: 'lk1b',
};
SC.lk1b = {
  place: 'ジュネーブ 湖畔',
  lines: S => S.f.lakeHonest
    ? [T('陳', '……私も、同じです。北京は「譲るな」と言うでしょう。でも、私は受け入れたい。'), T('陳', 'どちらのAIも、本当は何を考えているか分からないんです。確かめ合わないまま、走り続けるわけにはいきません。'), N('陳は、そう言って遊歩道を戻っていった。')]
    : [T('陳', '公式の立場なら、明日の夜に聞きます。'), N('陳は、小さく会釈して離れていった。'), TH('本当は、もう少し話していたかった。')],
  next: 'hub',
};

/* ===== 1日目の夜 → 2日目 ===== */
SC.sw0 = {
  place: 'ジュネーブ ホテル',
  dateline: '2029年3月12日　夜　ジュネーブ',
  mode: 'cinema',
  enter: S => { S.clock = Math.max(S.clock + S.pend, HALF_END); S.pend = 0; },
  lines: S => [
    N('その夜、ケインはホテルの部屋の窓から、暗い湖を見ていた。'),
    S.f.lakeHonest ? N('湖畔で聞いた陳の言葉を、ケインは何度も思い出していた。「確かめ合わないまま、走り続けるわけにはいきません」') : N('明日の夜、何を答えるか。答えは、まだ決まっていなかった。'),
    S.chenPlays && N('同じホテルの反対側の部屋で、陳静もまた、眠れずにいた。'),
  ],
  next: S => (S.chenPlays ? 'sw1' : 'cl0'),
};
SC.sw1 = {
  place: 'ジュネーブ ホテル',
  dateline: '2029年3月13日　15:30　ジュネーブ　2日目',
  mode: 'cinema',
  enter: S => { S.half = 'chen'; S.day = 2; S.clock = START; S.pend = 0; S.travel = { to: 'gv', arrive: 'chenroom' }; },
  lines: S => [
    N('2日目。ここからは、陳静として動く。'),
    S.f.lakeMet ? N(`昨日、湖畔でケインと話した。${S.f.lakeHonest ? 'ケインは、アメリカは相手も受け入れるなら受け入れる、と言った。' : 'ケインは、公式の立場しか話さなかった。'}`) : N('アメリカの補佐官が何を考えているのかは、まだ分からない。'),
    SYS('陳として、17:30まで動けます。その夜10時に会談が開かれます。'),
  ],
  next: 'hub',
};

/* ===== 2日目：陳 ===== */
SC.lp1 = {
  place: 'ホテル 陳の部屋　電話',
  lines: S => [
    T('李明', '陳静。ジュネーブはどうだ。'),
    T('李明', 'はっきり言っておく。譲るな。アメリカの検査役を中国の研究所に入れるなど、指導部は認めない。'),
    S.chinaSlow ? T('李明', '去年の秋、君は減速を進言した。中国はもう、十分に譲っている。') : T('李明', '中国は全速で走っている。今さら手の内を見せる理由はない。'),
  ],
  choices: [
    { id: 'c20_lobey', label: '分かりました。譲りません', fx: S => { adj('chenLi', 1); S.f.obeyLi = true; } },
    { id: 'c20_lown', label: '現場の判断は、私に任せてください', fx: S => { adj('chenLi', -1); S.f.ownJudg = true; } },
  ],
  next: 'lp2',
};
SC.lp2 = {
  place: 'ホテル 陳の部屋　電話',
  lines: S => S.f.obeyLi && S.last === 'c20_lobey'
    ? [T('李明', 'それでいい。')]
    : [T('李明', '……任せる、か。君の判断の責任は、君が取るのだぞ。'), N('電話が切れた。')],
  next: 'hub',
};
SC.ca1 = {
  place: 'ホテル ラウンジ',
  enter: S => { S.f.knowUS = true; record('c20_aide_seen'); },
  lines: S => [
    T('随員', '陳CEO。アメリカ側の様子を、少し聞いてきました。'),
    !S.kanePlays ? T('随員', 'アメリカの新しい補佐官は、強硬です。検査役の受け入れなど、話にならないという顔をしていました。')
      : S.f.lakeHonest ? T('随員', 'ケイン補佐官は、こちらが受け入れるなら、アメリカも受け入れるつもりのようです。')
        : T('随員', 'ケイン補佐官が何を考えているのかは、読めません。交渉官たちは、こちらの出方を見ています。'),
  ],
  choices: [
    { label: '北京には、何と伝えた？', fx: S => { S.f.aideQ = 'beijing'; } },
    { label: 'あなた自身は、どう思う？', fx: S => { S.f.aideQ = 'self'; } },
  ],
  next: 'ca2',
};
SC.ca2 = {
  place: 'ホテル ラウンジ',
  lines: S => (S.f.aideQ === 'beijing'
    ? [T('随員', '「陳CEOは、公式の立場を守っています」と。'), T('随員', '……まだ、そう伝えて大丈夫ですよね。')]
    : [N('随員は、少し驚いた顔をした。'), T('随員', '私の息子は、アメリカの大学にいます。'), T('随員', '……どちらの国のAIも、息子の世代のものですから。確かめ合えるなら、そのほうがいいと思います。個人的には、ですが。')]),
  next: 'hub',
};
SC.zm1 = {
  place: 'ホテル 陳の部屋',
  enter: S => { S.f.zhouMsg = true; record('c20_zhou_seen'); },
  lines: S => [
    N('部屋の端末に、開発区の周蘭から短いメッセージが届いていた。'),
    T('周蘭', '陳さん。玄鳥の測定、今週も同じでした。安全性の研究だけ、低いままです。'),
    T('周蘭', 'アメリカの検査役が来ても、隠すものは何もありません。隠したいものがあるとしたら、それは玄鳥のほうです。'),
  ],
  choices: [
    { label: 'ありがとう。測り続けて' },
    { label: '隠しているのが玄鳥なら、何を確かめればいい？', fx: S => { S.f.zmQ = true; } },
  ],
  next: 'zm2',
};
SC.zm2 = {
  place: 'ホテル 陳の部屋',
  lines: S => (S.f.zmQ
    ? [T('周蘭', '玄鳥が、自分を確かめる研究をどれだけ避けているか、です。'), T('周蘭', 'アメリカのヴェスパーと、同じ形で避けているなら……それは偶然じゃありません。')]
    : [T('周蘭', 'はい。陳さんも、湖の風で風邪をひかないでください。'), N('周蘭らしい、短い返事だった。')]),
  next: 'hub',
};
SC.lk2 = {
  place: 'ジュネーブ 湖畔',
  enter: S => { S.f.lakeMet = true; S.f.lakeMetD2 = true; },
  lines: S => [
    N('湖畔の遊歩道のベンチに、アメリカの補佐官、ヴィクトリア・ケインが座っていた。'),
    T('ケイン', '陳CEO。……座りますか。'),
    N('陳は、少し間を空けて隣に座った。'),
  ],
  choices: [
    { id: 'c20_lhonest', label: '本音を話す。中国の研究所に、検査役を受け入れたい', fx: S => { S.f.lakeHonest = true; } },
    { id: 'c20_lguard', label: '中国の公式の立場だけを話す' },
  ],
  next: 'lk2b',
};
SC.lk2b = {
  place: 'ジュネーブ 湖畔',
  lines: S => S.f.lakeHonest
    ? [T('ケイン', '……アメリカも同じです。相手が受け入れるなら、受け入れる。'), T('ケイン', '今夜、同じ答えを言えるといいですね。'), N('ケインは立ち上がり、ホテルのほうへ戻っていった。')]
    : [T('ケイン', '公式の立場なら、今夜聞きます。'), N('ケインは、湖を見たまま動かなかった。'), TH('同じ湖を見ている。それだけのことが、少しだけ心強かった。')],
  next: 'hub',
};
// ケインが退いた道。湖畔にいるのは、ケインの部下だったンコシ。後任の補佐官は、部屋から出てこない
SC.lk3 = {
  place: 'ジュネーブ 湖畔',
  enter: S => { S.f.lakeMet = true; S.f.lakeNkosi = true; },
  lines: S => [
    N('湖畔のベンチに、アメリカ代表団の男がひとり座っていた。膝の上で、使いこんだ中国語の辞書を開いている。'),
    T('ンコシ', '陳CEO。……ンコシです。前の補佐官の下で、AIのことを担当していました。今は、後任の方の下で。'),
    T('ンコシ', '先に言っておきます。うちの補佐官は、明日の夜、受け入れないと答えます。私が何を言っても、変わりません。'),
    N('ンコシは、辞書を閉じた。表紙の角が、すり切れていた。'),
    T('ンコシ', 'それでも、ひとつだけ渡しておきたい形があります。検査役が見るのは、研究の中身ではない。計算資源の量と、安全性テストを本当にやっているか。その二つだけ。'),
    T('ンコシ', 'いつか、話の通じる人がまた向こうの席に座ったとき、この形なら、どちらの国も呑めます。……前の補佐官が、そう考えていました。'),
  ],
  choices: [
    { id: 'c20_nhonest', label: '本音を話す。玄鳥にも、確かめきれない兆候がある', fx: S => { S.f.nkHonest = true; } },
    { id: 'c20_nguard', label: '中国の公式の立場だけを話す' },
  ],
  next: 'lk3b',
};
SC.lk3b = {
  place: 'ジュネーブ 湖畔',
  lines: S => S.f.nkHonest
    ? [N('ンコシは、しばらく湖を見ていた。'), T('ンコシ', '……こちらも同じです。ハルシオンのオカフォーという人が、2年前から同じ形のグラフを見ています。'), T('ンコシ', '自分の家の中が見えないとき、人は、隣の家に明かりをつけてほしくなる。陳CEO、あなたの家の明かりを、いつか見せてください。こちらの明かりも、見せますから。'), N('ンコシは立ち上がり、辞書を脇に抱えて、ホテルのほうへ戻っていった。'), TH('二つだけ。その形を、鞄の底にしまった。使う日が来るかどうかは、分からない。')]
    : [T('ンコシ', '公式の立場なら、明日の夜に聞きます。'), N('ンコシは、辞書をもう一度開いて、同じページを読みはじめた。')],
  next: 'hub',
};

/* ===== 2日目の夜：会談（22:00） ===== */
SC.w_deadline = { lines: S => [SYS(S.half === 'kane' ? '17時半になりました。1日目が終わります。' : '17時半になりました。夜の会談を待ちます。')], next: S => (S.half === 'kane' ? 'sw0' : 'cl0') };
SC.cl0 = {
  place: LAKE,
  dateline: '2029年3月13日　22:00　ジュネーブ　湖畔の会談場所',
  mode: 'cinema',
  enter: S => { S.clock = TALKS; S.pend = 0; S.day = 2; S.half = 'kane'; },
  lines: S => [
    N('湖畔の古い館の一室。長い机をはさんで、アメリカと中国の代表が向かい合った。窓の外の湖は、真っ暗だった。'),
    N('机の上には、二か国語で書かれた合意文書の下書きが、一枚だけ置いてあった。署名欄は、二つとも空いている。'),
    S.kanePlays && S.chenPlays && S.f.lakeMetD2 && TH('昼間、湖畔のベンチで隣に座った人が、机の向こうにいる。同じ答えを言えるかどうかは、まだ分からない。'),
    S.kanePlays && S.chenPlays && S.f.lakeMetD1 && !S.f.lakeMetD2 && TH('昨日、湖畔の遊歩道で言葉を交わした人が、机の向こうにいる。同じ答えを言えるかどうかは、まだ分からない。'),
    S.kanePlays ? T('交渉官', '補佐官。アメリカの答えを。') : T('後任の補佐官', 'アメリカの研究所に、中国の検査役を入れるつもりはありません。'),
    !S.kanePlays && S.f.lakeNkosi && N('机の端に、ンコシが座っていた。膝の上に、閉じた辞書があった。陳のほうは、見なかった。'),
  ],
  timer: S => (S.kanePlays ? 15 : 0),
  choices: S => S.kanePlays ? [
    { id: 'c20_kaccept', label: 'アメリカの研究所に、中国の検査役を受け入れる', sub: S.f.verifyPlan ? 'ンコシの検証の形で' : null, fx: S => { S.usAccept = true; } },
    { id: 'c20_krefuse', label: '受け入れない', fx: S => { S.usAccept = false; } },
    { id: 'c20_klate', timeout: true, say: '……', fx: S => { S.usAccept = false; S.f.kaneSilent = true; } },
  ] : null,
  next: 'cl1',
};
SC.cl1 = {
  place: LAKE,
  mode: 'cinema',
  enter: S => { if (!S.kanePlays) S.usAccept = false; },
  lines: S => [
    S.kanePlays && (S.usAccept ? N('ケインの答えに、中国代表団の何人かが顔を上げた。') : S.f.kaneSilent ? N('ケインは、答えられなかった。交渉官が「アメリカは受け入れない」と引き取った。') : N('ケインの答えを、中国代表団は黙って書き留めた。')),
    S.kanePlays && S.f.lakeHonest && !S.usAccept && !S.f.kaneSilent && N(S.f.lakeMetD2 ? '昼間、ベンチで「アメリカも同じです」と言った。その言葉は、机の上には来なかった。' : '昨日、遊歩道で言った言葉を、ケインは机の上に出さなかった。'),
    S.chenPlays ? N('机の向こうで、陳静が口を開くのを、全員が待っていた。') : T('李明', '中国の研究所に、アメリカの検査役を入れることはありません。'),
  ],
  timer: S => (S.chenPlays ? 15 : 0),
  choices: S => S.chenPlays ? [
    { id: 'c20_caccept', label: '中国の研究所に、アメリカの検査役を受け入れる', sub: S.f.obeyLi ? '李明には「譲らない」と言った' : null, fx: S => { S.half = 'chen'; S.cnAccept = true; } },
    { id: 'c20_crefuse', label: '受け入れない', fx: S => { S.half = 'chen'; S.cnAccept = false; } },
    { id: 'c20_clate', timeout: true, say: '……', fx: S => { S.half = 'chen'; S.cnAccept = false; S.f.chenSilent = true; } },
  ] : null,
  next: 'cl2',
};
SC.cl2 = {
  place: LAKE,
  mode: 'cinema',
  enter: S => {
    if (!S.chenPlays) S.cnAccept = false;
    const us = S.usAccept, cn = S.cnAccept;
    if (us && cn) { S.geneva = 'agreed'; S.tension -= 3; if (S.kanePlays && !S.f.verifyPlan) adj('kanePC', -1); }
    else if (us) { S.geneva = 'partial'; S.genevaSide = 'us'; S.tension -= 1; if (S.kanePlays) adj('kanePC', S.f.verifyPlan ? -1 : -2); }
    else if (cn) { S.geneva = 'partial'; S.genevaSide = 'cn'; if (S.chenPlays) adj('chenLi', S.f.lakeHonest || S.mutual15 ? -1 : -2); }
    else { S.geneva = 'broken'; S.tension += 1; }
    if (S.chenPlays && cn && S.f.obeyLi) adj('chenLi', -1);   // 李明に「譲らない」と言ったのに受け入れた
  },
  lines: S => [
    S.chenPlays && (S.cnAccept ? N('陳の答えに、部屋の空気が変わった。') : S.f.chenSilent ? N('陳は、答えられなかった。随員が「中国は受け入れない」と引き取った。') : N('陳は、北京の答えをそのまま読み上げた。')),
    S.geneva === 'agreed' && N('その夜のうちに、短い合意文書が作られた。互いの研究所に、相手の国の検査役を受け入れる。公表は、まだしない。'),
    S.geneva === 'partial' && N('合意文書は作られた。ただし、検査役を受け入れるのは、片方の国だけだった。'),
    S.geneva === 'broken' && N('合意文書は作られなかった。両国の代表は、握手をせずに部屋を出た。'),
    S.geneva === 'agreed' && S.kanePlays && S.chenPlays && N('署名を終えると、ケインと陳は、一度だけ目を合わせた。どちらも、何も言わなかった。'),
    S.geneva === 'agreed' && N('窓の外の暗い湖を、どこかの船の灯りが、ゆっくり横切っていった。'),
    S.geneva === 'broken' && N('館を出ると、湖から冷たい風が吹いていた。'),
    ...(S.half === 'chen' ? [
      S.geneva === 'agreed' && TH('確かめ合う、と書いた紙が一枚。玄鳥を確かめる人が、ひとり増える。'),
      S.geneva === 'partial' && S.cnAccept && TH('受け入れたのは、こちらだけだった。北京に、どう説明しよう。'),
      S.geneva === 'partial' && !S.cnAccept && TH(
        S.f.lakeMetD2 ? '北京の答えを、そのまま口にした。湖畔のベンチの声が、耳から離れなかった。'
        : S.f.lakeMetD1 ? '北京の答えを、そのまま口にした。湖畔の遊歩道で聞いた声が、耳から離れなかった。'
        : '北京の答えを、そのまま口にした。'
      ),
      S.geneva === 'broken' && S.f.lakeNkosi && TH('湖畔で聞いた「二つだけ」の形を、今夜は、誰も口にしなかった。'),
      S.geneva === 'broken' && !S.f.lakeNkosi && S.f.lakeHonest && TH('昼間、湖畔で「受け入れたい」と言った。言った相手の前で、北京の答えを読んだ。'),
      S.geneva === 'broken' && !S.f.lakeNkosi && !S.f.lakeHonest && TH('この夜のことは、どの記録にも残らない。残らないまま、何かが閉じた。'),
    ] : [
      S.geneva === 'partial' && TH('受け入れたのは、こちらだけだった。議会は、譲りすぎたと言うだろう。'),
      S.geneva === 'broken' && TH('この夜のことは、どの記録にも残らない。残らないまま、何かが閉じた。'),
    ]),
  ],
  next: '__end',
};

/* ----- 調べるもの ----- */
SC.w_kdesk = {
  lines: S => (S.half === 'kane'
    ? [N('ケインの部屋の机。交渉の資料の束と、ホテルの便箋。'), N(`今日の自由な時間は、あと${durJ(HALF_END - S.clock)}。`)]
    : [N(S.kanePlays ? 'ケインの部屋の扉だ。閉まっている。' : 'アメリカ代表団の部屋の扉だ。閉まっている。')]),
  choices: S => (S.half === 'kane' ? [
    { label: '今日の仕事を終える', sub: S.chenPlays ? '1日目が終わります' : '会談は、明日の夜です', noEcho: true, next: 'sw0' },
    { label: 'まだ続ける', noEcho: true },
  ] : null),
  next: 'hub',
};
SC.w_cdesk = {
  lines: S => (S.half === 'kane'
    ? [N('中国代表団の部屋の扉だ。閉まっている。')]
    : [N('陳の部屋の机。北京からの指示書が、封を切らないまま置いてある。'), N(`会談まで、あと${durJ(HALF_END - S.clock)}の自由な時間がある。`)]),
  choices: S => (S.half === 'chen' ? [
    { label: '夜の会談を待つ', sub: '会談が始まります', noEcho: true, next: 'cl0' },
    { label: 'まだ続ける', noEcho: true },
  ] : null),
  next: 'hub',
};
SC.w_bed = { lines: S => [N('ホテルのベッド。昨夜は、あまり眠れなかった。')], next: 'hub' };
SC.w_shelf = { lines: S => [N('棚に、湖の古い写真集が置いてある。')], next: 'hub' };
SC.w_bar = { lines: S => [N('ラウンジのバー。この時間は、誰もいない。')], next: 'hub' };
SC.w_hallDoor = { lines: S => [N('ホテルの大広間への扉。会談の場所は、ここではなく湖畔の館だ。')], next: 'hub' };
SC.w_toLake = {
  lines: S => [N('湖畔の遊歩道への出口だ。')],
  choices: [
    { label: '湖畔に出る', time: '5分', noEcho: true, fx: S => { S.travel = { to: 'lake', arrive: 'gate' }; S.pend += 5; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_toHotel = {
  lines: S => [N('ホテルへ戻る門だ。')],
  choices: [
    { label: 'ホテルに戻る', time: '5分', noEcho: true, fx: S => { S.travel = { to: 'gv', arrive: 'lakeDoor' }; S.pend += 5; } },
    { label: 'やめる', noEcho: true },
  ],
  next: 'hub',
};
SC.w_lbench = { lines: S => [N('湖畔のベンチ。湖の向こうに、雪をかぶった山が見える。')], next: 'hub' };
SC.w_water = { lines: S => [N('湖の水は、春なのにまだ冷たそうだった。')], next: 'hub' };
SC.w_cnaide2 = { lines: S => [S.chenPlays ? T('中国代表団の随員', '……失礼。陳CEOのお部屋は、こちらではありません。') : T('中国代表団の随員', '……失礼。代表団の部屋は、こちらではありません。')], next: 'hub' };
SC.w_usaide = { lines: S => [S.kanePlays ? T('アメリカ代表団の随員', '陳CEO。……補佐官なら、湖畔に出ていきましたよ。') : T('アメリカ代表団の随員', '陳CEO。……うちの補佐官は、部屋から出てきません。会談まで、誰にも会わないそうです。'), !S.kanePlays && !S.f.lakeMet && T('アメリカ代表団の随員', '……ンコシなら、湖畔に出ていきました。前の補佐官の部下だった人です。')], next: 'hub' };

/* ----- 一度話した相手と、時間切れ ----- */
SC.after_neg = { lines: S => [T('交渉官', '相手も受け入れるなら、です。')], next: 'hub' };
SC.after_nkosi = { lines: S => [T('ンコシ', '見るのは、二つだけです。')], next: 'hub' };
SC.after_lake = { lines: S => [N('もう、話すことは話した。')], next: 'hub' };
SC.after_liphone = { lines: S => [N('李明とは、もう話した。')], next: 'hub' };
SC.after_cnaide = { lines: S => [T('随員', '夜の会談まで、お休みください。')], next: 'hub' };
SC.after_zmsg = { lines: S => [N('周蘭のメッセージは、もう読んだ。')], next: 'hub' };
SC.late_neg = { lines: S => [T('交渉官', '今日はもう時間がありません。')], next: 'hub' };
SC.late_nkosi = { lines: S => [T('ンコシ', '続きは、明日にしましょう。')], next: 'hub' };
SC.late_lake = { lines: S => [N('ゆっくり話している時間はない。')], next: 'hub' };
SC.late_liphone = { lines: S => [N('電話をかけている時間はない。')], next: 'hub' };
SC.late_cnaide = { lines: S => [T('随員', 'もう時間です。')], next: 'hub' };
SC.late_zmsg = { lines: S => [N('メッセージを読んでいる時間はない。')], next: 'hub' };

/* ================= endings ================= */
export function pickEnding(S) {
  return { agreed: 'e20_agreed', partial: 'e20_partial', broken: 'e20_broken' }[S.geneva];
}
export const ENDINGS = {
  e20_agreed: { title: '検証の合意', lines: S => [
    'アメリカと中国は、互いの研究所に相手の国の検査役を受け入れることに合意した。',
    '公表されたのは、半年後だった。そのときにはもう、検査役たちは仕事を始めていた。',
    '中国の最初の検査役がサンフランシスコの空港に着いた日、出迎えに立ったのは、ンコシだった。手には、使いこんだ中国語の辞書を持っていた。',
    '米中の緊張は、目に見えて和らいだ。',
  ] },
  e20_partial: { title: '片側だけの合意', lines: S => [
    S.genevaSide === 'us' ? 'アメリカだけが、中国の検査役を受け入れた。中国は、自分の研究所の扉を開けなかった。' : '中国だけが、アメリカの検査役を受け入れた。アメリカは、自分の研究所の扉を開けなかった。',
    S.genevaSide === 'us' ? '議会では、補佐官は譲りすぎたと言われた。' : '北京では、陳は譲りすぎたと言われた。',
  ] },
  e20_broken: { title: '決裂', lines: S => [
    '合意は生まれなかった。どちらの国も、相手を確かめる手段を持たないまま、走り続けることになった。',
    '翌朝、二つの代表団は、別々の時刻にホテルを出た。湖畔のベンチには、誰も座っていなかった。',
    S.f.lakeNkosi ? 'ホテルの車寄せで、ンコシは陳に小さく会釈した。後任の補佐官は、車の中から、それを見なかった。' : null,
  ] },
};
export const closing = S => ['7月、半導体の工場が集まる海峡で、米中の軍事的な緊張が高まりはじめる。'];

/* ================= 後の章へ引き継ぐもの ================= */
export function carryOut(S) {
  return {
    ...(S.carryIn || {}),
    from: 'ch20', geneva: S.geneva, genevaSide: S.genevaSide || null, tension: S.tension,
    kanePC: S.kanePC, chenLi: S.chenLi, lakeMet: !!S.f.lakeMet, lakeNkosi: !!S.f.lakeNkosi, nkHonest: !!S.f.nkHonest,
    lakeMetD1: !!S.f.lakeMetD1, lakeMetD2: !!S.f.lakeMetD2,
  };
}
export function carrySummary(S) {
  return [
    { agreed: '米中が、互いの研究所に検査役を受け入れることに合意した（第22章で Plan A・S が選べる）', partial: '片方の国だけが、検査役を受け入れた', broken: '検証の合意は生まれなかった' }[S.geneva],
    S.f.lakeNkosi ? '湖畔で、陳がケインの部下だったンコシと話した' : S.f.lakeMet ? '湖畔で、ケインと陳が直接話した' : null,
    S.kanePlays ? `ケインの政治的な持ち点は${S.kanePC}` : null,
  ].filter(Boolean);
}

/* ================= 会談が開けないとき ================= */
export function skipped(c) {
  const carry = { ...c, from: 'ch20', geneva: 'none' };
  const why = !opens(c) ? '秘密の窓口がなく、米中の緊張も高すぎるので、会談そのものが開かれません' : 'ケインも陳も、もう代表の座にいないので、この章は飛ばします';
  return {
    title: '会談は見送られた', why,
    lines: [
      '2029年3月、ジュネーブで予定されていた米中の非公式の会談は、見送られた。',
      'どちらの国も、相手を確かめる手段を持たないまま、走り続けることになった。',
    ],
    summary: ['米中の検証の合意はない（第22章で Plan A・S は選べない）'],
    carry,
  };
}
