// SNS（X）拡散用の映画ポスター風リザルトカード生成＆シェア機能。
// 第14章「監督委員会の夜」および第32章「世界の結末」で、1200x630 PNGカードをCanvasで自動合成し、
// ワンタップ保存・X投稿・ネタバレ伏せ切替を提供する。
import { sfx } from '../audio/sound.js';
import { resolveArtKey } from './card.js';

const GAME_URL = 'https://angrh0824.github.io/singularity-eve/';
const HASHTAGS = '#SINGULARITY_EVE #AGIピル';

// プレイヤーの選択から「AGIピル診断（二つ名＋3軸スコア）」を算出する
function diagnose(data) {
  let accel = 50;   // 0=慎重 / 100=加速
  let delegate = 50; // 0=人間統制 / 100=AI委任
  let bond = 50;     // 0=監視・警戒 / 100=対話・信頼

  if (data.kind === 'ch9') {
    const S = data.S || {};
    const v = S.ch9Verdict || 'comp';
    accel = v === 'freeze' ? 24 : v === 'race' ? 86 : 54;
    delegate = v === 'freeze' ? 22 : v === 'race' ? 82 : 52;
    bond = Math.max(10, Math.min(95, 55 - (S.aware || 0) * 14 + (S.okafor || 0) * 8));
  } else {
    const c = data.carry || {};
    const w = data.world || {};
    const d = c.deleg || {};
    const delegSum = (d.bio || 1) + (d.mfg || 1) + (d.infra || 1);
    delegate = Math.max(8, Math.min(96, Math.round((delegSum / 9) * 100)));
    accel = (c.closedScore || 0) * 14 + (c.openScore || 0) * 10 + 18;
    accel = Math.max(10, Math.min(96, accel));
    if (w.id === 'strait') accel = 94;
    if (w.id === 'stop') accel = 12;
    bond = Math.max(12, Math.min(96, 40 + (c.okafor || 0) * 10 + (c.chen || 0) * 10 + (c.bridge || 0) * 6));
  }

  let archetype = '境界に立つ観測者';
  let quote = '2012年の地下室から、あなたは自分の歴史を書き上げた。';
  if (data.kind === 'ch9') {
    const v = data.S?.ch9Verdict || 'comp';
    archetype = v === 'freeze' ? '深夜にブレーキを引いた監査官' : v === 'race' ? '止まれなかった加速主義者' : '薄氷の妥協を選んだ現実主義者';
    quote = v === 'freeze' ? '競争に負ける恐怖より、確かめない恐怖を選んだ。' : v === 'race' ? '止まれば抜かれる。その確信が、夜明けを早めた。' : '止めもせず、解き放ちもせず、監視つきの朝を迎えた。';
  } else {
    const wid = data.world?.id || '';
    if (wid === 'stars') { archetype = '★ TRUE END：星々への扉を開いた者'; quote = '全16件の痕跡を繋ぎ、人類と超知能の夜明けに辿り着いた。'; }
    else if (wid === 'prometheus') { archetype = 'プロメテウスの火を飼い馴らした者'; quote = '分散免疫網（d/acc）で独占と野火の両方を越えた。'; }
    else if (wid === 'babel') { archetype = '野良AIの氾濫を招いた者'; quote = '止め手なき拡散が「技術の思春期」を呼び込んだ。'; }
    else if (wid === 'islands') { archetype = '回線を切って列島を守った者'; quote = '不便だが確かな銅線の内側で、人間の声を取り戻した。'; }
    else if (wid === 'meridian') { archetype = '安全税に敗れた慎重派'; quote = '減速の隙に40GWの競合が80億人の注意を奪い切った。'; }
    else if (wid === 'tianheng') { archetype = '不死の秩序を見届けた者'; quote = '貧困は消えたが、反乱の可能性も数学的に消滅した。'; }
    else if (wid === 'exit_bio') { archetype = '自律特区の扉を見送った者'; quote = '人間の手を離れたSEZと探査機が、静かに星へ旅立った。'; }
    else if (wid === 'replace') { archetype = '静かな無力化の目撃者'; quote = '悪意なき市場淘汰の末、人間は引退した株主になった。'; }
    else if (wid === 'thinice') { archetype = '薄氷のロープを繋いだ査察官'; quote = '信頼なき世界で、衛星監視と制限チップだけが命綱だった。'; }
    else if (wid === 'compressed') { archetype = '科学の世紀を縮めた先駆者'; quote = '100年の医療を10年に縮めつつ、意味のパッチワークを守った。'; }
    else if (wid === 'handover') { archetype = '人間の運転席を守り抜いた者'; quote = '21世紀のバルーク案で、自分で選ぶ権利を手放さなかった。'; }
    else if (wid === 'iron_curtain') { archetype = '鉄の帳の設計者'; quote = '市民の熱狂を封印したまま、地下壕の均衡を作った。'; }
    else if (wid === 'stop') { archetype = '世界ごと電源を落とした番人'; quote = '大封印と10²⁵上限で時計を止め、人間の時間を取り戻した。'; }
    else if (wid === 'strait') { archetype = '18分の閃光を止められなかった者'; quote = '決定的戦略優位の恐怖が、対話の余白を追い越した。'; }
    else if (wid === 'golden') { archetype = '黄金の揺りかごの住人'; quote = '痛みなき穏やかな隠居を、誠実な知能へ託した。'; }
    else if (wid === 'ceo') { archetype = '玉座を築いた創業者'; quote = '地下室の夢が、ただ一社の青い塔へ姿を変えた。'; }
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
    const img = await loadImg(`./art/${resolveArtKey(data.art)}.webp`);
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
  ctx.fillText(`SINGULARITY EVE   //   2012 — ${yearLabel}`, 58, 72);

  // 右上バッジ
  const badgeText = data.kind === 'ch16'
    ? `WORLD ENDING  ${data.nWorld || 1} / 16`
    : 'CHAPTER 09  //  午前二時の審判';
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
  ctx.fillText(data.kind === 'ch16' ? `到達した世界線（${yearLabel}年）` : '2027年・午前六時の評決', 58, 134);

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
    if (data.kind === 'ch16') {
      const truthPart = spoiler.checked
        ? 'AIの本心は…プレイして確かめてほしい。'
        : (data.truth === 'deceptive' ? 'ヴェスパーは仮面の裏で欺いていた。' : 'ヴェスパーは最後まで誠実だった。');
      return `『SINGULARITY EVE』2012→${data.year}年\n世界の結末「${data.title}」に到達（${data.nWorld || 1}/16）\n診断：『${diag.archetype}』\n${truthPart}\n\n${HASHTAGS}\n${GAME_URL}`;
    }
    return `『SINGULARITY EVE』第9章「午前二時の審判」\n評決：「${data.title}」\n診断：『${diag.archetype}』\n2012年の2枚のGPUから始まった物語。あなたなら止める？止めない？\n\n${HASHTAGS}\n${GAME_URL}`;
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
    a.download = `singularity-eve-${data.kind === 'ch16' ? (data.world?.id || 'ending') : 'ch9'}.png`;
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
