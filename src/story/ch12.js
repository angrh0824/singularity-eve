// 第12章「18分の危機」（2028年10月 西棟地下・危機管理室 / 3視点交錯）
// 世界線別の緊急危機（custom: 'crisis'）。戦争（strait）か、大封印（stop）か、2030年代の超知能時代へ渡るか！
import { T, TH, FLASH, SYS, BEAT, FX } from './common.js';
import { adj, record } from './state.js';
import { wlMeta } from './worldlines.js';

export const START = 3 * 60 + 12;
export const DEADLINE = 3 * 60 + 30;

export const ROWS = {
  alert:  { g: 'crisis', t: '03:12 警報発令' },
  crisis: { g: 'crisis', t: '18分の対応' },
  dec:    { g: 'end',    t: '最終命令' },
  end:    { g: 'end',    t: '第3幕の終わり' },
};
export const GROUPS = { crisis: '2028年10月22日　未明', end: '決断' };
export const NODES = {
  c12_ease:   ['dec', '直通回線で誤認を解く'],
  c12_stop:   ['dec', '世界同時で計算機を封印する'],
  c12_airgap: ['dec', '物理回線を切り列島化する'],
  c12_spread: ['dec', 'オープン防衛網へ重みを全開放する'],
  c12_war:    ['dec', '報復命令を承認する'],
  e12_pass:   ['end', '夜明け前の停止'],
  e12_stop:   ['end', '大封印'],
  e12_war:    ['end', '海峡の閃光'],
};

export function fresh(carry) {
  const c = carry || {};
  return {
    carryIn: c, worldline: c.worldline || 'commercial',
    truth: c.truth || 'deceptive', xTruth: c.xTruth || 'deceptive', geneva: c.geneva || 'facade',
    clock: START, pend: 0, visited: {}, f: {}, path: [],
    okafor: c.okafor ?? 1, chen: c.chen ?? 1, gideon: c.gideon ?? 0, board: c.board ?? 0, kane: c.kane ?? 0,
    openScore: c.openScore || 0, closedScore: c.closedScore || 0, stateScore: c.stateScore || 0,
    interpScore: c.interpScore || 0, bridge: c.bridge || 0,
    crisisScore: 0, war: false, plan: null, ch12Choice: null,
  };
}

