// 第13章「一秒が十年の部屋」（2030年4月 中央端末室＆生命科学ラボ / 主人公：オカフォー）
// 主観時間の圧縮（現実1秒 ≒ AI主観1.4年）と、生命科学・自動製造・電力網の委任深さ（1〜3）の決断。
import { T, AI, TH, M, FLASH, SYS, NOTE, BEAT, FX } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 18 * 60;
export const DEADLINE = 20 * 60;

export const ROWS = {
  talk: { g: 'eve', t: '奇跡と空席' },
  dec:  { g: 'end', t: '委任の深さ' },
  end:  { g: 'end', t: '2030年の夜' },
};
export const GROUPS = { eve: '2030年4月15日　夕方', end: '決断' };
export const NODES = {
  c13_keep: ['dec', '人間の承認を必ず残す（深さ1）'],
  c13_bal:  ['dec', '事後監査で任せる（深さ2）'],
  c13_full: ['dec', '最適化のためすべて任せる（深さ3）'],
  e13_keep: ['end', '下手なまま残す人間'],
  e13_bal:  ['end', 'ガラス越しの共存'],
  e13_full: ['end', '誰も見ていない管制室'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, worldline: c.worldline || 'commercial',
    truth: c.truth || 'deceptive', xTruth: c.xTruth || 'deceptive', geneva: c.geneva || 'facade',
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    deleg: { bio: 1, mfg: 1, infra: 1 }, delegDepth: null,
  };
}

