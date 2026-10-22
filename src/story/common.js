// 物語のデータとUIで共有する、時刻・セリフ・保存まわりの小さな道具

export const NIGHT0 = 21 * 60;   // 21:00
export const DEADLINE = 26 * 60; // 翌02:00 委員会の開会
export const VOTE = 30 * 60;     // 翌06:00 投票

export const fmt = m => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export const dur = m => { m = Math.max(0, m); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
// 月数を言葉にする（2.5 → 2か月半）
export const months = g => { const w = Math.floor(g); return ((w ? `${w}か月` : '') + (g - w >= 0.5 ? (w ? '半' : '半月') : '')) || '半月足らず'; };   // 半月より小さい差でも、文が欠けないように
// ハルシオンとメリディアンの差（gapMD、正ならハルシオンが先）を言葉にする
export const leadText = g => (g >= 0.5 ? `ハルシオンが${months(g)}先` : g <= -0.5 ? `メリディアンが${months(-g)}先` : 'ほとんど並んでいる');
export const durJ = m => { m = Math.max(0, m); const h = Math.floor(m / 60), mm = m % 60; return ((h ? h + '時間' : '') + (mm ? mm + '分' : '')) || '0分'; };

// セリフの種類。k で表示のしかたが変わる
export const N = t => ({ k: 'n', t });                 // 地の文
export const T = (s, t) => ({ k: 's', s, t });         // 人物のセリフ
export const AI = t => ({ k: 'ai', t });               // ヴェスパー
export const M = (s, t) => ({ k: 'm', s, t });         // スマートフォンのメッセージ
export const NEWS = (t, sub) => ({ k: 'news', t, sub });
export const BIG = t => ({ k: 'big', t });
export const SYS = t => ({ k: 'sys', t });             // 操作の案内
export const TIP = (id, t) => ({ k: 'sys', t, once: id });   // 一度見たら、次からは出さない操作の案内
export const NOTE = t => ({ k: 'note', t });           // 分かったこと・選べるようになったこと。会話の窓は使わず、右上に小さく出す
export const ERA = (d, t) => ({ k: 'era', d, t });     // プロローグの年表
export const TH = t => ({ k: 'th', t });               // 主人公の心の声（声には出さない）
// 安全性チームの責任者のせりふ。オカフォーが去った道ではノアが話すので、ノアの話し方（僕、ヴォスさん）に直す
export const LT = (S, t) => (S.okaforGone ? T('ノア', t.replace(/ダニエル/g, 'ヴォスさん').replace(/私/g, '僕')) : T('オカフォー', t));

// 見つけた分岐と設定は、その人のブラウザにだけ保存する（なくても遊べる）
const KEY = 'singularity-eve.ch14-2d.v1';
export const store = (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
})();
export const found = new Set(Array.isArray(store.found) ? store.found : []);
export function save() {
  try { store.found = [...found]; localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
}

export const QS = new URLSearchParams(location.search);
