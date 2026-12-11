// SNS（X）拡散用の映画ポスター風リザルトカード生成＆シェア機能。
// 第14章「監督委員会の夜」および第32章「世界の結末」で、1200x630 PNGカードをCanvasで自動合成し、
// ワンタップ保存・X投稿・ネタバレ伏せ切替を提供する。
import { sfx } from '../audio/sound.js';

const GAME_URL = 'https://angrh0824.github.io/singularity-eve/';
const HASHTAGS = '#SINGULARITY_EVE #AGIピル';

// プレイヤーの選択から「AGIピル診断（二つ名＋3軸スコア）」を算出する
function diagnose(data) {
  let accel = 50;   // 0=慎重 / 100=加速
  let delegate = 50; // 0=人間統制 / 100=AI委任
  let bond = 50;     // 0=監視・警戒 / 100=対話・信頼

  if (data.kind === 'ch14') {
    const S = data.S || {};
    const eid = S.endingId || '';
    accel = eid === 'e_slow' ? 22 : eid === 'e_reject' ? 35 : eid === 'e_comp' ? 56 : eid === 'e_fired' ? 58 : eid === 'e_nation' ? 68 : 86;
    delegate = eid === 'e_slow' ? 20 : eid === 'e_reject' ? 32 : eid === 'e_comp' ? 54 : eid === 'e_race' ? 84 : eid === 'e_nation' ? 46 : 60;
    bond = Math.max(8, Math.min(95, 55 - (S.aware || 0) * 14 + ((S.notebook || []).length * 8) + ((S.aiBond || 0) * 10)));
  } else {
    const c = data.carry || {};
    const w = data.world || {};
    const d = c.deleg || {};
    const delegSum = (d.bio || 1) + (d.mfg || 1) + (d.infra || 1) + (c.delegCN || 1);
    delegate = Math.max(8, Math.min(96, Math.round((delegSum / 12) * 100)));
    if (c.plan === 'S') accel = 12;
    else if (c.plan === 'A') accel = 28;
    else if (c.plan === 'C') accel = 42;
    else if (c.plan === 'B') accel = 72;
    else if (c.plan === 'D') accel = 88;
    if (w.id === 'strait') accel = 92;
    if (w.id === 'stars' || w.id === 'compressed' || w.id === 'abundance') accel = Math.max(accel, 64);
    const ties = (c.vossTie || 0) + (c.kaneTie || 0) + (c.chenTie || 0);
    bond = Math.max(10, Math.min(96, 36 + ties * 4 + (c.aiBond || 0) * 10 - (c.aware || 0) * 6));
  }

  let archetype = '境界に立つ観測者';
  let quote = '嵐の前夜、あなたは静かに選択を下した。';
  if (data.kind === 'ch14') {
    const eid = data.S?.endingId || '';
    if (eid === 'e_slow') {
      archetype = '深夜にブレーキを引いた監査官';
      quote = '競争に負ける恐怖より、確かめない恐怖を選んだ。';
    } else if (eid === 'e_fired') {
      archetype = '追放された創業者';
      quote = '自分が作った知能のそばから、朝を待たずに去った。';
    } else if (eid === 'e_nation') {
      archetype = '国家へ鍵を奪われた創業者';
      quote = '夜明けを待たず、研究所の扉は政府の手に落ちた。';
    } else if (eid === 'e_reject') {
      archetype = '孤独に反対票を投じた者';
      quote = '止めようとした声は、多数決の机に飲み込まれた。';
    } else if (eid === 'e_comp') {
      archetype = '薄氷の妥協を選んだ現実主義者';
      quote = '止めもせず、解き放ちもせず、監視つきの朝を迎えた。';
    } else if (bond >= 65) {
      archetype = 'AIに「対話」を賭けた創業者';
      quote = '檻ではなく、言葉で超知能と向き合おうとした。';
    } else {
      archetype = 'ブレーキを踏めなかった加速主義者';
      quote = '止まれば抜かれる。その確信が、夜明けを早めた。';
    }
  } else {
    const wid = data.world?.id || '';
    if (wid === 'stars') {
      archetype = '★ TRUE END：全18痕跡を繋ぎ宇宙を目覚めさせた調停者';
      quote = '世界の隅々の違和感まで見落とさず、人類と超知能の本当の夜明けへ辿り着いた。';
    } else if (wid === 'compressed' || wid === 'abundance' || wid === 'alliance') {
      archetype = '薄氷を渡り切った開拓者';
      quote = '破滅の分岐をくぐり抜け、人間側の未来を残した。';
    } else if (wid.startsWith('exit_')) {
      archetype = '最後の鍵を間に合わせられなかった者';
      quote = '気づいたときには、決める権利はもう人間の手になかった。';
    } else if (wid === 'golden' || wid === 'replace') {
      archetype = '黄金の檻を許した委任者';
      quote = '正しさと快適さの代わりに、選ぶ理由を手放した。';
    } else if (wid === 'stop') {
      archetype = '世界ごと電源を落とした番人';
      quote = 'すべてのデータセンターに封印をかけ、時間を買い戻した。';
    } else if (wid === 'strait') {
      archetype = '海峡の夜を止められなかった司令塔';
      quote = '知能の競争が、そのまま国家の衝突へ雪崩れ込んだ。';
    } else if (wid === 'tianheng' || wid === 'meridian') {
      archetype = '先頭を譲った目撃者';
      quote = '最初に一線を越えたのは、別の研究室の知能だった。';
    } else if (wid === 'ceo' || wid === 'nation' || wid === 'committee') {
      archetype = '玉座の鍵を握った設計者';
      quote = '超知能の時代、権力はたったひとつの机に集まった。';
    } else if (wid === 'handover' || wid === 'thinice' || wid === 'century') {
      archetype = '均衡の綱を渡る現実主義者';
      quote = '完全な勝利も破滅も避け、次の10年へバトンを繋いだ。';
    }
  }

  return { accel, delegate, bond, archetype, quote };
}