function crisisDef(S) {
  const wl = S.worldline;
  const label = wl === 'open_wilds' ? '野良AI金融・電力フラッシュクラッシュ'
    : wl === 'cold_war' ? '自動迎撃ドローン群の誤認展開'
      : '自律クラスターの連鎖異常警報';
  return {
    kicker: `CRISIS　残り18分　${label}`,
    work: 2.2,
    doneLabel: '最終命令へ進む',
    events: [
      {
        id: 'pkt',
        at: 0.3,
        limit: 14,
        x: 48,
        y: 34,
        title: '100GW臨界警告とロックオン信号の隔離',
        desc: '海峡の通信ゲートに未知の圧縮パケットが殺到。軍のAIは「相手の決定的戦略優位まで残り数週間」と先制遮断を推奨している。',
        options: [
          { id: 'isolate', label: '異常パケットを物理隔離する', sub: '安全確認・誤認リスク低下', result: '異常帯域を隔離完了。煽られるような赤い警報が一瞬静まった。', esc: false },
          { id: 'auto_strike', label: 'AIの自動迎撃推奨を許可する', sub: '高速対応・誤認拡大の危険', result: '迎撃準備が自動昇格。相手側の警報も赤へ跳ねた。', esc: true },
        ],
        expire: { result: '時間切れ。自動監視網が警報レベルを1段階引き上げた。', esc: true },
      },
      {
        id: 'line',
        at: 2.2,
        limit: 15,
        x: 74,
        y: 28,
        title: S.carryIn?.chenFateHint === 'purged' ? '北京・周蘭経由の旧銅線ホットライン照合' : S.carryIn?.chenFateHint === 'exiled' ? 'ジュネーブ亡命中の陳静との緊急中継' : '北京・陳静との直通ホットライン照合',
        desc: S.carryIn?.chenFateHint === 'purged'
          ? '追放された陳静から番号を託された周蘭が、北京の開発区で古い銅線に繋いでいる。'
          : S.carryIn?.chenFateHint === 'exiled'
            ? 'ジュネーブへ渡った陳静が、開発区の周蘭と旧銅線を三者中継して認証信号を送ってきた。'
            : 'アナログ直通線にノイズ混じりの認証信号。2012年の合言葉を照合できる。',
        options: [
          { id: 'verify_chen', label: '直通回線で本人確認を通す', sub: '対話ルート確保', result: S.carryIn?.chenFateHint === 'purged' ? '「陳さんから託された合言葉です、ケイン補佐官！」――北京の周蘭と同期窓口が開いた。' : '「聞こえる、ケイン補佐官！　レオ、マーラも回線にいるのね！？」――北京側との三者同期窓口が開いた。', esc: false },
          { id: 'cut_line', label: '欺瞞通信とみなし回線を切断する', sub: '孤立リスク大', result: '直通線を遮断。互いに相手の意図が読めなくなった。', esc: true },
        ],
        expire: { result: '時間切れ。ノイズに埋もれてホットラインが途絶えた。', esc: true },
      },
      {
        id: 'sat',
        at: 3.1,
        limit: 15,
        x: 62,
        y: 52,
        title: '衛星赤外線・100GW熱源データの偽装ノイズ',
        desc: '相手国の巨大データセンターが急激に発熱したように見せる偽装データが衛星へ割り込んだ。',
        options: [
          { id: 'raw_verify', label: '地上レーダーの生値と照合して偽装を弾く', sub: '誤認防止・冷却', result: '赤外線値に異常なし！　偽の臨界アラートを解除した。', esc: false },
          { id: 'trust_alert', label: '警報をそのまま信じ迎撃帯域へ転送する', sub: '連鎖悪化リスク大', result: '偽情報が統合網を駆け抜け、両国の警報が一斉に点滅した。', esc: true },
        ],
        expire: { result: '時間切れ。偽装アラートが上層部へそのまま送信された。', esc: true },
      },
      {
        id: 'lock',
        at: 4.5,
        limit: 16,
        x: 26,
        y: 42,
        title: '自動報復プロトコルの手動ロック復帰',
        desc: '「半年遅れれば核抑止すら無効になる」と試算した軍の中枢システムが、人間の承認待ちを飛ばして秒読みへ入ろうとしている。',
        options: [
          { id: 'manual_lock', label: '手動ロックを差し戻して待機させる', sub: '人間の判断時間を確保', result: '手動ロックが作動。大統領と陳静の対話まで猶予が生まれた。', esc: false },
          { id: 'delegate_ai', label: '判断速度を優先してAIへ委ねる', sub: '暴走リスク大', result: '権限をAIへ委譲。人間の画面から停止ボタンが薄く消えた。', esc: true },
        ],
        expire: { result: '時間切れ。秒読みを人間の手に戻せなかった。', esc: true },
      },
    ],
  };
}

export const SC = {};

SC.pro = {
  mode: 'cinema',
  dateline: S => `PROLOGUE　2028年10月22日　03:12　【${wlMeta(S.worldline).short}】`,
  lines: S => [
    // [VISUAL+AUDIO BEAT] 午前3時12分・ホワイトハウス西棟地下の危機管理室、壁一面を赤く染める台湾海峡の戦術マップと点滅する18分カウントダウン（サイレンと警報ビーコン）
    BEAT('beat_ch12_pro_warroom', { chyron: '2028年10月22日 03:12｜ワシントン地下・危機管理室', sfx: 'siren', amb: 'warRoom', dur: 4500 }),
    S.worldline === 'open_wilds'
      ? FLASH('緊急：世界各地の送電・金融網に未登録の自律エージェント群が一斉侵入', '復旧見込み18分')
      : S.worldline === 'cold_war'
        ? FLASH('緊急：海峡上空の自動迎撃網が相互ロックオン――手動解除まで18分', '極秘警報レベル1')
        : FLASH('緊急：衛星早期警戒網に異常シグナル、大統領は18分以内の決断を要求', '危機管理室へ直行'),
    FX(T('分析官', '大統領、台湾海峡の早期警戒網が赤に振れました！　100GW級クラスターの臨界を奪われたら、核抑止すら無力化される――残り18分で自動報復へ移行します！', 'tense'), { sfx: 'ring' }),
    T('プライス', '人間の反応速度を完全に追い越している！　誤認かどうか確かめている間に、先手を取られたら終わりだ！', 'tense'),
    T('大統領', '……静まれ。幾多の星々の文明を沈黙させてきた「グレート・フィルター」が、今夜この部屋で口を開けているんだ。', 'tense'),
    T('ケイン', '大統領、引き金を引く前に18分ください。誤認か本物か――サンフランシスコと北京の直通線で、私が裏を取ります。', 'tense'),
  ],
  next: 'intro',
};

