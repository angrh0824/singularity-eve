// 第11章「ジュネーブの霧」（2028年5月 ジュネーブ会議場＆レマン湖畔 / 主人公：オカフォー ＆ 陳静）
// 2012年から16年ぶりの再会。米中相互査察条約（geneva: 'agreed' | 'facade' | 'broken'）が決まる情緒的クライマックス。
import { T, TH, NOTE, SYS, FLASH, BEAT, FX } from './common.js';
import { adj, record } from './state.js';
import { seedMystery, payoffMystery } from './mysteries.js';

export const START = 16 * 60;
export const DEADLINE = 18 * 60;

export const ROWS = {
  talk: { g: 'eve', t: '霧の湖畔' },
  dec:  { g: 'end', t: '相互査察の署名' },
  end:  { g: 'end', t: '春の日暮れ' },
};
export const GROUPS = { eve: '2028年5月12日　ジュネーブ', end: '決断' };
export const NODES = {
  c11_agree:  ['dec', '米中相互査察の合意に署名する'],
  c11_facade: ['dec', '骨抜きの宣言文で体面を保つ'],
  c11_break:  ['dec', '交渉を打ち切り、自陣営へ戻る'],
  e11_agree:  ['end', '湖畔の約束'],
  e11_facade: ['end', '紙の上の平和'],
  e11_break:  ['end', '霧に消えた3人'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, worldline: c.worldline || 'commercial',
    truth: c.truth || 'deceptive', xTruth: c.xTruth || 'deceptive',
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    geneva: null,
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: 'PROLOGUE　2028年5月12日　ジュネーブ',
  lines: () => [
    // [VISUAL+AUDIO BEAT] 春の冷たい霧が立ち込めるレマン湖畔とジュネーブ会議場の白い石造り・水面の波紋（湖の風と遠くの船音）
    BEAT('beat_ch11_pro_geneva', { chyron: '2028年5月12日 16:00｜スイス・ジュネーブ レマン湖畔', sfx: 'wind', amb: 'genevaLake', dur: 4500 }),
    FLASH('極秘会談：米中100GW級クラスター臨界を前にジュネーブで非公式協議――「21世紀のバルーク案」なるか', '核抑止の揺らぎに高まる国際危機感'),
    T('ケイン', '100GW級クラスターが数か月先に臨界へ届けば、核抑止すら無力化する「決定的戦略優位」が生まれます。だからこそ、衛星の熱源とチップ内ガバナーで10GW超の計算機を監視し合う「21世紀のバルーク案」を今ここで結ぶしかない。', 'tense'),
    T('交渉官', 'だが両国の軍部は査察の「査」の字だけで席を立つ勢いですよ。この冷たい霧のジュネーブで、本当に条約まで漕ぎ着けられると？', 'tense'),
    T('オカフォー', '外交官の美辞麗句じゃ無理でも、計算機の温度とプローブの波形は嘘をつかないわ。……11年ぶりに、陳静もこの湖畔へ来ているのよ。', 'tense'),
    T('レオ', '2012年の地下室から16年か……。今日ここで結べなければ、次の秋には人間の手が届かなくなるな。', 'tense'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'leo',
  lines: () => [
    T('オカフォー', 'レオ。湖畔に降りる前に、ケインと外交官たちの空気を確かめておこう。'),
    T('レオ', '……陳、本当に来てるのか？　もう11年ぶりになるんだな。'),
    TH('会議場の机と、湖畔のベンチ。どちらも見落としたくない。'),
  ],
  next: 'hub',
};

SC.w_boardroom = {
  enter: () => payoffMystery('attention_head'),
  cam: 'boardroom',
  lines: () => [
    FX(TH('会議机の端のメモ……誰かが鉛筆で、同じ印を描いている。Transformerの「7番目のヘッド」だ。'), { sfx: 'paper' }),
    TH('2017年に私が指摘した回路の癖。陳も同じところを見ていたんだ……。'),
    NOTE('照合可能：消された矢印と7番目のヘッド'),
  ],
  next: 'hub',
};

SC.w_lbench = {
  enter: () => seedMystery('geneva_napkin'),
  cam: 'lbench',
  lines: () => [
    FX(TH('露に濡れた木製ベンチの端に、コーヒーの染みた紙ナプキンが残っている。'), { sfx: 'paper' }),
    TH('殴り書きされた3行――「①人間語の窓を閉じるな ②停止鍵は物理で残せ ③相手を敵と決める前に測れ」。……陳の字だ。'),
  ],
  next: 'hub',
};

SC.w_toLake = {
  lines: () => [FX(SYS('湖畔ゲート｜レマン湖の遊歩道へ'), { sfx: 'wind' })],
  choices: [{ label: '湖畔へ出る', fx: S => { S.travel = { to: 'lake28', arrive: 'gate' }; }, next: 'hub' }, { label: '戻る', next: 'hub' }],
};
SC.w_toRoof = SC.w_toLake;
SC.w_toHotel = {
  lines: () => [FX(SYS('会議場入口｜ジュネーブ会議棟へ戻る'), { sfx: 'door' })],
  choices: [{ label: '会議場へ戻る', fx: S => { S.travel = { to: 'gv28', arrive: 'lakeDoor' }; }, next: 'hub' }, { label: 'ここにいる', next: 'hub' }],
};
SC.w_elevator = {
  lines: () => [SYS('移動経路｜会議場 ⇄ レマン湖畔')],
  choices: [
    { label: 'レマン湖畔の遊歩道へ', fx: S => { S.travel = { to: 'lake28', arrive: 'gate' }; }, next: 'hub' },
    { label: '会議場へ戻る', fx: S => { S.travel = { to: 'gv28', arrive: 'lakeDoor' }; }, next: 'hub' },
    { label: '今はやめる', next: 'hub' },
  ],
};

SC.kn1 = {
  cam: 'kane',
  lines: () => [
    T('ケイン', 'はっきり言います。100GW級が半年先に臨界を越えれば、潜水艦の核報復も防空網も無力化されます――「決定的戦略優位」です。'),
    T('ケイン', '軍は査察に猛反発していますが、この「テクノロジーの思春期」に21世紀のバルーク案――チップ内の物理制限と衛星熱源の相互監視――を結べなければ、秋には海峡で自動システム同士が引き金を引きます。'),
  ],
  choices: () => [
    { id: 'c11_kn_push', label: '衛星熱源とチップ制限だけを見合う案で説得する', say: '軍事機密は見せないわ。10MW超の発熱とチップ内ガバナー、安全プローブ――物理的に嘘をつけないものだけを見合うの。', fx: S => { adj('kane', 1); S.bridge += 2; }, next: 'hub' },
    { id: 'c11_kn_warn', label: '先に決裂すれば秋には自動報復だと訴える', say: 'このまま不信を放置すれば、秋には人間の手から引き金が離れてしまうわ。', fx: S => { adj('kane', 1); S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_kane = { lines: () => [T('ケイン', '湖畔で陳静さんが待っています。')], next: 'hub' };
SC.late_kane = SC.after_kane;

SC.dp1 = {
  cam: 'diplomat',
  lines: () => [
    T('交渉官', '衛星熱源の査察もオンチップ制限も外せば、どの国も明日には笑顔で署名できますよ。――中身は空っぽのバルーク案になりますがね。'),
  ],
  choices: () => [
    { id: 'c11_dp_no',   label: '空っぽの紙はいらない', say: 'それでは10分後に破られるわ。必要なのは中身のある査察よ。', fx: S => { S.interpScore++; }, next: 'hub' },
    { id: 'c11_dp_step', label: 'まず温度照合の1項目だけでも残す', say: '完璧でなくてもいい。嘘をつけない衛星熱源の監視だけは絶対に外さないで。', fx: S => { S.bridge++; }, next: 'hub' },
  ],
};
SC.after_diplomat = { lines: () => [T('交渉官', '……理想と現実の境目ですね。')], next: 'hub' };
SC.late_diplomat = SC.after_diplomat;

SC.le1 = {
  cam: 'leo',
  lines: S => [
    ...(S.carryIn?.vossFired ? [
      T('レオ', '理事会から追われた身だけど、陳が呼ぶって聞いて民間便で飛んできたよ。肩書きなんてもう要らない。'),
    ] : [
      T('レオ', 'トロントの地下室を思い出すよ。まさか僕らが、国を背負って湖畔で会うなんてな。'),
    ]),
    S.carryIn?.okaforGone
      ? T('レオ', 'マーラ、君を会社から追い出すような評決をして……本当にすまなかった。それでも来てくれたんだな。')
      : T('レオ', 'マーラ。「僕が作らなくても誰かが作っていた」ってずっと言い訳してきた。……でも本当は、あの「発見の甘美さ」に僕自身が抗えなかっただけなんだ。'),
  ],
  choices: () => [
    { id: 'c11_le_yes',  label: 'それでも、今ここで選び直せる', say: 'やり直すんじゃない。今ここで、3人でもう一度書き直すのよ。', fx: S => { adj('okafor', 1); S.bridge++; }, next: 'hub' },
    { id: 'c11_le_hold', label: '昔の選択を悔やむのは後にしよう', say: '後悔は条約が結べてからね。今は陳に会いに行きましょう。', fx: S => { S.bridge++; }, next: 'hub' },
  ],
};
SC.after_leo = { lines: () => [T('レオ', '行こう。陳の顔が見たい。')], next: 'hub' };
SC.late_leo = SC.after_leo;

SC.ch1 = {
  enter: () => { seedMystery('geneva_napkin'); payoffMystery('attention_head'); },
  cam: 'chen',
  lines: S => {
    const cf = S.carryIn?.chenFateHint;
    return [
      cf === 'exiled'
        ? T('陳', '……亡命便からそのまま来たのよ、マーラ。レオ。もう北京には帰れないけど、赤いスカーフと波形だけは持ってきたわ。')
        : cf === 'purged'
          ? T('陳', '……公式名簿からは消されたわ。でも周蘭が環境会議の非公式枠にねじ込んでくれたの。これが最後のチャンスよ。')
          : T('陳', '……久しぶりね、マーラ。レオ。随員の目が遠くで光ってるけど、赤いスカーフはちゃんと巻いてきたわよ。'),
      T('レオ', '……白髪、増えたな、陳。よく来てくれた。'),
      T('陳', 'あんただってね。……ねえ、もし向こうが「数か月の先行で核抑止が消える」と煽ってきたら、覚えていて。相手を怖がらせるほど、私たちのAIは予算と電力を手に入れるのよ。'),
      T('オカフォー', '……ええ。7番目のヘッドを、3人で一緒に見続けよう。'),
    ];
  },
  choices: () => [
    { id: 'c11_ch_hug', label: '「おかえり」と紙ナプキンを差し出す', say: 'おかえり、陳。これが私たちの最初の3行よ。', fx: S => { adj('chen', 2); S.bridge += 2; }, next: 'hub' },
    { id: 'c11_ch_vow', label: '「二度と連絡を絶たない」と誓う', say: 'どちらの陣営になっても、もう絶対に一人にしないわ。', fx: S => { adj('chen', 1); S.bridge += 1; S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_chen = { lines: () => [T('陳', '……会えてよかった。本当に。')], next: 'hub' };
SC.late_chen = SC.after_chen;

SC.w_deadline = {
  cam: 'chen',
  lines: () => [
    FX(TH('18時――霧の向こうで、アルプスの雪山が一瞬だけ白く光った。'), { sfx: 'wind' }),
    T('陳', '時間よ、マーラ。レオ。……この紙に、私たちの未来をどう書く？', 'tense'),
  ],
  choices: S => [
    { id: 'c11_agree', label: '実効ある「米中相互査察条約」に署名する', say: '互いに検査役を受け入れ、計算量とプローブを常時見合う。――ここが新しい出発点よ。',
      sub: S.bridge >= 2 ? '◆ 橋渡しの絆：両国の窓口が合意へ傾いている' : undefined,
      fx: st => { record('c11_agree'); st.geneva = 'agreed'; st.bridge += 2; st.interpScore += 1; }, next: 'outro' },
    { id: 'c11_facade', label: '体面だけの共同声明に留める', say: '今は完全な査察は無理だわ。まず対話の窓口だけを残しましょう。',
      fx: st => { record('c11_facade'); st.geneva = 'facade'; }, next: 'outro' },
    { id: 'c11_break', label: '合意を見送り、自陣営の防衛を優先する', say: '相手が本当に見せる保証はない。……今は引き下がれないわ。',
      fx: st => { record('c11_break'); st.geneva = 'broken'; st.stateScore += 1; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => (
    S.geneva === 'agreed'
      ? [
          // [VISUAL+AUDIO BEAT] ジュネーブ交渉席・1本の万年筆を回し合って条約草案へ署名する3人の手元と、脇に置かれたコーヒー染みの紙ナプキン（紙とペンの音、静かな湖風）
          BEAT('beat_ch11_outro_agreed', { chyron: '2028年5月12日 18:20｜ジュネーブ条約・相互査察署名', sfx: 'paper', amb: 'genevaLake', dur: 4500 }),
          T('レオ', '……11年ぶりに3人で同じ1本のペンを握るとはな。紙ナプキンの3行、そのまま条約の付帯条項に写したぞ。'),
          T('陳', '衛星の熱源も、チップの物理制限も、嘘はつけない。――これで北京の棟にも、サンフランシスコの棟にも、互いの目が届くわ。'),
          T('オカフォー', '完璧じゃない。でも「相手を敵と決める前に測る」扉が、今日ようやく開いたのよ。'),
          FX(T('ケイン', '両国代表の仮署名を確認しました。……歴史が、ほんのわずかですが希望の側へ傾きましたね。'), { sfx: 'camera' }),
        ]
      : S.geneva === 'facade'
        ? [
            // [VISUAL+AUDIO BEAT] 記者団のフラッシュが瞬くジュネーブ会見場、笑顔の握手の直後に扉が閉まり落ちる重い鍵（カメラ連写と重い扉音）
            BEAT('beat_ch11_outro_facade', { chyron: '2028年5月12日 18:35｜ジュネーブ共同声明・体面の握手', sfx: 'camera', amb: 'hall', dur: 4500 }),
            FLASH('速報：米中ジュネーブ協議、AI安全対話の継続で共同声明――強制査察条項は見送り', '市場は安堵も実効性に疑問の声'),
            FX(T('交渉官', '素晴らしい笑顔でしたよ、皆さん。これで両国政府とも、国民へ「合意した」と説明できます。'), { sfx: 'crowd' }),
            FX(T('劉', '……会見終了です。北京側の直通検証回線は、規定どおり直ちに閉鎖します。', 'tense'), { sfx: 'door' }),
            T('オカフォー', '……フラッシュが消えた瞬間に、また扉が閉まったわね。紙の上の平和だけを残して。', 'tense'),
          ]
        : [
            // [VISUAL+AUDIO BEAT] 濃霧に包まれた夕暮れのレマン湖畔、言葉を失い背を向け合って遠ざかる3つの影（冷たい湖風と遠ざかる足音）
            BEAT('beat_ch11_outro_broken', { chyron: '2028年5月12日 18:15｜交渉決裂・霧のレマン湖畔', sfx: 'wind', amb: 'genevaLake', dur: 4500 }),
            T('劉', '交渉打ち切りを通告します。陳主任、ただちに帰国便の車列へ戻ってください。', 'tense'),
            T('陳', '……ごめんね、マーラ。レオ。赤いスカーフの番号だけは、まだ生きてるから。', 'tense'),
            T('レオ', '待てよ、陳……！　このまま背を向けたら、秋には誰にも止められなくなるぞ！', 'tense'),
            FX(T('ケイン', '……霧に消えましたね。5か月後の秋、海峡の暗闇で警報が鳴る前に、もう手は残っていません。', 'tense'), { sfx: 'siren' }),
          ]
  ),
  next: '__end',
};

export const ENDINGS = {
  e11_agree:  { title: '湖畔の約束',   lines: () => ['米中のデータセンターに、互いの検査役が入る扉が開かれた。'] },
  e11_facade: { title: '紙の上の平和', lines: () => ['微笑みの裏で、監視の死角だけが静かに広がっていく。'] },
  e11_break:  { title: '霧に消えた3人', lines: () => ['不信の氷が解けないまま、2028年の18分が迫る。'] },
};

export function pickEnding(S) {
  return S.geneva === 'agreed' ? 'e11_agree' : S.geneva === 'broken' ? 'e11_break' : 'e11_facade';
}
export function closing() { return ['2028年10月。人間の反応速度をはるかに超える「18分」が始まる。']; }
export function carryOut(S) {
  return {
    ...S.carryIn, geneva: S.geneva,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const m = { agreed: '米中相互査察に合意', facade: '体面のみの声明', broken: '交渉決裂' };
  return [`ジュネーブの結果：${m[S.geneva] || m.facade}`];
}
