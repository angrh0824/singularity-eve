// 物語のデータとUIで共有する、時刻・セリフ・保存まわりの小さな道具

export const NIGHT0 = 21 * 60;   // 21:00
export const DEADLINE = 26 * 60; // 翌02:00 委員会の開会
export const VOTE = 30 * 60;     // 翌06:00 投票

export const fmt = m => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export const dur = m => { m = Math.max(0, m); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
// 時刻を文の中の言葉にする（25:30 → 午前1時半、16:10 → 午後4時10分）。割り込みの場面は、起きた時刻がずれることがあるので、これで書く
export const clockJ = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; return `${h < 12 ? `午前${h}` : `午後${h - 12}`}時${mm === 30 ? '半' : mm ? `${mm}分` : ''}`; };
// 月数を言葉にする（2.5 → 2か月半）
export const months = g => { const w = Math.floor(g); return ((w ? `${w}か月` : '') + (g - w >= 0.5 ? (w ? '半' : '半月') : '')) || '半月足らず'; };   // 半月より小さい差でも、文が欠けないように
// ハルシオンとメリディアンの差（gapMD、正ならハルシオンが先）を言葉にする
export const leadText = g => (g >= 0.5 ? `ハルシオンが${months(g)}先` : g <= -0.5 ? `メリディアンが${months(-g)}先` : 'ほとんど並んでいる');
export const durJ = m => { m = Math.max(0, m); const h = Math.floor(m / 60), mm = m % 60; return ((h ? h + '時間' : '') + (mm ? mm + '分' : '')) || '0分'; };

// セリフの種類。k で表示のしかたが変わる
export const N = t => ({ k: 'n', t });                 // 地の文
export const T = (s, t, emo) => (emo ? { k: 's', s, t, emo } : { k: 's', s, t }); // 人物のセリフ（任意で感情表情 emo: 'tense' | 'shock' | 'resolve'）
export const AI = (t, voice) => (voice ? { k: 'ai', t, voice } : { k: 'ai', t });               // ヴェスパー／玄鳥
export const GLITCH = (t, raw, voice) => ({ k: 'ai', t, glitch: true, ...(raw ? { raw } : {}), ...(voice ? { voice } : {}) }); // ニューラリーズ／侵食グリッチ演出つきAIセリフ
export const M = (s, t) => ({ k: 'm', s, t });         // スマートフォンのメッセージ
export const NEWS = (t, sub) => ({ k: 'news', t, sub });
export const FLASH = (t, sub) => ({ k: 'news', t, sub, breaking: true }); // 緊急速報テロップ演出つきニュース
export const BIG = t => ({ k: 'big', t });
export const SYS = t => ({ k: 'sys', t });             // 操作の案内
export const TIP = (id, t) => ({ k: 'sys', t, once: id });   // 一度見たら、次からは出さない操作の案内
export const NOTE = t => ({ k: 'note', t });           // 分かったこと・選べるようになったこと。会話の窓は使わず、右上に小さく出す
export const ERA = (d, t) => ({ k: 'era', d, t });     // プロローグの年表
export const TH = t => ({ k: 'th', t });               // 主人公の心の声（声には出さない）
export const SHOT = art => ({ k: 'shot', art });       // シネマ場面のカメラカット切替（動画・背景を途中切替）
export const BEAT = (cut, opts = {}) => ({ k: 'beat', cut, ...opts }); // 無言の情景・環境音シネマカット（地の文ゼロ・映像と環境音と日時テロップのみ）
export const FX = (line, opts) => ({ ...line, ...opts }); // セリフ行へ効果音(sfx)・環境音(amb)・カメラ(cam)等を添付
export const CAM = (line, cam) => ({ ...line, cam }); // 3D監督カメラの対象を個別指定
// 安全性チームの責任者のせりふ。オカフォーが離脱した道ではノアが話す
export const LT = (S, t) => (S.okaforGone ? T('ノア', t.replace(/レオ/g, 'レオさん').replace(/私/g, '僕')) : T('オカフォー', t));

// 見つけた分岐と設定は、その人のブラウザにだけ保存する（なくても遊べる）
const KEY = 'singularity-eve.chronicle-2012.v5';
export const store = (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
})();
export const found = new Set(Array.isArray(store.found) ? store.found : []);
export function save() {
  try { store.found = [...found]; localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
}

export const QS = new URLSearchParams(location.search);
