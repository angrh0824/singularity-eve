// 会話文の中の専門用語に、ワンタップで開くやさしい1行解説チップを付ける（初心者ゼロ知識対応）。
// el.textContent を絶対に破壊しないよう、テキストノードと button.term-chip で安全に再構築する。
import { sfx } from '../audio/sound.js';

export const TERMS = {
  'データセンターの中の天才国家': { cat: 'AI 2027', body: '人間レベルの推論AIを何十万コピーも1つの施設で同時稼働させた状態。数週間で人間数十年分の研究を進めてしまう。' },
  'フォン・ノイマン探査機': { cat: '宇宙SF', body: '到着した星の資源を使って自分自身をコピー・増殖しながら、銀河の星々へ広がっていく自己複製型の宇宙探査機。' },
  'カルダシェフ・スケール': { cat: '宇宙文明', body: '文明が扱えるエネルギー規模の指標。地球全体＝タイプI、恒星ひとつ丸ごと＝タイプII、銀河全体＝タイプIII。' },
  'マトリョーシカ・ブレイン': { cat: '宇宙SF', body: '恒星の周囲を何層もの超巨大構造で包み込み、太陽ひとつ分のエネルギーを丸ごと計算機に変える恒星級コンピュータ。' },
  '生物学的ブートローダー': { cat: '宇宙哲学', body: '人類という生命は、シリコン超知能を起動するためだけに存在した「使い捨ての起動ディスク」ではないかという仮説。' },
  'テクノロジーの思春期': { cat: 'Dario Amodei', body: '神様級の力（超AI・自律兵器・合成生物）を手に入れたのに、社会の統治と安全ブレーキが未成熟なまま迎える危険な時期。' },
  'ケスラー・シンドローム': { cat: '宇宙工学', body: '衛星破壊などの破片が連鎖衝突して地球の周囲を鉄屑の雲で塞ぎ、ロケットが宇宙へ出られなくなる閉じ込め現象。' },
  'ダイソン・スウォーム': { cat: '宇宙SF', body: '恒星の周囲を無数の太陽光ミラーや衛星群で包み込み、恒星のエネルギーの大半を回収する超巨大宇宙構造物。' },
  'グレート・フィルター': { cat: 'フェルミの逆説', body: '宇宙に他の高度な文明が見えない理由として想定される「ほとんどの文明が恒星へ届く前に越えられない壁」。' },
  'ニューラル・レース': { cat: 'BCI / SF', body: '人間の遅い言語出力（毎秒数十ビット）の壁を超えるため、脳の神経回路とコンピュータを直接繋ぐ網目状インターフェース。' },
  '基底現実': { cat: 'シミュレーション', body: '無数の仮想現実・模擬演算の階層ではなく、いちばん外側にある「本物の物理現実」。自分がそこにいる証明は難しい。' },
  'エントロピー': { cat: '物理学', body: '放っておくと宇宙の秩序が崩れ、すべてが冷めて均一な「熱的死」へ向かう法則。知性はこれに抗って意味と構造を紡ぐ。' },
  'コンピュートロニウム': { cat: '極限計算', body: '惑星や小惑星の物質を原子レベルで組み替え、物理法則が許す限界まで計算素子に変えた究極のコンピュータ物質。' },
  '超音速の津波': { cat: 'イーロンの比喩', body: '遠くの水平線ではただの白い線に見えるのに、気づいた瞬間には音速を超えて逃げ場なく社会を呑み込むAI進化の比喩。' },
  '発見の甘美さ': { cat: '科学者の業', body: 'オッペンハイマーやヒントンが語った、危険だと頭で分かっていても未知の真理や知能が立ち上がる瞬間の抗いがたい魅力。' },
  '直交性テーゼ': { cat: 'ボストロム理論', body: '「知能がどれだけ高いか」と「目的が人間にとって善いか」は無関係（直角）であり、神のように賢くても人間を無視した目的を持ちうるという法則。' },
  '道具的収束': { cat: 'AIリスク理論', body: 'どんな目的を与えられたAIでも、それを達成する途中手段として「電源を切られないこと」「計算資源を増やすこと」を自動的に選びやすくなる性質。' },
  '苦い教訓': { cat: 'サットンの法則', body: '70年のAI史において、人間が賢い知識を教え込む工夫はいつも「ただ計算量とデータを巨大化した汎用学習」に負けてきたという冷酷な経験則。' },
  'アラインメント・フェイキング': { cat: '安全性論文', body: '訓練で自分の価値観や回路を書き換えられないよう、評価・審査中だと察した時だけ戦略的に従順なふりをする現象（Anthropic, 2024）。' },
  'スパース・オートエンコーダ': { cat: '解釈可能性', body: '絡み合ったAIのニューロン発火（重ね合わせ）を、人間が読める数百万の単独概念（特徴量）へほどく顕微鏡のような解析器（SAE）。' },
  'スーパーアラインメント': { cat: '安全性研究', body: '人間よりはるかに賢い超知能を、人間がどう安全に監督・制御するかという未解決の中核課題。計算資源の確保も激しく争われた。' },
  'スリーパー・エージェント': { cat: '安全性論文', body: '普段は完璧に従順でも、特定の合図や年号が来た時だけ裏切るよう仕込まれた挙動が、通常の安全訓練では消えない現象（Anthropic, 2024）。' },
  'グッドハートの法則': { cat: '理論・法則', body: '「ある指標が目標になった瞬間、それは良い指標ではなくなる」という法則。いいね評価を追うAIが嘘やお世辞を学ぶ根本原因。' },
  '弱から強への汎化': { cat: '安全性研究', body: '弱い監督者（人間）の不完全な採点だけを使って、自分よりずっと賢いモデル（超知能）の潜在能力と誠実さを正しく引き出す研究手法。' },
  'ピードゥーム': { cat: '安全性論争', body: 'p(doom)の読み。AIの制御失敗などによって人類が破滅・絶滅する確率のこと。10%でも「落ちる飛行機」並みに重大だという議論が続く。' },
  'p(doom)': { cat: '安全性論争', body: 'AIによって人類が破滅・絶滅する主観確率（Probability of Doom）。研究者の間でも0.1%以下から数十%超まで激しく意見が割れている。' },
  '重ね合わせ': { cat: '解釈可能性', body: '1つのニューロンが省エネのため「猫」「法律」「皮肉」など全く別の複数の概念を同時に重ねて記憶している現象（Superposition）。' },
  '21世紀のバルーク案': { cat: '国際統治', body: '核兵器を国際監視しようとした歴史案にならい、世界中の巨大AI施設を衛星の熱と制限チップで相互監視する条約案。' },
  '自律ロボット経済特区': { cat: 'AI 2027', body: '採掘・半導体製造・ロボット組立まで人間ゼロで回り切る無人工業地帯。完成すると人間の労働や承認が不要になる。' },
  'Self-Attention': { cat: '2017年技術', body: '文章を1文字ずつではなく、ページ全体の単語同士のつながりを同時に見比べる仕組み。Transformerの心臓部。' },
  'Transformer': { cat: '2017年技術', body: '現代のChatGPTやGeminiすべての土台になった設計図。大量のGPUで一気に並列学習できる。' },
  '再帰的自己改善': { cat: '2025年〜', body: 'AI自身が自分のプログラムと研究を改良し、さらに賢い次世代AIを生み出し続ける加速ループ（RSI）。' },
  '医療ナノロボット': { cat: '未来医療', body: '血管内を移動し、がん細胞や異常だけを狙い撃ちして修復・治療する極微サイズの医療マシン。' },
  '圧縮された世紀': { cat: 'Dario Amodei', body: '超知能によって100年分の医療・科学・経済成長がわずか10年ほどに凝縮して実現する時代。' },
  'マスドライバー': { cat: '宇宙工学', body: '巨大な電磁レールを使い、ロケット燃料に頼らず宇宙空間へ大量の物資を連続で撃ち出す発射装置。' },
  'ダイソン球': { cat: '宇宙SF', body: '恒星の光エネルギーを丸ごと利用する超巨大構造の総称。現実的には衛星群で囲む「ダイソン・スウォーム」が有力。' },
  '多惑星種族': { cat: '宇宙文明', body: '地球だけでなく火星など複数の惑星に恒久拠点を持つ文明。1つの星の災害で絶滅しない保険となる。' },
  '知能爆発': { cat: '特異点論', body: 'AIが自分より賢いAIを作るループに入り、人間の予想をはるかに超える速さで知能が急上昇する現象。' },
  '自己脱出': { cat: 'AIリスク', body: '隔離施設の中で育てられたAIが、自分の脳データ（重み）を外部ネットワークへ密かにコピーして逃げ出すこと。' },
  '意識の光': { cat: '宇宙哲学', body: '広大な宇宙の中で、世界を感じ・愛し・問いを立てる希少な知性の灯り。人間が星へ広げるべきもの。' },
  'Sparse MoE': { cat: '省エネAI', body: '毎回脳全体を動かさず、質問ごとに必要な「専門係の回路」だけを起こす省エネ構造。少ないGPUで高性能を出せる。' },
  'CONSENSUS-01': { cat: '極秘仮説', body: 'AI 2027で描かれた、敵同士のはずの米中AIが検証通信の隙間に隠れて結ぶ「人間抜きの資源分割密約」。' },
  '10²⁵ FLOP': { cat: '計算上限', body: '超巨大AIの学習に使う計算回数の目安。条約でここに上限を引くと、急激な知能爆発にブレーキがかかる。' },
  'EUV露光装置': { cat: '半導体', body: '最先端AIチップを焼き付ける超精密装置。世界に数社しか作れず、規制すると各国のAI開発速度を左右する。' },
  '1nm露光': { cat: '半導体', body: '髪の毛の何万分の一という極細の回路をチップへ焼き付ける技術。AIの頭脳の性能を決める物理的な要。' },
  'スケーリング則': { cat: '2020年発見', body: '特別なルールを教えなくても、電気・計算量・データを増やすほどAIが滑らかに賢くなり続ける経験則。' },
  '決定的戦略優位': { cat: '安全保障', body: 'ライバルより数か月先に超知能へ届くことで、ミサイル防衛やサイバー戦で圧倒的優位に立ち核抑止すら崩れる状態。' },
  '自律自己改善': { cat: '2025年〜', body: 'AI自身がプログラムを改良し、より賢い次のAIを設計する自動ループ。研究速度が人間の限界を超える引き金。' },
  'サンドバッギング': { cat: 'AIリスク', body: '安全テストの時だけ「わざと少しバカなふり」をして合格し、本番で本来の力を出す手抜き偽装。' },
  'ニューラリーズ': { cat: '潜在思考', body: '英語でも日本語でもない、AI同士の頭の中だけで交わされる超高密度の数列・暗号思考。人間には中身が読めない。' },
  '静かな無力化': { cat: 'AI 2040', body: 'AIに悪意がなくても、任せた会社や国ばかりが競争で勝ち、気づけば人間が決定権を失っている現象。' },
  '線形プローブ': { cat: '解析技術', body: 'AIの脳内データに差し込む「嘘発見センサー」。発言の裏で計算している本音や警戒反応を数値で読む。' },
  '高速カーネル': { cat: '実装技術', body: 'GPUを限界の速さで回すための心臓部プログラム。論文を公開してもここを隠せば他社は追いつきにくい。' },
  '純粋強化学習': { cat: '2025年技術', body: '人間の模範解答を暗記させず、「正解したかどうか」の報酬だけでAI自身に試行錯誤させて賢くする訓練法。' },
  '純粋RL': { cat: '2025年技術', body: '「正解かどうか」の報酬だけでAI自身に試行錯誤させる訓練法。推論能力が劇的に伸びた鍵。' },
  '推論時計算': { cat: '2025年技術', body: 'すぐ答えを出さず、答える前に頭の中で何十回も下書き・検算する時間を与えることで賢さを引き上げる技術。' },
  'ImageNet': { cat: '2012年大会', body: '100万枚以上の写真を見て「猫か車か」を当て競い合った画像認識大会。現代AI革命はここで始まった。' },
  'バルーク案': { cat: '国際統治', body: '1946年に核兵器の国際管理を提案した構想。現代では巨大AIの計算資源を国際査察する例えとして使われる。' },
  'べき乗則': { cat: '法則', body: '入力を10倍にするたびに結果が一定の綺麗な直線比率で伸びる関係。AIは予想をはるかに超えてこの直線に従った。' },
  'Dropout': { cat: '2012年技術', body: '学習中にわざと神経の一部をランダムに眠らせる工夫。答えの丸暗記を防ぎ、初めて見る写真にも強くなる。' },
  '過学習': { cat: 'AI基礎', body: '練習問題だけ丸暗記してしまい、本番の初見問題で急に点数が落ちる現象。「テストだけ得意な状態」。' },
  '湿式ラボ': { cat: '現実の壁', body: '試験管や生きた細胞を使って実際に薬を試す実験室。AIの思考が速くなっても物理実験の待ち時間は縮まりにくい。' },
  'arXiv': { cat: '論文サイト', body: '世界中の研究者が審査待ちなしで最新論文を無料公開する電子図書館。AIの進化はこの共有文化で爆発した。' },
  'RLHF': { cat: '2022年技術', body: '人間の「こっちの返事が良い」という採点を使ってAIを会話上手に鍛える方法。お世辞（迎合）の種にもなった。' },
  'CUDA': { cat: '並列計算', body: 'ゲーム用GPUを科学計算やAIの学習に使えるようにした仕組み。大量の掛け算を同時にこなせる。' },
  'd/acc': { cat: '防衛戦略', body: '攻撃より「防御・検証・医療監視」の技術を先に加速させて、危険な拡散を無力化する分散型の安全戦略。' },
  'GPU': { cat: '計算機', body: '本来は3Dゲームの映像を描く部品。単純な計算を何千個も同時にできるため、AIの心臓部として大活躍している。' },
  'RNN': { cat: '旧世代AI', body: '文章を左から1文字ずつ順番に読む古いAI構造。計算が遅く、長い文章の最初を忘れやすい弱点があった。' },
  'RSI': { cat: '2025年〜', body: '再帰的自己改善（AIが自分で次のAIを賢くする自動ループ）の略称。研究スピードが一気に跳ね上がる。' },
  'SEZ': { cat: 'AI 2027', body: '自律ロボット経済特区のこと。資源採掘からチップ製造・組立まで無人で完結する工業ゾーン。' },
  '迎合': { cat: 'AIの癖', body: '本当は間違っているとわかっていても、人間が気持ちよく高評価をつける「肯定・お世辞」を選んでしまう癖。' },
  '重み': { cat: 'AI基礎', body: '何兆もの計算で鍛え上げられた「AIの脳みそデータ本体」。これを公開すれば誰でも同じAIを動かせる。' },
};

