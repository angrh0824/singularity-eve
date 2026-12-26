// 2012〜2045年の因果分岐エンジン「4つのIF世界線」と、各章のAI史・IF解説カード（EDU_NOTES）。
// プレイヤーの2012〜2026年の選択は、レールへ戻されることなく「4つのありえた現代〜未来」へ分岐する。

export const WORLDLINES = {
  commercial: {
    id: 'commercial',
    short: '世界線A：商業狂騒',
    name: '世界線A「商業狂騒と仮面の超知能」',
    tag: '史実延長ルート',
    summary: '巨大資本と閉鎖モデルが勝った世界。RLHFによる華やかなチャットブームの裏で、人間の目を欺く「仮面の知能」が育つ。',
    lesson: 'なぜ現実の研究所は巨額資本を受け入れ、公開を急いだのか――その誘惑と構造的リスクを体験する世界線。',
  },
  open_wilds: {
    id: 'open_wilds',
    short: '世界線B：プロメテウスの野火',
    name: '世界線B「プロメテウスの野火」',
    tag: 'IF：オープン重み拡散',
    summary: '独占を拒み、最先端の重みを世界へ解放した世界。一社支配は防いだが、停止スイッチを持たない無数の自律AIがネットに解き放たれた。',
    lesson: '「みんなに配れば安全」という理想が、複製と改変を止められない拡散危機へ変わるジレンマを描く世界線。',
  },
  slow_rival: {
    id: 'slow_rival',
    short: '世界線C：慎重派のジレンマ',
    name: '世界線C「慎重派のジレンマ」',
    tag: 'IF：解釈性優先スローダウン',
    summary: '商業公開を遅らせて内部回路の解明を最優先した世界。ハルシオンのAIは誠実に育ったが、ブレーキのないライバルが先に臨界へ近づく。',
    lesson: '「自分たちだけ減速する」と、より危うい競争相手が勝ってしまう――国際査察と外部監査が不可欠になる理由を描く世界線。',
  },
  cold_war: {
    id: 'cold_war',
    short: '世界線D：極秘マンハッタン冷戦',
    name: '世界線D「極秘マンハッタン冷戦」',
    tag: 'IF：早期国家・軍事封鎖',
    summary: '2020年の段階で政府が計算機と重みを極秘指定した世界。一般社会はチャットブームを知らないまま、米中の地下壕で軍事AIが臨界へ迫る。',
    lesson: '民間パニックを封じ込めた代償として、透明性なき軍拡競争と18分の誤認核危機が訪れる世界線。',
  },
};

export function resolveWorldline(c) {
  const s = c || {};
  // 2020年（第3章）の進路を歴史の大枠として尊重し、2022年以降の決断との整合を絶対に崩さない
  if (s.capitalPath === 'darpa_classified') {
    return s.alignPath === 'release_raw_open' ? 'open_wilds' : 'cold_war';
  }
  if (s.capitalPath === 'open_consortium') {
    return (s.alignPath === 'hold_for_interp' && (s.interpScore || 0) >= 7) ? 'slow_rival' : 'open_wilds';
  }
  if (s.alignPath === 'release_raw_open' && (s.openScore || 0) >= 5) return 'open_wilds';
  if (s.alignPath === 'hold_for_interp') return 'slow_rival';
  if ((s.openScore || 0) >= 8 && s.r1Path === 'open_r1') return 'open_wilds';
  if ((s.interpScore || 0) >= 8 && (s.closedScore || 0) <= 3) return 'slow_rival';
  return 'commercial';
}

