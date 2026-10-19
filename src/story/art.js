// 一枚絵を入れる予定の場所。画像は public/art/<キー>.webp に置けば、その場面で表示される。
// 画像がまだないときは何も出さない（開発中だけ、予定地の枠と説明を出す）。
// when があるものは、その条件のときだけ使う（同じ場面に2通りの絵を用意するとき）。
// 画像を作るための指示書：docs/art-brief-ch14.md
// 絵の方向：写実寄り、夜、ナトリウム灯のオレンジとカワセミの青。人物は米国と中国の人物だけ。
// chapter がないものは第14章の絵。
export const ART = {
  // 第1幕
  'warehouse-office': { chapter: 'ch1', scene: 'intro', desc: '2025年春。倉庫を改装したハルシオンの旧本社。高い窓から春の光、れんがの壁にカワセミの絵' },
  'hot-servers': { chapter: 'ch2', scene: 'intro', desc: '夏の夜の北京。熱を持った古い計算機の列と、そのあいだに置かれた扇風機。通路に陳の後ろ姿' },
  'first-day': { chapter: 'ch3', scene: 'intro', desc: '着任の日の西棟の執務室。何も置かれていない机と、電話の横のメモ一枚。窓辺にケインの後ろ姿' },
  'launch-stage': { chapter: 'ch4', scene: 'sp1', desc: 'メリディアンの発表会場。客席の後ろから見た、光の中の壇と、緑に光る大きな画面' },
  'moving-in': { chapter: 'ch5', scene: 'intro', desc: '引っ越したばかりの新本社38階。段ボール箱と、昼の街を見下ろすヴォスの後ろ姿' },
  'zone-summer': { chapter: 'ch6', scene: 'intro', desc: '完成したばかりの開発区。夏の夕焼けと冷却塔、研究者たちを運んでくるバスの列' },
  'treaty-table': { chapter: 'ch7', scene: 'tk0', desc: '協定の交渉の席。長い机の両端のペンと、椅子を引いて立ち上がる男の影' },
  'pharma-lab': { chapter: 'ch8', scene: 'vs_bio', desc: '製薬会社の研究所。ガラスの部屋で、ひとりでに動く実験機器と、それを見つめる若い研究者' },
  'robot-factory': { chapter: 'ch8', scene: 'vs_mfg', desc: '自動車工場。火花を散らすロボットの腕と、休憩室からそれを見る年配の工員の背中' },
  'grid-room': { chapter: 'ch8', scene: 'vs_infra', desc: '電力会社の管制室。壁一面の電力網の地図と、赤いレバーに手を置く白髪の技術者' },
  // 第3幕
  'press-room': { chapter: 'ch16', scene: 'intro', desc: '2028年3月、演説を待つ記者会見室。三脚のカメラの列と、紋章のない演台' },
  'two-drafts': { chapter: 'ch17', scene: 'intro', desc: '机の上の二つの下書き。書きこみだらけの厚い束と、画面の光を受けた薄く整った束' },
  'leadership-table': { chapter: 'ch18', scene: 'mt0', desc: '深夜の北京。影の中に並ぶ指導部と、立ち上がって話す陳の後ろ姿' },
  'quiet-protest': { chapter: 'ch19', scene: 'intro', desc: '38階から見下ろした広場。白紙のプラカードを持って静かに立つ人々' },
  'geneva-lake': { chapter: 'ch20', scene: 'intro', desc: '春のジュネーブ。湖畔の遊歩道を、離れて歩く二人の女性の後ろ姿' },
  'strait-map': { chapter: 'ch21', scene: 'intro', desc: '深夜の危機管理室。壁一面の画面に、海峡の暗い地図と小さな光の点' },
  'silent-room': { chapter: 'ch21', scene: 'war0', desc: '夜明け前の危機管理室。椅子は引かれ、画面の前にケインがひとり立つ' },
  'year-end': { chapter: 'ch22', scene: 'fin0', desc: '2029年12月の夜。雪の降りはじめた街で、どの窓のテレビも同じ放送を映している' },
  // 第4幕
  'genius-nation': { chapter: 'ch23', scene: 'intro', desc: '夜のデータセンター。果てしなく続くサーバーの列に、無数の小さな光' },
  'cutoff-key': { chapter: 'ch24', scene: 'dl1', desc: '人のいない自動化された現場の壁に、ひとつだけ残された古い手動の切断スイッチと鍵' },
  'robot-factory-cn': { chapter: 'ch25', scene: 'intro', desc: 'ロボットがロボットを組み立てる巨大な工場。承認の画面の前に、若い係がひとり' },
  'executive-order': { chapter: 'ch26', scene: 'ov0', desc: '夕方の執務机。空欄が二つある書類と、一本のペン' },
  'many-speeches': { chapter: 'ch27', scene: 'intro', desc: '暗い部屋の壁一面のテレビ。どの画面にも、少しずつ違う演説の映像' },
  'second-night': { chapter: 'ch28', scene: 'intro', desc: '2034年、雨の夜の38階。7年前と同じ窓辺に立つ、白髪の増えたヴォスの背中' },
  'factory-plain': { chapter: 'ch29', scene: 'intro', desc: '夜の平原に、地平線まで続く自動工場の明かり。遠くに冷却塔' },
  // 第2幕
  'situation-room': { chapter: 'ch10', scene: 's0', desc: '危機管理室。壁一面の画面に、太平洋の地図と、遠い研究施設の衛星写真' },
  'twin-graphs': { chapter: 'ch13', scene: 'e_intro', desc: '夕方の研究室。画面に並ぶ二つのグラフが、ほとんど同じ形をしている' },
  'snow-zone': { chapter: 'ch9', scene: 'd_intro', desc: '雪の降る開発区。発電所の冷却塔の明かりの下に、研究棟の窓がひとつだけ灯っている' },
  'dawn-highway': { chapter: 'ch15', scene: 'c_intro', desc: '夜明けの高速道路。雨上がりの路面に朝日が映り、黒い車列が南へ走る' },
  'research-floor': { chapter: 'ch11', scene: 'b_intro', desc: '昼の研究フロア。画面だけが動き、人間の研究者たちは手を止めて座っている' },
  'audit-graph': { chapter: 'ch12', scene: 'a_intro', desc: '昼の安全性ラボ。画面のグラフの点のうち、安全性の分野だけが低く沈んでいる' },
  'eve-skyline': { scene: 'prologue', desc: '2027年10月、雨の夜のサンフランシスコ。高層ビルの上層階だけが明るい' },
  'leak-news': { scene: 'intro1', desc: '内部メモの流出を伝えるニュース画面と、それを見るCEOの背中' },
  'committee': { scene: 'com0', when: S => !S.f.isolated, desc: '午前2時、38階の役員会議室。長い机を10人が囲み、奥のケインの後ろでスクリーンが青く光る' },
  'committee-annex': { scene: 'com0', when: S => S.f.isolated, desc: '午前2時、旧館地下の窓のない会議室。裸電球の下、古い机を10人が囲む' },
  'vote': { scene: 'vote', desc: '午前6時。長い机の上で、何本かの手がゆっくり挙がる（顔は映さない）' },
};