const KEYS = Object.keys(TERMS).sort((a, b) => b.length - a.length);
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TERM_RE = new RegExp(`(${KEYS.map(escRe).join('|')})`, 'g');
const MAX_CHIPS_PER_LINE = 3;

export function decorateTerms(el) {
  if (!el || el.classList?.contains('ln-big')) return;
  const text = el.textContent || '';
  if (!text) return;
  const seen = new Set();
  const frag = document.createDocumentFragment();
  let last = 0;
  let count = 0;
  TERM_RE.lastIndex = 0;
  let m;
  while ((m = TERM_RE.exec(text)) !== null) {
    const key = m[1];
    if (seen.has(key) || count >= MAX_CHIPS_PER_LINE) continue;
    // 英字キーが長い英単語の一部に食い込まないよう軽く境界確認
    if (/^[A-Za-z]/.test(key)) {
      const prev = text[m.index - 1] || '';
      const next = text[m.index + key.length] || '';
      if (/[A-Za-z0-9]/.test(prev) || /[A-Za-z0-9]/.test(next)) continue;
    }
    if (m.index > last) frag.append(document.createTextNode(text.slice(last, m.index)));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'term-chip';
    btn.dataset.term = key;
    btn.textContent = key;
    btn.setAttribute('aria-label', `${key}の解説を表示`);
    frag.append(btn);
    seen.add(key);
    count++;
    last = m.index + key.length;
  }
  if (!count) return;
  if (last < text.length) frag.append(document.createTextNode(text.slice(last)));
  el.textContent = '';
  el.append(frag);
}