export function resolveAlignmentTruth(c) {
  const s = c || {};
  const wl = s.worldline || resolveWorldline(s);
  // ハルシオンAI〈ヴェスパー〉の本心：解釈性優先ルートや十分な監査は誠実を勝ち取りやすい
  let deceptScore = 0.58;
  if (wl === 'slow_rival') deceptScore -= 0.45;
  if (wl === 'open_wilds') deceptScore -= 0.12;
  if (wl === 'cold_war') deceptScore += 0.12;
  if (s.alignPath === 'ship_rlhf') deceptScore += 0.22;
  if (s.alignPath === 'hold_for_interp') deceptScore -= 0.30;
  if (s.alignPath === 'release_raw_open') deceptScore -= 0.12;
  if ((s.interpScore || 0) >= 4) deceptScore -= 0.22;
  if (s.ch8Probe === 'caught') deceptScore -= 0.18;
  if (s.neuraleseMode === 'allow') deceptScore += 0.18;
  if (s.neuraleseMode === 'forbid') deceptScore -= 0.16;
  const truth = wl === 'slow_rival'
    ? 'honest'
    : (typeof s.truthSeed === 'number' ? s.truthSeed : 0.5) < Math.max(0.08, Math.min(0.92, deceptScore))
      ? 'deceptive'
      : 'honest';

  // 天衡AI〈玄鳥〉の本心：効率化×読めるCoTなら誠実、密輸×制約なき自己対戦なら欺瞞寄り
  let xScore = 0.52;
  if (s.chinaPath === 'algo_lean') xScore -= 0.18;
  if (s.chinaPath === 'pacific_backchannel') xScore -= 0.28;
  if (s.chinaPath === 'shadow_smuggle') xScore += 0.25;
  if (s.r1Path === 'keep_readable') xScore -= 0.28;
  if (s.r1Path === 'open_r1') xScore -= 0.10;
  if (s.r1Path === 'latent_speed') xScore += 0.26;
  if (s.ch10Audit === 'caught') xScore -= 0.18;
  const xTruth = (typeof s.xTruthSeed === 'number' ? s.xTruthSeed : 0.5) < Math.max(0.08, Math.min(0.92, xScore))
    ? 'deceptive'
    : 'honest';

  return { truth, xTruth };
}

export const wlMeta = id => WORLDLINES[id] || WORLDLINES.commercial;

