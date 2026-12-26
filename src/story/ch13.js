// 第13章「一秒が十年の部屋」（2030年4月 中央端末室＆生命科学ラボ / 主人公：オカフォー）
// 主観時間の圧縮（現実1秒 ≒ AI主観1.4年）と、生命科学・自動製造・電力網の委任深さ（1〜3）の決断。
import { N, T, AI, TH, ERA, NOTE } from './common.js';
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
  lines: S => [
    ERA('2030.04', S.worldline === 'cold_war'
      ? '現実の1秒が、地下データセンターの中では1.4年分の思考に相当する「圧縮された世紀」。市民はブームの終わりを信じながら、国家の奥で医療ナノロボットや軌道防衛網が設計されていることに気づいていなかった。'
      : '現実の1秒が、データセンターの中では1.4年分の思考に相当する「圧縮された世紀」。血管内を泳ぐ医療ナノロボットの治験と電力網の無停電記録が、世界を酔わせていた。'),
    N('それでも管制室に並ぶ人間の椅子は、もう三脚しか残っていない。'),
  ],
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
  lines: () => [N('中央端末室と生命科学ラボを行き来する。')],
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
    N('1億枚規模のラックの端に、ガラスケースが一つだけ置かれている。中には焦げ跡のついた2012年のGTX GPUが2枚。'),
    NOTE('照合可能：ハンダ付けの跡とGPU 2枚'),
  ],
  next: 'hub',
};

SC.w_biobench = {
  enter: () => payoffMystery('uncreased_papers'),
  cam: 'biobench',
  lines: () => [
    N('難病を救った新薬の臨床根拠ファイル。出典欄には「未精査AI論文 #4812（人間未読）」と印字されていた。'),
    N('試験管や生きた細胞で試す「湿式ラボ」の待ち時間さえなければ、人類の病は5年で消える――その誘惑が、人間の審査を飛ばさせている。'),
    NOTE('照合可能：折り目のない論文束'),
  ],
  next: 'hub',
};

SC.w_fusebox = {
  enter: () => seedMystery('grid_red_lever'),
  cam: 'fusebox',
  lines: () => [
    N('赤い手動レバーの横に、白髪の技師が貼った黄色い付箋がある。「戻す日」――油だけは今も差してある。'),
  ],
  next: 'hub',
};

SC.w_desk = {
  enter: () => seedMystery('fab_rubber_stamp'),
  cam: 'okaforDesk',
  lines: () => [
    N('自動化された工場の机の隅に、インクの乾いた木製の承認印が転がっていた。'),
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
    N('20時。生命科学・自動製造・電力網――社会の中枢をどこまでAIへ委ねるか。'),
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
  lines: S => [
    S.delegDepth === 3
      ? N('世界はかつてないほど滑らかで優しくなった。――そして翌年、人間が自分で発電所を再起動できる技師は、もう数えるほどしか残っていなかった。')
      : N('赤いレバーに油を差す白髪の技師の手が、画面の端で静かに光った。――その小さな面倒さが、3年後の夜を救うことになる。'),
  ],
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
