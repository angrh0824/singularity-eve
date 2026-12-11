// 会話の履歴。上の帯の「履歴」で、その章でこれまでに出た文を読み返せる。
// 欺瞞ルートでは、ごく稀に超知能が自分の発言を履歴上だけわずかに書き換えていることがある（tampered: true）。
const MAX = 120;
let buf = [];
export function pushLine(who, text, extra = null) {
  if (!text) return;
  buf.push({ who: who || '', text: String(text), ...(extra || {}) });
  if (buf.length > MAX) buf.splice(0, buf.length - MAX);
}
export const historyLines = () => buf.slice();
export function clearHistory() { buf = []; }