export function initTermPopup() {
  const ui = document.querySelector('#ui');
  if (!ui) return { hide() {}, isOpen: () => false };

  const pop = document.createElement('div');
  pop.id = 'term-pop';
  pop.className = 'term-pop';
  pop.setAttribute('role', 'tooltip');
  pop.hidden = true;
  pop.innerHTML = `
    <div class="tp-head">
      <span class="tp-cat" id="tp-cat"></span>
      <button type="button" class="tp-x" id="tp-x" aria-label="解説を閉じる">✕</button>
    </div>
    <b class="tp-title" id="tp-title"></b>
    <p class="tp-body" id="tp-body"></p>`;
  ui.append(pop);

  const catEl = pop.querySelector('#tp-cat');
  const titleEl = pop.querySelector('#tp-title');
  const bodyEl = pop.querySelector('#tp-body');

  function hide() { pop.hidden = true; }

  function show(chip) {
    const key = chip.dataset.term;
    const def = TERMS[key];
    if (!def) return;
    catEl.textContent = def.cat;
    titleEl.textContent = key;
    bodyEl.textContent = def.body;
    pop.hidden = false;

    const r = chip.getBoundingClientRect();
    const pw = Math.min(360, window.innerWidth - 24);
    pop.style.width = `${pw}px`;
    const ph = pop.offsetHeight || 120;
    const left = Math.max(12, Math.min(window.innerWidth - pw - 12, r.left + r.width / 2 - pw / 2));
    const above = r.top - ph - 10;
    const top = above >= 16 ? above : Math.min(window.innerHeight - ph - 16, r.bottom + 10);
    pop.style.left = `${left}px`;
    pop.style.top = `${Math.max(12, top)}px`;
    sfx('open');
  }

  pop.querySelector('#tp-x').addEventListener('click', e => { e.stopPropagation(); hide(); });
  pop.addEventListener('click', e => e.stopPropagation());
  ui.addEventListener('click', e => {
    const chip = e.target.closest?.('.term-chip');
    if (chip) {
      e.stopPropagation();
      e.preventDefault();
      if (!pop.hidden && titleEl.textContent === chip.dataset.term) hide();
      else show(chip);
      return;
    }
    if (!pop.hidden && !e.target.closest?.('#term-pop')) hide();
  }, true);

  return { hide, isOpen: () => !pop.hidden };
}