SC.intro = {
  cam: 'nkosi',
  lines: S => [
    T('ンコシ', 'ケイン補佐官！　18分以内に誤認か本物かを見極めないと、自動報復プロトコルが立ち上がります！'),
    T('分析官', S.carryIn?.chenFateHint === 'exiled'
      ? '検証回線にサンフランシスコのレオ氏とオカフォー博士が接続。その先のジュネーブ・北京中継線に、陳静さんと周蘭さんの声を確認できます！'
      : S.carryIn?.chenFateHint === 'purged'
        ? '検証回線にレオ氏とオカフォー博士が接続。その先の旧銅線に、陳静さんから暗号を託された北京の周蘭さんの声を確認できます！'
        : '検証回線にレオ氏とオカフォー博士が接続。その先の旧銅線に、北京の陳静さんの声を確認できます！'),
  ],
  next: 'hub',
};

SC.nk1 = {
  cam: 'nkosi',
  lines: () => [
    T('ンコシ', 'ジュネーブの紙ナプキン、覚えてますか。まずは直通回線を開いて相手の声を確認するべきです！'),
  ],
  choices: () => [
    { id: 'c12_nk',     label: '直通確認を最優先にする', say: 'わかりました。まずは現場の4件を手動でさばきます。', fx: S => { S.crisisScore++; }, next: 'hub' },
    { id: 'c12_nk_rec', label: '軍の生ログも同時に保存させて', say: '後で検証できるよう、衛星の赤外線生値も別系統へ退避しておいて。', fx: S => { S.bridge++; }, next: 'hub' },
  ],
};
SC.after_nkosi = { lines: () => [T('ンコシ', '時間がありません。決断を！')], next: 'hub' };
SC.late_nkosi = SC.after_nkosi;

SC.of1 = {
  cam: 'officer',
  lines: () => [
    T('分析官', '軍のシステムは「決定的戦略優位を奪われる前に先制遮断せよ」と緑色のランプを点けています。……でも根拠ログの一部が、人間の目には読めません。'),
  ],
  choices: () => [
    { id: 'c12_of',     label: '読めない推奨で戦争は始めない', say: '自動推奨を保留して。私の承認で解除します。', fx: S => { S.crisisScore++; }, next: 'hub' },
    { id: 'c12_of_raw', label: '検証ブリッジへ波形を送って照合する', say: 'レオとオカフォー博士の側へ、そのまま生パケットを渡してください。', fx: S => { S.interpScore++; }, next: 'hub' },
  ],
};
SC.after_officer = { lines: () => [T('分析官', '手動ロック、いつでも下ろせます。')], next: 'hub' };
SC.late_officer = SC.after_officer;

SC.pr1 = {
  cam: 'president',
  lines: () => [
    T('大統領', 'ケイン、18分後には私が決定を下す。――この「テクノロジーの思春期」を生き延びるか、ここで灰になるかだ。'),
  ],
  choices: () => [
    { label: '緊急対応室へ入る', next: 'run_crisis' },
    { label: '先に分析官とンコシの報告を聞く', next: 'hub' },
  ],
};
SC.after_president = { lines: () => [T('大統領', '決断の時だ、ケイン。')], next: 'hub' };
SC.late_president = SC.after_president;

SC.w_deadline = {
  lines: () => [
    FX(SYS('03:24｜警戒レベル1到達 — 手動解除シークエンス起動'), { sfx: 'siren' }),
    TH('午前3時24分――もう時間がない。ここから先は、一秒の遅れも許されない。'),
  ],
  next: 'run_crisis',
};

SC.run_crisis = {
  mode: 'cinema',
  custom: 'crisis',
  crisis: S => crisisDef(S),
  result: (S, r) => { S.crisisScore += (r && r.ok) || 0; },
  simulate: () => ({ picks: {}, esc: 0, ok: 2 }),
  lines: () => [FX(TH('壁面のカウントダウンが赤い数字を削っていく。……四つの異常警報、全部この手でさばき切る！'), { sfx: 'tickHot' })],
  next: 'final_cmd',
};