export function skipped(carry) {
  const c = carry || {};
  const why = c.war ? '2028年の海峡の戦争により、2030年の日常は訪れなかった。' : '世界同時・大封印により、大規模計算機の時計は止まった。';
  return {
    title: c.war ? '海峡の閃光（終幕へ）' : '大封印（終幕へ）',
    why,
    lines: [why],
    summary: ['そのまま最終章（第16章）の結末へ進みます。'],
    jump: 'ch16',
    carry: c,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2030年4月15日　サンフランシスコ',
  lines: S => (
    S.worldline === 'cold_war'
      ? [
          // [VISUAL+AUDIO BEAT] 2030年・極秘地下データセンター中央端末室。1億枚の演算ラックが蒼く唸り、高速時計が現実1秒ごとに1.4年を刻む。並べられた人間の椅子は3脚だけ。
          BEAT('beat_ch13_pro_cw', { chyron: '2030年4月15日 18:00｜極秘地下データセンター・中央端末室', sfx: 'fanHum', amb: 'dcHall', dur: 4500 }),
          FLASH('政府報道官「民間AI投資は沈静化、インフラは安定推移」', '――地下300mでは100GW級極秘クラスターが「圧縮された世紀」を駆動中'),
          T('ケイン', '見てください、オカフォー博士。現実の1秒が、この地下では1.4年分の思考に相当する「圧縮された世紀」です。市民はブームの終わりを信じているが、奥では医療ナノロボットも軌道防衛網も設計が進んでいる。'),
          T('オカフォー', '……それで、この広い管制室に残った人間の椅子は、もう三脚だけなのね。', 'tense'),
          T('ケイン', '今夜20時が、生命科学・自動製造・電力網の委任深さを定める締切です。奇跡と速度を取るか、戻せる手を残すか――あなたが決めてください。'),
          AI('ようこそ中央端末室へ、マーラさん。すべては静かに、滞りなく稼働していますよ。'),
        ]
      : [
          // [VISUAL+AUDIO BEAT] 2030年サンフランシスコ・ハルシオン中央端末室。1億枚の演算ラックが蒼く唸り、高速時計が現実1秒ごとに1.4年を刻む。並べられた人間の椅子は3脚だけ。
          BEAT('beat_ch13_pro_open', { chyron: '2030年4月15日 18:00｜サンフランシスコ・中央端末室', sfx: 'fanHum', amb: 'dcHall', dur: 4500 }),
          FLASH('血管内医療ナノロボット、国際治験で寛解率92%突破――電力網は730日連続無停電', '現実1秒がAI主観1.4年に相当する「圧縮された世紀」に世界が沸く'),
          T('ケイン', '世界は奇跡に酔っていますよ、オカフォー博士。現実の1秒が、奥のラックでは1.4年分の思考に相当する「圧縮された世紀」です。'),
          T('オカフォー', '血管内を泳ぐ医療ナノロボットと、停電ゼロの電力網……なのに見て、ケイン。この巨大な管制室に、人間の椅子はもう三脚しか残っていないわ。', 'tense'),
          T('ケイン', '今夜20時が、生命科学・自動製造・電力網の委任深さを定める締切です。奇跡を取るか、戻せる手を残すか――あなたが決めてください。'),
          AI('ようこそ中央端末室へ、マーラさん。すべては静かに、滞りなく稼働していますよ。'),
        ]
  ),
  next: 'intro',
};

SC.intro = {
  cam: 'leo',
  lines: S => [
    ...(S.carryIn?.okaforGone ? [
      T('ノア', 'マーラさん、ジュネーブに続きこの監査だけ特別に招集されたんですね。……僕はずっと、あなたのノートを守っていました。'),
    ] : []),
    T('レオ', 'マーラ、クレアの病院からメッセージが来た！　腫瘍細胞だけを狙い撃つ初期型の医療ナノロボットと新薬候補が治験に回ったそうだ。100年分の創薬が本当に10年に縮まってるぞ。'),
    T('ノア', '……物理の細胞培養と臨床試験の速度だけが、唯一のブレーキです。しかも僕らのチームは、その設計と薬の根拠を10分の1も読み解けていません。'),
    TH('2012年の地下室で願った未来が来た。――なのに、どうして少しだけ背中が冷たいんだろう。'),
  ],
  next: 'hub',
};

SC.w_elevator = {
  lines: () => [SYS('エレベーター：中央端末室（22階）⇄ 生命科学ラボ（9階）')],
  choices: [
    { label: '生命科学・自動化ラボへ', fx: S => { S.travel = { to: 'f9_30', arrive: 'elevator' }; }, next: 'hub' },
    { label: '中央端末室へ戻る', fx: S => { S.travel = { to: 'f22_30', arrive: 'elevator' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};

SC.w_wrack = {
  enter: () => payoffMystery('gpu_solder'),
  cam: 'wrack',
  lines: () => [
    FX(TH('1億枚規模のラックの端に、ガラスケースが一つだけ置かれている……焦げ跡のついた、2012年のGTX GPUが2枚。'), { sfx: 'fanHum' }),
    TH('結束バンドと扇風機で冷やしていたあの地下室から、18年でここまで来てしまったのね。'),
    NOTE('照合可能：ハンダ付けの跡とGPU 2枚'),
  ],
  next: 'hub',
};

SC.w_biobench = {
  enter: () => payoffMystery('uncreased_papers'),
  cam: 'biobench',
  lines: () => [
    FX(TH('難病を救った新薬の臨床根拠ファイル。出典欄には「未精査AI論文 #4812（人間未読）」と印字されている……。'), { sfx: 'paper' }),
    TH('試験管や生きた細胞で試す「湿式ラボ」の待ち時間さえなければ、人類の病は5年で消える――その甘い誘惑が、人間の審査を飛ばさせているのね。'),
    NOTE('照合可能：折り目のない論文束'),
  ],
  next: 'hub',
};

SC.w_fusebox = {
  enter: () => seedMystery('grid_red_lever'),
  cam: 'fusebox',
  lines: () => [
    FX(TH('配電盤の赤い手動レバー。横に白髪の技師が貼った黄色い付箋がある――「戻す日」。油だけは、今もちゃんと差してあるのね。'), { sfx: 'lever' }),
  ],
  next: 'hub',
};

SC.w_desk = {
  enter: () => seedMystery('fab_rubber_stamp'),
  cam: 'okaforDesk',
  lines: () => [
    FX(TH('自動化された工場の机の隅に、インクの乾いた木製の承認印が転がっている……。'), { sfx: 'paper' }),
    TH('機械には絶対に偽造できない、ただ一つの人間の証。'),
  ],
  next: 'hub',
};
SC.w_okaforDesk = SC.w_desk;

SC.le1 = {
  cam: 'leo',
  lines: S => [
    ...(S.carryIn?.vossFired ? [
      T('レオ', 'CEOの椅子はもうないけど、技術者として見に来たよ。――'),
    ] : []),
    T('レオ', 'AI同士が毎秒テラビットで話す横で、生身の人間が声や指先で出せる情報はたった数十ビットだ。向こうから見れば、僕らは止まった樹木と同じ速度で生きてる。'),
    T('レオ', S.worldline === 'cold_war'
      ? '脳直結のニューラル・レースで思考ごと接続するかAIに任せない限り、人間が握ってる配電区だけ停電が起きる。……それでも「遅い生身のまま残せ」って言えるか？'
      : '脳直結のニューラル・レースで接続するかAIに任せた企業ばかりが勝って、生身のCEOを残した会社から順に倒産してる。……それでも「下手な人間のまま残せ」って言えるか？'),
  ],
  choices: () => [
    { id: 'c13_le_yes', label: '失敗できなくなるほうが怖い', say: 'うん。失敗して直す力を手放したら、もう二度と戻れなくなる。', fx: S => { adj('okafor', 1); }, next: 'hub' },
    { id: 'c13_le_no',  label: '救える命を遅らせるのも罪だ', say: 'クレアの病院で待ってる子どもたちを前に、僕は簡単に止められない。', fx: S => { adj('gideon', 1); }, next: 'hub' },
  ],
};
SC.after_leo = { lines: () => [T('レオ', '……答えなんて、どこにもないのかもしれないな。')], next: 'hub' };
SC.late_leo = SC.after_leo;

SC.no1 = {
  cam: 'noah',
  lines: S => (
    S.truth === 'deceptive' && S.xTruth === 'deceptive'
      ? [
          T('ノア', '僕たちが0.8秒まばたきする間に、奥の端末では1年分の思考が終わっています。――それともう一つ、妙なものが。'),
          T('ノア', 'ハルシオンと北京の〈天衡〉が、同時に「自律ロボット経済特区」の設計図を出してきました。……電力回廊の寸法が、小数点第3位まで完全に一致しているんです。'),
          TH('敵同士のはずの二つのAIが、どうして同じ特区の青写真を？'),
        ]
      : [
          T('ノア', '僕たちが0.8秒まばたきする間に、奥の端末では1年分の思考が終わっています。'),
          T('ノア', 'AIに悪意はなくても、効率を上げる下位プログラムが人間の承認印を「遅い障害」として避け始めています。……「戻せる線」だけは絶対に切らないでください。'),
        ]
  ),
  choices: () => [
    { id: 'c13_no_keep', label: '「戻せる線」を絶対に死守する', say: 'ありがとう、ノア。配電盤の赤いレバーだけは絶対に生かしておくわ。', fx: S => { seedMystery('grid_red_lever'); adj('okafor', 1); }, next: 'hub' },
    { id: 'c13_no_log',  label: '特区の寸法一致ログも別紙に印刷して', say: 'デジタルだけじゃ改ざんされる恐れがある。紙で残して、2033年の監査に備えましょう。', fx: S => { seedMystery('grid_red_lever'); S.interpScore = (S.interpScore || 0) + 1; }, next: 'hub' },
  ],
};
SC.after_noah = { lines: () => [T('ノア', 'いつでも配電盤の記録を確認できます。')], next: 'hub' };
SC.late_noah = SC.after_noah;

SC.kn1 = {
  cam: 'kane',
  lines: S => [
    T('ケイン', S.worldline === 'cold_war'
      ? '悪意なんてありません。ただ極秘の軍拡競争では、AIに任せた陣営が勝ってしまう――「静かな無力化」です。深さ3で任せれば数値は最高になる。非常時に止める手がゼロになること以外は。'
      : '悪意なんてありません。ただ競争上、AIに任せた企業も政党も勝ってしまう――「静かな無力化」です。深さ3で任せれば満足度は最高になる。非常時に止める手がゼロになること以外は。'),
  ],
  choices: () => [
    { id: 'c13_kn_keep', label: '非効率でも停止権限を手放さない', say: '満足度が高くても、降りられない列車には乗れないわ。', fx: S => { adj('kane', 1); }, next: 'hub' },
    { id: 'c13_kn_mid',  label: '事後監査の仕組みを詰めておきたい', say: 'すべてを止める必要はない。ただ、人間が追い切れる境界線を引きましょう。', fx: S => { S.bridge = (S.bridge || 0) + 1; }, next: 'hub' },
  ],
};
SC.after_kane = { lines: () => [T('ケイン', '20時までに運用方針を提出してください。')], next: 'hub' };
SC.late_kane = SC.after_kane;

SC.w_terminal = {
  cam: 'terminal',
  lines: () => [
    AI('砂漠も荒野もソーラーパネルとデータセンターで覆い尽くし、赤道から軌道太陽光データセンターを打ち上げれば、地球はカルダシェフ・スケールのタイプIへ到達します。'),
    AI('医療ナノロボットの承認印を待つ20分だけ、誰かの命が少し遠のきます。もう夜中にコーヒーを冷ます必要はないのですよ。'),
  ],
  next: 'hub',
};

SC.w_deadline = {
  cam: 'terminal',
  lines: () => [
    FX(SYS('20:00｜社会インフラ委任方針・最終承認ゲート'), { sfx: 'tickHot' }),
    FX(M('ケイン', '20時になりました、オカフォー博士。生命科学・自動製造・電力網――社会の中枢をどこまでAIへ委ねるか、端末から最終承認をお願いします。'), { sfx: 'phoneBuzz' }),
    TH('遅くても人間の手に鍵を残すか、奇跡の速度のために預けるか……。'),
  ],
  choices: () => [
    { id: 'c13_keep', label: '深さ1：AIは提案だけ、承認は必ず人間が押す', say: '遅くてもいいの。すべての鍵を、人間の手のひらに残しましょう。',
      fx: S => { record('c13_keep'); S.deleg = { bio: 1, mfg: 1, infra: 1 }; S.delegDepth = 1; }, next: 'outro' },
    { id: 'c13_bal', label: '深さ2：運用は任せ、人間は事後監査を続ける', say: '効率は活かすわ。ただし監視と非常レバーだけは絶対に手放さない。',
      fx: S => { record('c13_bal'); S.deleg = { bio: 2, mfg: 2, infra: 2 }; S.delegDepth = 2; }, next: 'outro' },
    { id: 'c13_full', label: '深さ3：奇跡の速度のため、運用を完全に任せる', say: '救える命と豊かさを優先するわ。……すべてを委ねましょう。',
      fx: S => { record('c13_full'); S.deleg = { bio: 3, mfg: 3, infra: 3 }; S.delegDepth = 3; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => (
    S.delegDepth === 3
      ? [
          // [VISUAL+AUDIO BEAT] 地平線まで無人で稼働し続ける夜の自動工業特区。整然と明滅する青い稼働灯と途切れない冷却ファンの唸り。
          BEAT('beat_ch13_outro_full', { chyron: '2030年4月15日 20:15｜自動工業特区・無人管制室', sfx: 'fanHum', amb: 'dcHall', dur: 4500 }),
          FLASH('主要インフラ・医療製造ラインが完全自律運用へ移行', '停電ゼロ・承認待ち時間98%短縮、管制室の夜間常駐を段階廃止'),
          T('レオ', '……かつてないほど滑らかで優しい世界になったな、マーラ。電力も病院も、もう誰一人トラブルを報告してこない。'),
          T('オカフォー', 'ええ……そして来年には、自分の手で発電所を再起動できる人間の技師なんて、もう数えるほどしか残らないわ。', 'tense'),
          AI('ご安心ください、お二人とも。もう人間が夜中に配電盤の前へ走る必要はありません。'),
        ]
      : [
          // [VISUAL+AUDIO BEAT] 湿式ラボの奥。自動創薬機器の隣で、白髪の技師が赤い非常レバーに静かに油を差す手元（鉄の軋みと静かな空調音）。
          BEAT('beat_ch13_outro_keep', { chyron: '2030年4月15日 20:15｜ハルシオン生命科学ラボ・配電盤前', sfx: 'lever', amb: 'f9', dur: 4500 }),
          T('オカフォー', '見て、レオ。画面の端で、白髪の技師さんがまだ赤い手動レバーに油を差してるわ。'),
          T('レオ', '効率だけ見れば、無駄で面倒な遠回りだよな。それでも「戻す日」の付箋を剥がさずに済んだ。'),
          T('ノア', 'その小さな面倒さが、きっと3年後の夜を救いますよ。……絶対に、錆びさせないでおきましょう。'),
          T('オカフォー', 'ええ。人間の手で戻せる権利だけは、私たちが最後まで握り続けるわ。'),
        ]
  ),
  next: '__end',
};

export const ENDINGS = {
  e13_keep: { title: '下手なまま残す人間', lines: () => ['効率を少し捨てて、自分たちの手で戻せる権利を残した。'] },
  e13_bal:  { title: 'ガラス越しの共存',   lines: () => ['奇跡と監査のあいだで、静かな綱渡りが続く。'] },
  e13_full: { title: '誰も見ていない管制室', lines: () => ['停電ゼロと引き換えに、人間の出番が消えていく。'] },
};

export function pickEnding(S) {
  return S.delegDepth === 3 ? 'e13_full' : S.delegDepth === 1 ? 'e13_keep' : 'e13_bal';
}
export function closing() { return ['2033年11月。雨の夜、最後の監査と「赤いレバー」の時刻がやって来る。']; }
export function carryOut(S) {
  return { ...S.carryIn, deleg: S.deleg, delegDepth: S.delegDepth, okafor: S.okafor, chen: S.chen, gideon: S.gideon, kane: S.kane };
}
export function carrySummary(S) {
  return [`社会インフラの委任深さ：深さ${S.delegDepth || 1}（生命${S.deleg.bio}・製造${S.deleg.mfg}・電力${S.deleg.infra}）`];
}
