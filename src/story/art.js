// 一枚絵を入れる予定の場所。画像は public/art/<キー>.webp に置けば、その場面で表示される。
// 画像がまだないときは何も出さない（開発中だけ、予定地の枠と説明を出す）。
// when があるものは、その条件のときだけ使う（同じ場面に2通りの絵を用意するとき）。
// 画像を作るための指示書：https://claude.ai/code/artifact/2c9c3220-6ce8-4c41-ad20-84df98db667d
// 絵の方向：写実寄り、夜、ナトリウム灯のオレンジとカワセミの青。人物は米国と中国の人物だけ。
export const ART = {
  'eve-skyline': { scene: 'prologue', desc: '2027年10月、雨の夜のサンフランシスコ。高層ビルの上層階だけが明るい' },
  'leak-news': { scene: 'intro1', desc: '内部メモの流出を伝えるニュース画面と、それを見るCEOの背中' },
  'committee': { scene: 'com0', when: S => !S.f.isolated, desc: '午前2時、38階の役員会議室。長い机を10人が囲み、奥のケインの後ろでスクリーンが青く光る' },
  'committee-annex': { scene: 'com0', when: S => S.f.isolated, desc: '午前2時、旧館地下の窓のない会議室。裸電球の下、古い机を10人が囲む' },
  'vote': { scene: 'vote', desc: '午前6時。長い机の上で、何本かの手がゆっくり挙がる（顔は映さない）' },
};