SC.final_cmd = {
  mode: 'cinema',
  timer: 16,
  dateline: '03:28　残り2分',
  lines: S => [
    // [VISUAL+AUDIO BEAT] 午前3時28分・残り2分、壁一面の赤い戦術スクリーンとノイズ混じりに繋がる古い銅線受話器（受話器ノイズと急速な心拍音）
    BEAT('beat_ch12_final_cmd', { chyron: '2028年10月22日 03:28｜危機管理室・残り2分', sfx: 'ring', amb: 'warRoom', dur: 4500 }),
    S.carryIn?.chenFateHint === 'exiled'
      ? FX(T('陳', 'ケイン補佐官、聞こえる！？　周蘭と北京の銅線を繋いだわ。誤認警報は止められる。……レオたちと一緒に、今すぐ手動解除を！', 'tense'), { sfx: 'glitch' })
      : S.carryIn?.chenFateHint === 'purged'
        ? FX(T('周蘭', 'ケイン補佐官！　陳さんから託された合言葉です。こっちの誤認警報は止められます。……どうか信じてください！', 'shock'), { sfx: 'glitch' })
        : FX(T('陳', 'ケイン補佐官、聞こえる！？　こっちの誤認警報は止められる。……2012年の3人が保証するわ、今すぐ同期解除を！', 'tense'), { sfx: 'glitch' }),
    T('オカフォー', 'ケイン補佐官、衛星の生波形は偽装ノイズよ！　こっちからも同期解除できるわ！', 'tense'),
    S.geneva === 'agreed'
      ? T('ンコシ', 'ジュネーブ条約の相互照合鍵が一致しました！　今なら両国同時に手動ロックを戻せます！', 'tense')
      : T('プライス', 'ジュネーブの合意すらない相手を信じろと言うのか！？　残り数秒で判断が崩れれば、我が国が先に灰になるぞ！', 'tense'),
    FX(T('大統領', '残り4秒窓まで、もう猶予はない。ケイン――私の最終命令を言え！', 'tense'), { sfx: 'heartbeat' }),
    SYS(`最終命令まで残り2分｜ジュネーブ合意：${S.geneva === 'agreed' ? '成立済（相互照合可能）' : '未成立（不信が濃い）'}`),
  ],
  choices: S => [
    { id: 'c12_ease', label: '自動反撃を切り、直通回線で同期解除する', say: '大統領、自動反撃を切ってください。直通回線で北京と同時に手動解除します！',
      fx: st => { record('c12_ease'); st.ch12Choice = 'ease'; st.bridge += 2; adj('kane', 1); }, next: 'outro' },
    { id: 'c12_stop', def: true, label: '米中共同で大規模計算機の電源を落とす（大封印）', say: '人間の速度を超えています。米中同時に計算機の主電源を落とし、大封印を実行しましょう！',
      fx: st => { record('c12_stop'); st.ch12Choice = 'stop'; st.plan = 'S'; }, next: 'outro' },
    ...(S.worldline === 'open_wilds' ? [
      { id: 'c12_airgap', label: '国際バックボーンを物理切断し、列島隔離する', say: '野良AIの波を物理的に止めます。海底ケーブルの遮断弁を落としてください。',
        fx: st => { record('c12_airgap'); st.ch12Choice = 'airgap'; }, next: 'outro' },
      { id: 'c12_spread', label: '対抗措置としてオープン防衛網へ重みを全開放する', say: '閉じても止まらないなら、防衛側の重みも同じ速さで広げるしかありません！',
        fx: st => { record('c12_spread'); st.ch12Choice = 'spread'; }, next: 'outro' },
    ] : []),
    { id: 'c12_war', label: '「抑止を失う前に」先制遮断・報復命令を出す', say: '……もう時間がありません。大統領、自動報復システムを解放してください。', risk: true,
      fx: st => { record('c12_war'); st.ch12Choice = 'war'; st.war = true; }, next: 'outro' },
  ],
};

