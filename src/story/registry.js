// いま遊んでいる章。物語・マップ・画面がここから章の設定を引く。
// どこからも読み込まれる小さな入れ物なので、ほかのファイルを読み込まない。
let current = null;
export const chapter = () => current;
export const setChapter = ch => { current = ch; };