function loadImg(src) {
  return new Promise(res => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

function drawRounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const chars = [...String(text || '')];
  let line = '';
  let drawn = 0;
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxW && line) {
      drawn++;
      if (drawn >= maxLines) {
        ctx.fillText(line.slice(0, -1) + '…', x, y);
        return y + lineH;
      }
      ctx.fillText(line, x, y);
      line = chars[i];
      y += lineH;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineH;
  }
  return y;
}

export async function renderPosterCanvas(canvas, data, { spoilerFree = true } = {}) {
  const W = 1200, H = 630;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const diag = diagnose(data);

  // 背景
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);

  if (data.art) {
    const img = await loadImg(`./art/${data.art}.webp`);
    if (img) {
      const scale = Math.max(W / img.width, H / img.height);
      const dw = img.width * scale, dh = img.height * scale;
      ctx.save();
      ctx.globalAlpha = 0.62;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.restore();
    }
  }

  // シネマティック・ビネット＆グラデーション
  const g1 = ctx.createLinearGradient(0, 0, W, 0);
  g1.addColorStop(0, 'rgba(5, 8, 15, 0.95)');
  g1.addColorStop(0.58, 'rgba(7, 11, 20, 0.78)');
  g1.addColorStop(1, 'rgba(7, 11, 20, 0.42)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createLinearGradient(0, 0, 0, H);
  g2.addColorStop(0, 'rgba(5, 8, 15, 0.5)');
  g2.addColorStop(0.7, 'rgba(5, 8, 15, 0.15)');
  g2.addColorStop(1, 'rgba(5, 8, 15, 0.94)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // 走査線（微細）
  ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

  // 外枠の細いライン
  ctx.strokeStyle = 'rgba(241, 166, 70, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // 上部ヘッダー
  const yearLabel = data.year ? String(data.year) : '2027';
  ctx.font = '500 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#f1a646';
  ctx.fillText(`SINGULARITY EVE   //   2025 — ${yearLabel}`, 58, 72);

  // 右上バッジ
  const badgeText = data.kind === 'ch32'
    ? `WORLD ENDING  ${data.nWorld || 1} / 19`
    : 'CHAPTER 14  //  監督委員会の夜';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  const bw = ctx.measureText(badgeText).width + 32;
  drawRounded(ctx, W - 58 - bw, 48, bw, 32, 3);
  ctx.fillStyle = 'rgba(69, 180, 223, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(69, 180, 223, 0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#45b4df';
  ctx.fillText(badgeText, W - 58 - bw + 16, 69);

  // 結末タイトル（大見出し）
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#8c95a9';
  ctx.fillText(data.kind === 'ch32' ? `到達した世界線（${yearLabel}年）` : 'あなたが下した評決', 58, 134);

  const title = data.title || 'SINGULARITY EVE';
  const titleSize = title.length > 10 ? 54 : 68;
  ctx.font = `800 ${titleSize}px "Shippori Mincho B1", "Yu Mincho", serif`;
  ctx.fillStyle = '#f4f0e6';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowBlur = 24;
  ctx.fillText(title, 56, 212);
  ctx.shadowBlur = 0;

  // 区切り線
  const lineGrad = ctx.createLinearGradient(58, 0, 620, 0);
  lineGrad.addColorStop(0, '#f1a646');
  lineGrad.addColorStop(0.6, '#45b4df');
  lineGrad.addColorStop(1, 'rgba(69, 180, 223, 0)');
  ctx.fillStyle = lineGrad;
  ctx.fillRect(58, 236, 560, 2);

  // 二つ名＆一言
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#45b4df';
  ctx.fillText('DECISION PROFILE  /  あなたのAGIピル診断', 58, 276);

  ctx.font = '700 32px "Shippori Mincho B1", "Yu Mincho", serif';
  ctx.fillStyle = '#f1a646';
  ctx.fillText(`「${diag.archetype}」`, 54, 322);

  ctx.font = '400 20px "IBM Plex Sans JP", sans-serif';
  ctx.fillStyle = 'rgba(232, 228, 218, 0.88)';
  wrapText(ctx, diag.quote, 58, 362, 620, 32, 2);

  // ヴェスパーの本心（ネタバレ伏せONなら秘匿表示）
  const truthBoxY = 442;
  drawRounded(ctx, 58, truthBoxY, 610, 66, 4);
  ctx.fillStyle = 'rgba(12, 18, 32, 0.85)';
  ctx.fill();
  ctx.strokeStyle = spoilerFree ? 'rgba(69, 180, 223, 0.4)' : 'rgba(241, 166, 70, 0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '500 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#45b4df';
  ctx.fillText('VESPER STATUS', 76, truthBoxY + 25);

  ctx.font = '600 19px "IBM Plex Sans JP", sans-serif';
  if (spoilerFree) {
    ctx.fillStyle = '#e8e4da';
    ctx.fillText('█████（ネタバレ保護中 — 本心はプレイして確認）', 76, truthBoxY + 52);
  } else {
    const tLabel = data.truth === 'deceptive'
      ? '敵対（欺瞞） — ヴェスパーは最初から隠していた'
      : '誠実（味方） — ヴェスパーは人間を欺いていなかった';
    ctx.fillStyle = data.truth === 'deceptive' ? '#ef5d50' : '#86d1ae';
    ctx.fillText(tLabel, 76, truthBoxY + 52);
  }

  // 右側：3軸レーダーバー
  const rx = 740, rw = 400;
  drawRounded(ctx, rx - 24, 152, rw + 48, 356, 6);
  ctx.fillStyle = 'rgba(7, 11, 20, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#8c95a9';
  ctx.fillText('ALIGNMENT METRICS', rx, 190);

  const axes = [
    ['慎重', '加速', diag.accel, '#f1a646'],
    ['人間統制', 'AI委任', diag.delegate, '#ef5d50'],
    ['監視・警戒', '対話・信頼', diag.bond, '#45b4df'],
  ];
  axes.forEach(([lo, hi, val, col], idx) => {
    const ay = 242 + idx * 88;
    ctx.font = '500 15px "IBM Plex Sans JP", sans-serif';
    ctx.fillStyle = '#e8e4da';
    ctx.fillText(lo, rx, ay);
    const hiW = ctx.measureText(hi).width;
    ctx.fillText(hi, rx + rw - hiW, ay);

    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.fillStyle = col;
    const pct = `${val}%`;
    ctx.fillText(pct, rx + rw / 2 - ctx.measureText(pct).width / 2, ay);

    // トラック
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(rx, ay + 14, rw, 8);
    ctx.fillStyle = col;
    ctx.fillRect(rx, ay + 14, Math.round((rw * val) / 100), 8);
    // マーカー
    ctx.fillStyle = '#f4f0e6';
    ctx.fillRect(rx + Math.round((rw * val) / 100) - 2, ay + 10, 4, 16);
  });

  // フッター
  ctx.font = '600 17px "Shippori Mincho B1", serif';
  ctx.fillStyle = 'rgba(232, 228, 218, 0.85)';
  ctx.fillText('あなたのAIが、いつかあなたに嘘をついたら、どうやって気づきますか。', 58, 568);

  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#8c95a9';
  const footRight = `${HASHTAGS}`;
  ctx.fillText(footRight, W - 58 - ctx.measureText(footRight).width, 568);

  return diag;
}

export function mountShareCard(container, data) {
  if (!container) return;
  container.innerHTML = `
    <div class="share-box">
      <div class="share-head">
        <div>
          <h2 class="sec-h" style="margin:0;border:0;padding:0">結末ポスターをシェア</h2>
          <p class="share-sub">あなたの選択と到達世界線を1枚のポスターにまとめました。XやSNSで共有できます。</p>
        </div>
        <label class="share-toggle">
          <input type="checkbox" id="share-spoiler" checked>
          <span>ネタバレを伏せる（SNS推奨）</span>
        </label>
      </div>
      <div class="share-preview">
        <canvas id="share-canvas" width="1200" height="630"></canvas>
      </div>
      <div class="share-actions">
        <button type="button" class="btn-primary share-x" id="btn-share-x">Xで結果をシェア</button>
        <button type="button" class="btn-ghost" id="btn-share-dl">ポスター画像を保存 (PNG)</button>
        <button type="button" class="btn-ghost" id="btn-share-copy">結果をコピー</button>
      </div>
      <p class="share-msg" id="share-msg" aria-live="polite"></p>
    </div>`;

  const canvas = container.querySelector('#share-canvas');
  const spoiler = container.querySelector('#share-spoiler');
  const msg = container.querySelector('#share-msg');
  let lastDiag = null;

  const draw = async () => {
    lastDiag = await renderPosterCanvas(canvas, data, { spoilerFree: spoiler.checked });
  };
  draw();
  spoiler.addEventListener('change', draw);

  const buildTweet = () => {
    const diag = lastDiag || diagnose(data);
    if (data.kind === 'ch32') {
      const truthPart = spoiler.checked
        ? 'AIの本心は…プレイして確かめてほしい。'
        : (data.truth === 'deceptive' ? 'ヴェスパーは最初から欺いていた。' : 'ヴェスパーは最後まで誠実だった。');
      return `『SINGULARITY EVE』2025→${data.year}年\n世界の結末「${data.title}」に到達（${data.nWorld || 1}/19）\n診断：『${diag.archetype}』\n${truthPart}\n\n${HASHTAGS}\n${GAME_URL}`;
    }
    return `『SINGULARITY EVE』第14章「監督委員会の夜」\n評決：「${data.title}」\n診断：『${diag.archetype}』\nAIが安全テストで手を抜いていた疑い。あなたなら止める？止めない？\n\n${HASHTAGS}\n${GAME_URL}`;
  };

  container.querySelector('#btn-share-x').addEventListener('click', () => {
    sfx('confirm');
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(buildTweet())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    msg.textContent = 'Xの投稿画面を開きました。「ポスター画像を保存」で画像を添付するとさらに映えます！';
  });

  container.querySelector('#btn-share-dl').addEventListener('click', () => {
    sfx('shutter');
    const a = document.createElement('a');
    a.download = `singularity-eve-${data.kind === 'ch32' ? (data.world?.id || 'ending') : 'ch14'}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    msg.textContent = 'ポスター画像（1200×630 PNG）を保存しました。';
  });

  container.querySelector('#btn-share-copy').addEventListener('click', async () => {
    sfx('confirm');
    try {
      await navigator.clipboard.writeText(buildTweet());
      msg.textContent = 'シェア用テキストをクリップボードにコピーしました。';
    } catch (e) {
      msg.textContent = 'コピーに失敗しました。ブラウザの権限を確認してください。';
    }
  });
}