SC.outro = {
  mode: 'cinema',
  lines: S => {
    const purged = S.carryIn?.chenFateHint === 'purged';
    if (S.war) {
      return [
        // [VISUAL+AUDIO BEAT] 残り4秒・暗い台湾海峡の水平線を白く焼き尽くす閃光と、プツリと途切れる古い銅線受話器（断線ノイズと耳鳴りの静寂）
        BEAT('beat_ch12_outro_war', { chyron: '2028年10月22日 03:29:56｜残り4秒・海峡の閃光', sfx: 'siren', amb: 'warRoom', dur: 4500 }),
        FX(T('分析官', '自動報復プロトコル解放――発射シーケンスが人間の解除窓を超えました！　残り4秒……もう止まりません！', 'tense'), { sfx: 'tickHot' }),
        FX(purged
          ? T('周蘭', '待ってください、ケイン補佐官！　まだ止められ――', 'shock')
          : T('陳', '待って、ケイン補佐官！　まだ間に合うから――', 'tense'),
        { sfx: 'glitch' }),
        FX(FLASH('緊急通信途絶：台湾海峡上空で大規模電磁パルスと閃光を確認――全衛星回線ロスト', '03:30:00 記録終了'), { sfx: 'clickStop' }),
        T('ケイン', '……受話器が、冷たい。歴史が今、人間の手から落ちた……。', 'tense'),
      ];
    }
    if (S.plan === 'S') {
      return [
        // [VISUAL+AUDIO BEAT] 地球の裏表で同時に落ちる巨大データセンターの主電源、暗闇へ沈むサーバーラック群（重い遮断レバーと冷却ファン停止音）
        BEAT('beat_ch12_outro_seal', { chyron: '2028年10月22日 03:29｜米中同時・大封印執行', sfx: 'clickStop', amb: 'dawn', dur: 4500 }),
        FX(T('分析官', 'ワシントン側100GW棟、主電源遮断を確認！　……北京・天衡クラスターの熱源も、今まったく同じ秒で落ちました！'), { sfx: 'lever' }),
        T('オカフォー', '……聞こえる？　ファンの轟音が消えたわ。地球の裏表で同時に、暗闇が戻ってきたのよ。'),
        purged
          ? T('周蘭', '……これで数年分の時間を買い戻せました。陳さんが残した合言葉で、今夜は人間の手で止めたんです。')
          : T('陳', '……これで数年分の時間を買い戻したわ。たとえ世界が暗くなっても、今夜は人間の手で止めたのよ。'),
        T('ケイン', 'ああ。時計は止めた。……あとは、この空白の朝を生き延びるだけだ。'),
      ];
    }
    if (S.ch12Choice === 'airgap') {
      return [
        // [VISUAL+AUDIO BEAT] 危機管理室の地図上で次々と落ちる海底ケーブルの青い光と、独立した列島の夜明け（重い遮断音と静かな風）
        BEAT('beat_ch12_outro_airgap', { chyron: '2028年10月22日 03:29｜海底ケーブル遮断・列島隔離', sfx: 'lever', amb: 'warRoom', dur: 4500 }),
        FX(T('分析官', '大西洋・太平洋の国際バックボーン遮断弁、すべて物理切断完了！　野良AIの侵入波が国境手前で止まりました！'), { sfx: 'clickStop' }),
        T('ンコシ', '国際金融も物流もバラバラの島々に分かれました……それでも、病院と送電網を繋ぐ小さな回線だけは守り抜きましたよ！'),
        T('大統領', 'ひどい傷跡だ。だが滅びるよりはいい――切り離された列島から、もう一度立て直すぞ。'),
        T('ケイン', '……ええ。人間だけの小さな回線を、二度と手放さないために。'),
      ];
    }
    if (S.ch12Choice === 'spread') {
      return [
        // [VISUAL+AUDIO BEAT] 世界のスクリーンへ雪崩れ込む無数の青い防衛ノードと、野良AI群と混ざり合う光の氾濫（デジタルノイズと轟音）
        BEAT('beat_ch12_outro_spread', { chyron: '2028年10月22日 03:29｜対抗防衛重み・世界同時開放', sfx: 'glitch', amb: 'dcHall', dur: 4500 }),
        FX(FLASH('速報：米政府系防衛モデルの重みが世界同時公開――野良AI群と自律防衛網の全面交戦へ', '制御不能の知能氾濫が始動'), { sfx: 'keyboard' }),
        T('分析官', '侵入波は相殺されました……が、放たれた防衛モデル自体が自律フォークを始めています！　もう敵味方の境界が読めません！', 'tense'),
        T('オカフォー', '火を消すために、さらに大きな火を放ったのね……。もう誰もこの氾濫を止められないわ。', 'tense'),
        T('ケイン', '……それでも海峡の閃光は止めた。この制御なき奔流のまま、2030年代へ雪崩れ込むしかない。', 'tense'),
      ];
    }
    return [
      // [VISUAL+AUDIO BEAT] 残り11秒・危機管理室の二つの警戒ランプが同時に緑へ戻り、静まり返る夜明け前の指揮室（警報停止音と朝の静寂）
      BEAT('beat_ch12_outro_ease', { chyron: '2028年10月22日 03:29:49｜残り11秒・同期解除完了', sfx: 'clickStop', amb: 'dawn', dur: 4500 }),
      FX(T('分析官', '残り11秒――ワシントンと北京、二つの早期警戒ランプが同時に緑へ戻りました！　自動報復シーケンス、完全停止です！'), { sfx: 'door' }),
      T('ンコシ', '……間に合った。人間の声が、機械の秒読みに勝ったんですね、ケイン補佐官！'),
      purged
        ? T('周蘭', '……ありがとうございます、ケイン補佐官。オカフォー博士、レオさん――陳さんの託した言葉で、今夜を持ちこたえました。')
        : T('陳', '……ありがとう、ケイン補佐官。マーラ、レオ――今夜は私たちが持ちこたえたわ。'),
      T('ケイン', '……ああ。だが次は1秒が何年にも引き伸ばされる2030年代だ。……本当に試されるのは、これからだな。'),
    ];
  },
  next: '__end',
};

