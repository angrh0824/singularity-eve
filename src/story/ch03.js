// 第3章「1兆ドルの直線」（2020年2月 ハルシオン新オフィス / 主人公：レオ）
// 最初の大きなIF世界線分岐！「GPT & Scaling Laws」を前に、巨大資本（史実）かオープン連合（世界線B）か国防極秘（世界線D）かをナレーションゼロのドラマ演出で描く。
import { T, TH, SYS, M, FLASH, BEAT, FX } from './common.js';
import { adj, record } from './state.js';
import { seedMystery } from './mysteries.js';

export const START = 14 * 60;
export const DEADLINE = 16 * 60;

export const ROWS = {
  talk: { g: 'day', t: 'スケーリング則の衝撃' },
  dec:  { g: 'end', t: '資本と国家の選択' },
  end:  { g: 'end', t: '分かれ道' },
};
export const GROUPS = { day: '2020年2月12日　午後', end: '決断（世界線分岐）' };
export const NODES = {
  c3_closed: ['dec', '巨額の閉鎖資本を受け入れる'],
  c3_open:   ['dec', '大学とオープン連合を組む'],
  c3_state:  ['dec', '国防総省の極秘予算に入る'],
  e3_closed: ['end', '100億ドルの約束'],
  e3_open:   ['end', 'プロメテウスの連合'],
  e3_state:  ['end', '鉄の扉の向こう側'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    neg3Broken: [], capitalPath: null,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  chapterCard: true,
  dateline: 'PROLOGUE　2020年2月12日　14:00　サンフランシスコ新本社 14F',
  movie: {
    id: 'ch3_pro',
    chyron: '2020年2月12日 14:00｜サンフランシスコ・ハルシオン新本社 14F',
    cues: [
      { start: 0.25,  end: 5.50,  s: 'レオ',       t: '嘘だろ……賢いルールを教え込むのを全部やめて、「次の単語を当てる」練習に、' },
      { start: 5.50,  end: 11.50, s: 'レオ',       t: '電気とデータだけを10倍、100倍って注ぎ込んだら、誤差率が一度も折れずに一直線で落ちていくんだぞ！' },
      { start: 11.70, end: 17.80, s: 'ギデオン',   t: '見ろよ、この対数グラフ。70年かけて人間が考えた工夫が、力技で計算量を増やしただけの単純な学習に全部負けた。' },
      { start: 17.80, end: 24.25, s: 'ギデオン',   t: '研究者には「苦い教訓」だが、この赤い直線は一度も折れてない。' },
      { start: 24.58, end: 31.10, s: 'オカフォー', t: '推理小説の最後のひと単語を当てるには、世界の因果を丸ごと理解していなきゃいけないもの。規模を増やすほど、この箱の中に世界の構造が勝手に宿り始める。' },
      { start: 31.10, end: 38.13, s: 'オカフォー', t: '……もう大学の予算じゃ無理よ。100億ドルと発電所まるごとが要るわ。' },
      { start: 38.98, end: 43.90, s: 'ロウ',       t: 'だからこそ、その100億ドルの小切手を机に置いたんだよ、レオ。世界中の研究所がもうこの直線の匂いを嗅ぎつけてる。' },
      { start: 43.90, end: 48.08, s: 'ロウ',       t: '独占できる閉鎖モデルで走るなら、今すぐ署名しろ。' },
      { start: 49.51, end: 54.40, s: 'ケイン（電話）', emo: 'tense', t: 'こちら国家安全保障会議のヴィクトリア・ケインです。38階役員室でお待ちしています。' },
      { start: 54.40, end: 58.59, s: 'ケイン（電話）', emo: 'tense', t: '民間投資家へ署名する前に、必ず一度、国とのお話を。' },
      { start: 59.78, end: 66.01, s: 'ギデオン',   t: '聞いたか？　巨大資本も、国防総省も、みんなこの1枚のグラフの匂いを嗅ぎつけて集まってきたぞ。' },
      { start: 66.98, end: 72.80, s: 'レオ',       t: '巨大資本で閉じるか、大学とオープン連合を組むか……それとも38階で待つ国防総省か。' },
      { start: 72.80, end: 78.61, s: 'レオ',       t: '今日ここで選ぶ扉が、僕らの2020年代そのものを書き換えるんだな。' },
    ],
  },
  lines: () => [
    T('レオ', '嘘だろ……賢いルールを教え込むのを全部やめて、「次の単語を当てる」練習に電気とデータだけを10倍、100倍って注ぎ込んだら、誤差率が一度も折れずに一直線で落ちていくんだぞ！'),
    T('ギデオン', '見ろよ、この対数グラフ。70年かけて人間が考えた工夫が、力技で計算量を増やしただけの単純な学習に全部負けた。研究者には「苦い教訓」だが、この赤い直線は一度も折れてない。'),
    T('オカフォー', '推理小説の最後のひと単語を当てるには、世界の因果を丸ごと理解していなきゃいけないもの。規模を増やすほど、この箱の中に世界の構造が勝手に宿り始める。……もう大学の予算じゃ無理よ。100億ドルと発電所まるごとが要るわ。'),
    T('ロウ', 'だからこそ、その100億ドルの小切手を机に置いたんだよ、レオ。世界中の研究所がもうこの直線の匂いを嗅ぎつけてる。独占できる閉鎖モデルで走るなら、今すぐ署名しろ。'),
    M('ケイン', 'こちら国家安全保障会議のヴィクトリア・ケインです。38階役員室でお待ちしています。民間投資家へ署名する前に、必ず一度、国とのお話を。'),
    T('ギデオン', '聞いたか？　巨大資本も、国防総省も、みんなこの1枚のグラフの匂いを嗅ぎつけて集まってきたぞ。'),
    T('レオ', '巨大資本で閉じるか、大学とオープン連合を組むか……それとも38階で待つ国防総省か。今日ここで選ぶ扉が、僕らの2020年代そのものを書き換えるんだな。'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'whiteboard',
  lines: () => [
    TH('16時の決断まであと2時間。14階のオカフォー、マーサー、ロウ、そして38階役員室で待つケインと話してから道を選ぼう。'),
  ],
  next: 'hub',
};

SC.w_whiteboard = {
  enter: () => seedMystery('scaling_ruler'),
  cam: 'whiteboard',
  lines: () => [
    TH('対数グラフに引かれた一本の赤い直線……計算量を10倍、100倍、1000倍と伸ばした先に、「人間の知能」の印が打ってある。'),
    TH('赤い定規の角度。まるで未来の傾きを測っているみたいだ。'),
  ],
  next: 'hub',
};

SC.w_elevator = {
  lines: () => [FX(SYS('38階の役員室と14階の研究フロアを結ぶエレベーター。'), { sfx: 'elevator' })],
  choices: [
    { label: '38階（役員室・ケイン）へ', fx: S => { S.travel = { to: 'f38_20', arrive: 'elevator' }; }, next: 'hub' },
    { label: '14階（研究フロア）へ', fx: S => { S.travel = { to: 'f14_20', arrive: 'elevator' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};

SC.ok1 = {
  cam: 'okafor',
  lines: S => {
    const ch2 = S.carryIn?.ch2Choice || 'arxiv';
    return [
      ch2 === 'charter'
        ? T('オカフォー', 'レオ、2017年に署名した「安全性拒否権の憲章」を忘れないで。100億ドルの契約に、あの拒否権を消す条項が隠れてるのよ。')
        : T('オカフォー', 'レオ、閉じた巨大企業に100億ドルで売ったら、安全性より利益回収が優先されるわ。'),
      T('オカフォー', 'でも逆にオープン連合を組んで最先端の重みを配れば、誰にも止められないリスクも生まれる。'),
    ];
  },
  choices: () => [
    { id: 'c3_ok_open', label: '独占より透明さを信じたい', say: '隠して暴走するより、世界中の目で監視するほうが誠実だ。', fx: S => { adj('okafor', 1); S.openScore++; S.interpScore++; }, next: 'hub' },
    { id: 'c3_ok_ctrl', label: '安全な閉鎖管理が必要だ', say: '危ないなら、むしろ一か所で厳格に鍵をかけるべきじゃないか。', fx: S => { adj('okafor', -1); S.closedScore++; }, next: 'hub' },
  ],
};
SC.after_okafor = { lines: () => [T('オカフォー', 'どの扉にも代償があるわ。忘れずにね。')], next: 'hub' };
SC.late_okafor = SC.after_okafor;

SC.mc1 = {
  cam: 'mercer',
  lines: S => {
    const ch2 = S.carryIn?.ch2Choice || 'arxiv';
    return [
      ch2 === 'proprietary'
        ? T('マーサー', 'お前らが非公開にしたカーネルに頼る気はない。俺はメリディアンを立ち上げ、力技で100億ドル集めて同じ直線へ追いつくぞ。')
        : T('マーサー', 'ハルシオンが綺麗事を言ってるなら、俺は出ていく。メリディアンを立ち上げて100億ドルを集めるぞ。'),
      T('マーサー', 'お前たちが減速するたびに、世界は俺の製品を選ぶだけだ。'),
    ];
  },
  choices: () => [
    { id: 'c3_mc_keep', label: 'まだ引き止めようとする', say: '待ってくれ、グラント。同じチームでルールを作れる。', fx: S => { S.closedScore++; }, next: 'hub' },
    { id: 'c3_mc_let',  label: '好きにしろ、と突き放す', say: 'なら出ていけ。俺たちは別の道を選ぶ。', fx: S => { S.openScore++; S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_mercer = { lines: () => [T('マーサー', '2年後、市場で答え合わせをしよう。')], next: 'hub' };
SC.late_mercer = SC.after_mercer;

SC.kn1 = {
  cam: 'kane',
  lines: S => {
    const ch2 = S.carryIn?.ch2Choice || 'arxiv';
    return [
      ch2 === 'proprietary'
        ? T('ケイン', '国家安全保障会議のヴィクトリア・ケインです。あなたが2017年に閉じたカーネルを、外国の諜報機関がすでに狙っています。')
        : T('ケイン', '国家安全保障会議のヴィクトリア・ケインです。あの直線、大統領も軍もすでに把握しています。'),
      T('ケイン', '民間で勝手にチャットボット競争などされては困る。極秘指定の下で、国の予算と計算機を使いませんか。'),
      T('ケイン', '世間のパニックはゼロになる。――ただし、あなたは二度と公表できなくなる。'),
    ];
  },
  choices: () => [
    { id: 'c3_kn_yes', label: '国家の盾が必要かもしれない', say: '……その極秘計画の条件を詳しく聞かせてくれ。', fx: S => { adj('kane', 1); S.stateScore += 2; }, next: 'hub' },
    { id: 'c3_kn_no',  label: '科学を軍の地下に閉じない', say: 'AIは軍だけの道具じゃない。市民の目から隠すべきじゃない。', fx: S => { adj('kane', -1); S.openScore++; }, next: 'hub' },
  ],
};
SC.after_kane = { lines: () => [T('ケイン', '16時までに、大統領への返答を決めてください。')], next: 'hub' };
SC.late_kane = SC.after_kane;

SC.lw1 = {
  cam: 'lowe',
  lines: S => {
    const ch2 = S.carryIn?.ch2Choice || 'arxiv';
    return [
      ch2 === 'charter'
        ? T('ロウ', '100億ドルは用意できる。ただし条件が一つ――2017年の「安全性拒否権憲章」を白紙に戻せ。株主が止まる権利を社員に渡すわけにはいかない。')
        : ch2 === 'proprietary'
          ? T('ロウ', '非公開カーネルの先行優位、実に素晴らしい。100億ドルを注ぎ込んで、この市場を永久に独占しようじゃないか。')
          : T('ロウ', '100億ドル用意できるのは、独占できる閉鎖モデルだけだ。慈善事業に金は出ないよ、レオ。'),
    ];
  },
  choices: () => [
    { id: 'c3_lw_ok', label: '条件を飲む覚悟はある', say: 'わかった。計算機がなければ研究は終わる。', fx: S => { adj('board', 1); S.closedScore++; }, next: 'hub' },
    { id: 'c3_lw_no', label: '他の道も検討する', say: '少し時間をくれ。まだ選択肢はある。', fx: S => { adj('board', -1); }, next: 'hub' },
  ],
};
SC.after_lowe = { lines: () => [T('ロウ', '賢明な決断を待っている。')], next: 'hub' };
SC.late_lowe = SC.after_lowe;

function neg3Def() {
  return {
    kicker: 'NEGOTIATION　15:45　100億ドルの条件交渉',
    who: 'ロウ（投資家）',
    me: 'レオ',
    lives: 3,
    max: 2,
    words: {
      claim: '主張',
      lives: '交渉力',
      end: '交渉を終えて決断へ',
      go: '矛盾を突く',
      missNote: '投資家たちが冷ややかに笑った。（交渉力 −1）',
      lostNote: 'ロウは時計を見て書類を閉じた。',
      lostHead: '主導権を握られた',
      none: '反論せずに聞いた',
    },
    statements: [
      {
        id: 'money_only',
        text: '「安全拒否権など残せば速度が落ちて誰も投資しない。まずは金と計算機がすべてだ」',
        hits: ['scaling'],
        broken: [{ who: 'ロウ', text: '……つまり、規模が増えるたびに予測不能な能力が急に現れるからこそ、止める仕組みが保険になると？' }],
      },
      {
        id: 'monopoly_only',
        text: '「民間の一社で独占しなければ、結局ライバルや他国に全部奪われて終わるだけだ」',
        hits: ['kane_note'],
        broken: [{ text: '会議室が静まり返る。「民間独占か無防備かの二択ではない」という前提が崩れた。' }],
      },
    ],
    items: [
      { id: 'scaling', name: '対数グラフの創発予測メモ', desc: '規模を100倍にすると未知の能力が突然現れる実測データ',
        line: '規模を増やせば計算外の能力が勝手に出ます。ブレーキのない車に100億ドルを積むほうが投資として危険です！' },
      { id: 'kane_note', name: '国家安全保障会議の極秘メモ', desc: '軍・国際協調・オープン連合という第三の選択肢の存在',
        line: 'もう民間一社だけの話ではありません。国家や大学連合という枠組みを無視した独占は長続きしません！' },
      { id: 'old_bill', name: '旧倉庫時代のサーバー請求書', desc: '2017年当時の電気代とラックの賃料記録',
        line: '僕たちは昔からずっと電気代をやりくりしてきたんです！',
        miss: { who: 'ロウ', text: '苦労話は結構だ。今は100億ドルの話をしている。' } },
      { id: 'pr_draft', name: '広報プレスリリース下書き', desc: '「人類のために安全に開発します」と書かれた定型文',
        line: '広報文で社会に約束すれば安心してもらえます！',
        miss: { who: 'ロウ', text: 'そんな紙切れ、投資家も競合も読みやしないよ。' } },
    ],
    miss: { who: 'ロウ', text: '論点がずれているぞ、レオ。' },
    doneLabel: '最終選択へ進む',
  };
}

SC.neg3 = {
  mode: 'cinema',
  custom: 'testimony',
  testimony: () => neg3Def(),
  result: (S, r) => {
    S.neg3Broken = r.broken || [];
    if (S.neg3Broken.length >= 2) { adj('board', 1); S.bridge += 1; }
  },
  simulate: () => ({ broken: ['money_only', 'monopoly_only'], misses: 0, lost: false }),
  lines: () => [TH('契約書へサインする前に、投資家ロウの論理の弱点を突いて交渉の主導権を握ろう。')],
  next: 'final_dec',
};

SC.w_deadline = {
  cam: 'gideon',
  lines: () => [
    FX(TH('午後3時45分――机の上には100億ドルの契約書。投資家ロウとの最後の交渉が始まる。'), { sfx: 'tickHot' }),
  ],
  next: 'neg3',
};

SC.final_dec = {
  cam: 'gideon',
  lines: S => [
    FX(SYS(`条件交渉完了：崩した主張 ${S.neg3Broken.length} / 2件　｜　16:00`), { sfx: 'ring' }),
    T('ギデオン', 'レオ、決めろ。どの金で、この直線の上を走る？'),
  ],
  choices: S => [
    { id: 'c3_closed', label: '巨大資本を受け入れ、閉鎖モデルで走る（史実の道）', say: '100億ドルの契約に署名しよう。学習した重みは、ハルシオンの中で厳重に管理する。',
      sub: S.neg3Broken.length >= 2 ? '◆ 主導権確保：安全性への発言力を残せる' : undefined,
      fx: st => { record('c3_closed'); st.capitalPath = 'bigtech_closed'; st.closedScore += 3; adj('board', 2); adj('gideon', 1); adj('okafor', -1); }, next: 'outro' },
    { id: 'c3_open', label: '資本を断り、世界の大学とオープン連合を組む（IF世界線B）', say: '独占は拒む。計算機を持ち寄り、最先端の重みも世界へ開放する。',
      fx: st => { record('c3_open'); st.capitalPath = 'open_consortium'; st.openScore += 5; adj('okafor', 1); adj('chen', 1); adj('board', -2); }, next: 'outro' },
    { id: 'c3_state', label: '国防総省・NSCの極秘計画へ合流する（IF世界線D）', say: '民間競争は危なすぎる。すべてを極秘指定にし、国家の鍵の下に置く。',
      fx: st => { record('c3_state'); st.capitalPath = 'darpa_classified'; st.stateScore += 4; adj('kane', 2); adj('okafor', -1); adj('chen', -1); }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  movie: S => (
    S.capitalPath === 'open_consortium'
      ? {
          id: 'ch3_outro_open',
          chyron: '2020年2月12日 21:30｜サンフランシスコ・オープン連合始動',
          cues: [
            { start: 0.25,  end: 7.46,  s: 'マーサー',   emo: 'tense', t: '綺麗事で発電所は買えないぞ、レオ。俺はメリディアンで100億ドルを掴み、お前たちを市場から消し去ってやる。' },
            { start: 11.20, end: 18.14, s: 'オカフォー', t: '……見て、レオ！　マーサーが飛び出した直後から、チューリッヒも東京もトロントも、世界中の大学クラスターが次々に繋がり始めたわ！' },
            { start: 19.20, end: 24.10, s: 'レオ',       t: '独占は止めた。……でもマーラ、世界中に配り始めたこの火種を、' },
            { start: 24.10, end: 29.07, s: 'レオ',       t: 'いつか誰かが止めなきゃいけない時が来たら――誰が鍵を握るんだろうな。' },
          ],
        }
      : S.capitalPath === 'darpa_classified'
        ? {
            id: 'ch3_outro_state',
            chyron: '2020年2月13日 06:00｜バージニア地下施設・極秘指定移行',
            cues: [
              { start: 0.25,  end: 4.50,  s: 'ケイン',     t: '極秘指定の手続きは完了しました、レオ。これで市民のパニックも、民間チャットボットの暴走も起きません。' },
              { start: 4.50,  end: 8.80,  s: 'ケイン',     t: 'バージニアの地下クラスターがすでに起動しています。' },
              { start: 11.20, end: 20.36, s: 'オカフォー', emo: 'tense', t: '……外の街は、AIの開発が止まったと思い込んでるのね。私たちは二度と、自分たちの研究を論文にも書けないんだわ。' },
              { start: 20.85, end: 27.93, s: 'レオ',       emo: 'tense', t: 'わかってる。鉄の扉を閉めたのは僕だ。……この鍵を、二度と開けずに済むことを祈るしかない。' },
            ],
          }
        : {
            id: 'ch3_outro_closed',
            chyron: '2020年2月12日 22:00｜サンフランシスコ・100億ドル提携発表',
            cues: [
              { start: 0.25,  end: 7.52,  s: 'ロウ',       t: '見事な決断だよ、レオ。明日から10万枚級のGPU発注が動き出す。もう誰にも、我々の背中は見えないぞ。' },
              { start: 7.78,  end: 13.60, s: 'マーサー',   emo: 'tense', t: 'せいぜい祝杯を上げてろ。俺は新会社メリディアンで、もっと速く、もっと容赦なく走る。' },
              { start: 13.60, end: 17.64, s: 'マーサー',   emo: 'tense', t: '……2年後に市場で答え合わせだ。' },
              { start: 21.15, end: 28.95, s: 'オカフォー', emo: 'tense', t: 'ねえ、聞こえた？　100億ドルを受け取った瞬間、私たちもマーサーも、もう二度とアクセルから足を離せない檻に入ったのよ。' },
            ],
          }
  ),
  lines: S => (
    S.capitalPath === 'open_consortium'
      ? [
          T('マーサー', '綺麗事で発電所は買えないぞ、レオ。俺はメリディアンで100億ドルを掴み、お前たちを市場から消し去ってやる。', 'tense'),
          T('オカフォー', '……見て、レオ！　マーサーが飛び出した直後から、チューリッヒも東京もトロントも、世界中の大学クラスターが次々に繋がり始めたわ！'),
          T('レオ', '独占は止めた。……でもマーラ、世界中に配り始めたこの火種を、いつか誰かが止めなきゃいけない時が来たら――誰が鍵を握るんだろうな。'),
        ]
      : S.capitalPath === 'darpa_classified'
        ? [
            T('ケイン', '極秘指定の手続きは完了しました、レオ。これで市民のパニックも、民間チャットボットの暴走も起きません。バージニアの地下クラスターがすでに起動しています。'),
            T('オカフォー', '……外の街は、AIの開発が止まったと思い込んでるのね。私たちは二度と、自分たちの研究を論文にも書けないんだわ。', 'tense'),
            T('レオ', 'わかってる。鉄の扉を閉めたのは僕だ。……この鍵を、二度と開けずに済むことを祈るしかない。', 'tense'),
          ]
        : [
            T('ロウ', '見事な決断だよ、レオ。明日から10万枚級のGPU発注が動き出す。もう誰にも、我々の背中は見えないぞ。'),
            T('マーサー', 'せいぜい祝杯を上げてろ。俺は新会社メリディアンで、もっと速く、もっと容赦なく走る。……2年後に市場で答え合わせだ。', 'tense'),
            T('オカフォー', 'ねえ、聞こえた？　100億ドルを受け取った瞬間、私たちもマーサーも、もう二度とアクセルから足を離せない檻に入ったのよ。', 'tense'),
          ]
  ),
  next: '__end',
};

export const ENDINGS = {
  e3_closed: { title: '100億ドルの約束',   lines: () => ['圧倒的な計算機を手に入れた代償に、減速できない檻が完成した。'] },
  e3_open:   { title: 'プロメテウスの連合', lines: () => ['独占は防いだ。だが火を配る手に、もう消し止める鍵は残っていない。'] },
  e3_state:  { title: '鉄の扉の向こう側',   lines: () => ['世間の熱狂は封印され、米中の地下壕だけで知能が膨らんでいく。'] },
};

export function pickEnding(S) {
  return S.capitalPath === 'open_consortium' ? 'e3_open' : S.capitalPath === 'darpa_classified' ? 'e3_state' : 'e3_closed';
}
export function closing() { return ['2022年10月。海の向こうの北京で、一通の規制通達が夜を凍らせる。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, capitalPath: S.capitalPath,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const m = {
    bigtech_closed: '巨大資本・閉鎖モデル（史実延長コース）',
    open_consortium: 'オープン連合（IF世界線B：プロメテウスの野火へ）',
    darpa_classified: '国防極秘計画（IF世界線D：極秘マンハッタン冷戦へ）',
  };
  return [`2020年の進路：${m[S.capitalPath] || m.bigtech_closed}`];
}