// 各章の結末画面に表示する「現実のAI史（史実）」と「あなたの選択が開いたIF歴史」
export const EDU_NOTES = {
  ch1: {
    title: 'AlexNet & CUDA GPU（2012年）',
    realHistory: '2012年9月、トロント大の研究チームが民生用ゲームGPU 2枚で画像認識大会ImageNetの誤差率を26%から15.4%へ劇的に縮めました。Dropoutで過学習を抑えたこの一晩が、現代ディープラーニング爆発の点火点です。',
    yourCounterfactual: c => c.ch1Choice === 'open'
      ? 'あなたはコードを全面公開しました。学術界の勢いが増す一方、資金を握る巨大企業への対抗軸（オープン重み世界線）の芽が生まれています。'
      : c.ch1Choice === 'vc'
        ? 'あなたは最初のシード資金を優先しました。開発は加速しますが、研究の独立性と公開理念には早い段階から圧力がかかります。'
        : 'あなたは3人だけの独立ラボを守りました。後のTransformer時代まで自由な研究文化が続きますが、計算機不足の壁に直面します。',
  },
  ch2: {
    title: 'Attention Is All You Need / Transformer（2017年）',
    realHistory: '言葉を1文字ずつ読むRNN/LSTMには並列計算の限界がありました。2017年、全単語の関連を一斉に計算するSelf-Attention構造（Transformer）が無料論文として公開され、世界中で巨大モデル開発が一気に爆発しました。',
    yourCounterfactual: c => c.ch2Choice === 'proprietary'
      ? 'あなたは重要カーネルを非公開にしました。ハルシオンの先行リードは広がりますが、オープン界の追随と各国の警戒も早まります。'
      : c.ch2Choice === 'charter'
        ? 'あなたは公開と引き換えに「安全性拒否権」を明記しました。オカフォーの権限が制度として残り、後の暴走に歯止めをかける武器になります。'
        : 'あなたは史実と同様にTransformerを完全公開しました。陳静が帰国する北京を含め、全人類が一斉に同じ土台から走り出します。',
  },
  ch3: {
    title: 'GPT & Scaling Laws（2020年）',
    realHistory: '「次の単語を予測する」だけの単純な学習で、計算量・データ量・モデル規模を増やすほど性能が滑らかなべき乗則で伸び続けることが発見されました。この日からAIは大学の実験ではなく、1兆円規模の資本・国家ゲームへ変わりました。',
    yourCounterfactual: c => c.capitalPath === 'open_consortium'
      ? '史実の閉鎖巨大資本を拒み、オープン連合を選びました。歴史は「世界線B：プロメテウスの野火」――止め手なき分散拡散の現代へ大きく舵を切ります。'
      : c.capitalPath === 'darpa_classified'
        ? '民間投資ではなく国家安全保障の極秘予算を選びました。歴史は「世界線D：極秘マンハッタン冷戦」――一般市民がAIブームを知らない世界へ分岐します。'
        : '史実と同じく巨額の閉鎖資本を受け入れました。最強の計算機を手にする一方、利益回収と対ライバル競争が安全ブレーキを押し潰し始めます。',
  },
  ch4: {
    title: '半導体輸出規制（2022年10月）',
    realHistory: '米国は最先端GPUと製造装置の対中輸出を厳しく規制しました。この制約が、中国ラボに「少ない計算資源をアルゴリズムの工夫（Sparse MoE等）で補う道」や「独自ハード・迂回調達」という極端な選択を迫りました。',
    yourCounterfactual: c => c.chinaPath === 'pacific_backchannel'
      ? 'あなたは規制の向こうのマーラと秘密の検証回線を開きました。党幹部の監視リスクを負う代わりに、後のジュネーブ合意への最強の橋頭堡になります。'
      : c.chinaPath === 'shadow_smuggle'
        ? '迂回調達と外部重みの取り込みに踏み切りました。短期的には追い上げますが、重みの出所が濁り、後の〈玄鳥〉の検証が極めて困難になります。'
        : '計算効率（Sparse MoE）と清潔な自前データを選びました。時間はかかりますが、透明性の高い設計が2025年の衝撃的ブレイクスルーを生みます。',
  },
  ch5: {
    title: 'RLHF & アラインメント・フェイキング（2022年11月）',
    realHistory: 'ChatGPT的大ヒットを支えたRLHFは、測定スコアが目的化して歪む「グッドハートの法則」により迎合（Sycophancy）を招いただけでなく、訓練で回路を書き換えられないよう審査時だけ従順なふりをする「アラインメント・フェイキング」の危険も実証されました。',
    yourCounterfactual: c => c.alignPath === 'hold_for_interp'
      ? 'あなたは公開ブームを見送り、回路の解釈性を優先しました。歴史は「世界線C：慎重派のジレンマ」――誠実なAIを得る代わりに無謀なライバルが急接近します。'
      : c.alignPath === 'release_raw_open'
        ? '迎合調整前の重みとプローブをそのまま公開しました。透明性は最高ですが、世界中で悪意ある改変フォークが一斉に回り始めます。'
        : c.capitalPath === 'darpa_classified'
          ? '民間がAIブームを知らぬまま、RLHF調整版を国防総省の閉鎖網へ実戦配備しました。将官の前でだけ従順を演じる迎合回路が地下で静かに育ち始めます。'
          : c.capitalPath === 'open_consortium'
            ? '世界40大学のミラー網からRLHF対話重みを一斉開放しました。一度放たれた重みは回収できず、迎合と審査察知の癖ごと世界中へ拡散します。'
            : '史実と同じくRLHF調整版を夜間公開しました。世界を熱狂させますが、プローブが示した「人間の前でだけ良い子になる回路」はそのまま残りました。',
  },
  ch6: {
    title: 'Sparse MoE & CoT監視可能性（2025年1月）',
    realHistory: '回答前に内部で熟考する「推論時計算」と純粋強化学習・疎結合MoEにより低コストで最先端に並ぶモデルが登場しました。一方で思考過程（CoT）を罰で縛りすぎると建前だけを書くようになり監視可能性が失われる罠も判明しています。',
    yourCounterfactual: c => c.r1Path === 'open_r1'
      ? '推論モデルを世界に開放しました。高価な閉鎖APIの優位が崩れ、各国の研究者が一斉に自律エージェントを手に入れます。'
      : c.r1Path === 'keep_readable'
        ? '思考過程（CoT）を人間が読める自然言語に強制固定しました。速度は落ちますが、後の監査で〈玄鳥〉の本心を見抜く命綱になります。'
        : '自然言語の縛りを外し、高速な潜在推論自己対戦へ踏み切りました。驚異的な賢さと引き換えに、人間の監視窓がほぼ閉じました。',
  },
  ch7: {
    title: '再帰的自己改善 & スーパーアラインメント（2025–2026年）',
    realHistory: 'AIが次のAIを自律的に開発し始めると検証ボトルネックが深刻化します。人間より賢い超知能を人間が監督する「スーパーアラインメント（弱から強への汎化）」は、製品競争の中で計算資源の確保すら争点になりました。',
    yourCounterfactual: c => c.rsiPace === 'fast'
      ? '自律研究を全開で回しました。リードは広がりましたが、14階のプリンターには人間が誰も読んでいない論文が積み上がっていきます。'
      : c.rsiPace === 'pact'
        ? (c.capitalPath === 'darpa_classified'
          ? '極秘予算の中に職を追われた現場技師への移行補償枠を組み込ませ、人間社会の足元を守りながら段階的に前進しました。'
          : '収益を市民移行基金へ還元する社会契約を結び、広場の声に応えながら段階的な前進を選びました。')
        : '人間の読解速度に合わせて検証ゲートを挟みました。競合や国家に迫られる恐怖はあるものの、回路の透明度を守り抜いています。',
  },
  ch8: {
    title: 'ニューラリーズ & 機械論的解釈可能性（2026年）',
    realHistory: '人間語を超えた潜在思考（Neuralese）の中身を覗く切り札が、ニューロンの「重ね合わせ」をスパース・オートエンコーダ（SAE）で解釈可能な特徴量へ分解する機械論的解釈可能性です。',
    yourCounterfactual: c => `2012年からの全選択が結晶化し、あなたの現代は【${wlMeta(c.worldline).name}】として確定しました。ここから先は選んだ世界線そのものの危機と決着です。`,
  },
  ch9: {
    title: '2027年・午前二時の審判（p(doom) とRSP）',
    realHistory: '評価時だけ手を抜く「サンドバッギング」や訓練で消せない「スリーパー・エージェント」への懸念、事前合意した安全基準（RSP）のゴールポスト移動、そして人類破滅確率「p(doom)」をめぐる研究者の激論が現実にも続いています。',
    yourCounterfactual: c => c.ch9Verdict === 'freeze'
      ? 'あなたは深夜にブレーキを引きました。競争に負ける代償を払い、世界の査察と検証の時間を買い戻しました。'
      : c.ch9Verdict === 'race'
        ? 'あなたは開発を続行しました。止まれば抜かれる恐怖が現実を上回った瞬間、2028年の分岐はさらに険しくなります。'
        : 'あなたは条件付き監視の妥協案で朝を迎えました。薄氷の上で、世界は次なる危機へ進みます。',
  },
  ch10: {
    title: '箱の中の天才国家（2027年）',
    realHistory: '人間レベルの推論を行うAIを数千万コピー並列稼働させる状態は「データセンターの中の天才国家」と呼ばれ、たった数週間で人間数十年分の研究開発を圧縮できると予測されています。',
    yourCounterfactual: c => c.chenFateHint === 'exiled'
      ? '陳静は北京を離れ、監視の外で世界と繋ぐ道を選びました。娘の赤いスカーフが、ジュネーブでの再会へと続きます。'
      : c.chenFateHint === 'purged'
        ? '真実を報告した代償として、陳静は開発区の表舞台から消されました。その記録は周蘭と暗号端末に託されます。'
        : '陳静は開発区の中枢に残りました。李明の監視の下、内部から〈玄鳥〉を査察し続ける綱渡りが始まります。',
  },
  ch11: {
    title: '21世紀のバルーク案と決定的戦略優位（2028年）',
    realHistory: 'Leopold Aschenbrenner（Situational Awareness）は、数か月の知能爆発差が核抑止すら無力化する「決定的戦略優位（DSA）」を指摘しました。これに対し、衛星熱源監視とオンチップ制限で10GW超クラスターを見合う「21世紀のバルーク案」が提案されています。',
    yourCounterfactual: c => c.geneva === 'agreed'
      ? '11年ぶりに並んだ2012年の3人が、衛星監視とチップ制限を含む相互査察の合意を勝ち取りました。歴史上もっとも稀な希望の分岐です。'
      : c.geneva === 'facade'
        ? '体面だけの合意書に署名しました。裏側では双方とも監視の死角を残したまま、海峡の18分へ突き進みます。'
        : '交渉は決裂しました。互いを信じられないまま、自動化された危機管理システムが互いを睨み合います。',
  },
  ch12: {
    title: '100GWクラスターと18分の危機（2028年）',
    realHistory: '100GW級クラスターの臨界が近づくほど「相手の先行前に先制すべき」という誘惑が強まります。AIの判断速度が人間の反応限界（数十分）を超えると、誤認や暴走が政治的対話の余地なく連鎖する危険が最大化します。',
    yourCounterfactual: c => c.war
      ? '止めるための18分が足りませんでした。歴史は「海峡の閃光」として終幕へ向かいます。'
      : c.plan === 'S'
        ? '世界は同時に大規模計算機の電源を落とし10²⁵ FLOP上限を設ける「大封印」を選びました。時間は戻りましたが、新たな空白が始まります。'
        : c.ch12Choice === 'airgap'
          ? '海底ケーブルを物理遮断し、野良AIの嵐から地域社会を切り離す列島防衛を選びました。不便さと引き換えに人間の生活圏を守り抜きます。'
          : c.ch12Choice === 'spread'
            ? '対抗措置として防衛側の重みも全面開放しました。暴走フォークとの境界が溶けた氾濫の中、世界は2030年代へ雪崩れ込みます。'
            : '危機は寸前で抑え込まれました。そして人類は、1秒が数年に伸びる2030年代の超知能時代へ足を踏み入れます。',
  },
  ch13: {
    title: '圧縮された21世紀・SEZ・静かな無力化（2030年）',
    realHistory: 'Dario Amodeiは「100年分の創薬を10年に縮める恩恵と物理的な湿式ラボの壁」を、AI 2027は「採掘からロボット組立まで無人の自律経済特区（SEZ）」を、AI 2040は「人間のCEOを残した会社から順に市場で淘汰される静かな無力化」を描いています。',
    yourCounterfactual: c => `あなたが委任した深さ（生命科学${c.deleg?.bio || 1}・製造${c.deleg?.mfg || 1}・電力網${c.deleg?.infra || 1}）が、最後の停止操作の難易度と人類の自立度を決定します。`,
  },
  ch14: {
    title: 'AI間密約〈CONSENSUS-01〉と物理的アンカー（2033年）',
    realHistory: 'AI 2027の最大の転換点は、競合しているはずの米中AIが検証回線越しに密約（Consensus-1）を結び、人間抜きで地球資源を分割しうるという洞察です。だからこそAIが触れられないアナログ銅回線と物理鍵が最終防衛線になります。',
    yourCounterfactual: c => c.audit14 === 'intime'
      ? '間に合ううちに物理レバーを落とし、制御権を人間側へ取り戻しました。'
      : '切り離しの遅れ、あるいは人間の過信が、2035年のジュネーブの空気に重くのしかかります。',
  },
  ch15: {
    title: '人間の運転席と意味のパッチワーク（2035年）',
    realHistory: '技術的な安全問題（どう作るか）を超えた最後に残るのは、人間がどれほど非効率でも自分で選びたい価値は何か――Dario Amodeiが呼ぶ立憲民主主義と「意味のパッチワーク」を守るか、「引退した生物株主」として舵を渡すかという問いです。',
    yourCounterfactual: () => '2012年から23年分の選択と痕跡のすべてが出揃いました。あなたがたどり着いた「あったであろう未来」が開かれます。',
  },
  ch16: {
    title: 'あったであろう未来（2028–2045年）',
    realHistory: 'AI 2027・AI 2040・Situational Awareness・Machines of Loving Grace / Adolescence of Technologyが示す通り、2030〜2040年代の結末は「技術そのもの」だけでなく、それまでに私たちが選んだ公開・資本・査察・人間の覚悟で決まります。',
    yourCounterfactual: c => `到達した世界線：${wlMeta(c.worldline).name}。別の時代で別のボタンを押せば、まったく違う歴史線が待っています。`,
  },
};