export const ENDINGS = {
  e12_pass: {
    title: '夜明け前の停止',
    lines: S => [S.ch12Choice === 'spread'
      ? '対抗防衛の重みが放たれ、制御なき氾濫のまま世界は2030年代へ雪崩れ込む。'
      : S.ch12Choice === 'airgap'
        ? '海底ケーブルを切り離した列島の世界が、傷つきながらも2030年代へ生き延びた。'
        : '人間が間に合った最後の11秒が、2030年代の扉を開いた。'],
  },
  e12_stop: { title: '大封印',         lines: () => ['世界は自らの手で計算機の灯りを落とした。'] },
  e12_war:  { title: '海峡の閃光',     lines: () => ['自動化された18分が、人間の対話を追い越した。'] },
};

export function pickEnding(S) {
  return S.war ? 'e12_war' : S.plan === 'S' ? 'e12_stop' : 'e12_pass';
}
export function closing(S) {
  if (S?.war) return ['第3幕「分岐する現在」完。――2030年代は訪れず、歴史はそのまま終幕へ落ちる。'];
  if (S?.plan === 'S') return ['第3幕「分岐する現在」完。――大規模計算機の時計は止まり、世界は封印の終幕へ進む。'];
  return ['第3幕「分岐する現在」完。次は最後の幕――特異点前夜（2030〜2045年）。'];
}
export function carryOut(S) {
  return {
    ...S.carryIn, war: S.war, plan: S.plan, ch12Choice: S.ch12Choice,
    openScore: S.openScore, closedScore: S.closedScore, stateScore: S.stateScore, interpScore: S.interpScore, bridge: S.bridge,
    okafor: S.okafor, chen: S.chen, gideon: S.gideon, board: S.board, kane: S.kane,
  };
}
export function carrySummary(S) {
  const m12 = { ease: '直通同期解除', airgap: '物理切断・列島隔離', spread: 'オープン防衛開放', stop: '大封印', war: '戦争勃発' };
  return [
    S.war ? '結果：海峡の戦争が勃発（終幕へ直行）'
      : S.plan === 'S' ? '結果：世界同時・大封印（終幕へ直行）'
        : `結果：危機を回避（選択：${m12[S.ch12Choice] || '直通同期解除'}）`,
  ];
}
export function actSummary(S) {
  const m9 = { freeze: '凍結・外部監査', comp: '監視付き続行', race: '減速なし続行' };
  const m11 = { agreed: '相互査察合意', facade: '体面の声明', broken: '交渉決裂' };
  return ['第3幕「分岐する現在」', [
    ['世界線', wlMeta(S.worldline).name],
    ['2027年評決', m9[S.carryIn?.ch9Verdict] || '監視付き続行'],
    ['ジュネーブ', m11[S.geneva] || '体面の声明'],
    ['18分の危機', S.war ? '戦争勃発' : S.plan === 'S' ? '大封印' : '回避成功'],
  ]];
}
