// 一枚絵を入れる予定の場所。画像は public/art/<キー>.webp に置けば、その場面で表示される。
// 画像がまだないときは何も出さない（開発中だけ、予定地の枠と説明を出す）。
// when があるものは、その条件のときだけ使う（同じ場面に2通りの絵を用意するとき）。
// 画像を作るための指示書：docs/art-brief-ch14.md
// 絵の方向：写実寄り、夜、ナトリウム灯のオレンジとカワセミの青。人物は米国と中国の人物だけ。
// chapter がないものは第14章の絵。
export const ART = {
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
