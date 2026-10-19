// 仮のドット絵をコードで描く。本番の絵ができたら、同じキー名の画像に差し替えればよい。
import { TILE } from './maps.js';

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  t.refresh();
}

// 毎回同じ模様になる乱数
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const rect = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

/* ---------- 床と壁 ---------- */

const FLOOR = {
  f38: { base: '#1b2334', mark: '#222c40' },
  f22: { base: '#141920', mark: '#1c2330' },
  f14: { base: '#1c2535', mark: '#232d40' },
  f9: { base: '#242e3d', mark: '#2c3749' },
  f1: { base: '#2a303b', mark: '#333a47' },
  annex: { base: '#24262b', mark: '#2e3137' },
  md: { base: '#323b49', mark: '#3a4453' },   // メリディアン：明るめの灰色のじゅうたん
  tn: { base: '#28302f', mark: '#313a39' },   // 天衡の研究棟：緑がかった灰色の床
  tnroof: { base: '#4a515d', mark: '#5f6773' }, // 天衡の屋上：薄く雪の積もったコンクリート
  ww: { base: '#26304a', mark: '#7a6a44' },    // ホワイトハウス西棟：紺のじゅうたんに金の点
  wh: { base: '#3b3c40', mark: '#46474c' },    // ハルシオンの旧本社（倉庫）：磨いたコンクリート
  whroof: { base: '#2c2d31', mark: '#3e3f44' }, // 倉庫の屋上：砂利を敷いた屋根
  bj: { base: '#3a2f27', mark: '#2e251f' },    // 天衡の北京本社：木の床
  hall: { base: '#1b1e25', mark: '#232731' },  // メリディアンの発表会場：暗いじゅうたん
  plaza: { base: '#4c4f55', mark: '#5a5d63' }, // 本社前の広場：石畳
  gv: { base: '#43262c', mark: '#5a3640' },    // ジュネーブのホテル：深い赤のじゅうたん
  lake: { base: '#3f5c3b', mark: '#4c6d46' },  // 湖畔：芝生
};

function drawFloor(ctx, style) {
  const p = FLOOR[style];
  rect(ctx, p.base, 0, 0, TILE, TILE);
  if (style === 'f22' || style === 'f9' || style === 'tn') {
    // タイル張り
    rect(ctx, p.mark, 0, 0, TILE, 1);
    rect(ctx, p.mark, 0, 0, 1, TILE);
  } else if (style === 'f1') {
    // 大理石の筋
    ctx.fillStyle = p.mark;
    for (let i = 0; i < TILE; i++) ctx.fillRect(i, Math.round(10 + Math.sin(i / 5) * 4), 1, 1);
  } else if (style === 'wh') {
    // 打ち継ぎの目地と、細いひび
    rect(ctx, p.mark, 0, 0, TILE, 1);
    const r = rng(23);
    ctx.fillStyle = p.mark;
    let x = Math.floor(r() * TILE);
    for (let y = 4; y < 20; y++) { if (r() < 0.5) x += r() < 0.5 ? -1 : 1; ctx.fillRect(x, y, 1, 1); }
  } else if (style === 'bj') {
    // 板張り
    for (let y = 7; y < TILE; y += 8) rect(ctx, p.mark, 0, y, TILE, 1);
    rect(ctx, p.mark, 11, 0, 1, 7); rect(ctx, p.mark, 25, 8, 1, 7); rect(ctx, p.mark, 6, 16, 1, 7); rect(ctx, p.mark, 19, 24, 1, 8);
  } else if (style === 'plaza') {
    // 石畳
    rect(ctx, p.mark, 0, 15, TILE, 1);
    rect(ctx, p.mark, 15, 0, 1, 15);
    rect(ctx, p.mark, 7, 16, 1, 16);
    rect(ctx, p.mark, 23, 16, 1, 16);
  } else if (style === 'lake') {
    // 芝生のまだら
    const r = rng(29);
    ctx.fillStyle = p.mark;
    for (let i = 0; i < 16; i++) ctx.fillRect(Math.floor(r() * TILE), Math.floor(r() * TILE), 1, 2);
  } else if (style === 'whroof') {
    const r = rng(17);
    ctx.fillStyle = p.mark;
    for (let i = 0; i < 22; i++) ctx.fillRect(Math.floor(r() * TILE), Math.floor(r() * TILE), 1, 1);
  } else if (style === 'tnroof') {
    // 雪のまだら
    const r = rng(11);
    ctx.fillStyle = p.mark;
    for (let i = 0; i < 9; i++) ctx.fillRect(Math.floor(r() * TILE), Math.floor(r() * TILE), 2, 2);
  } else if (style === 'annex') {
    const r = rng(7);
    ctx.fillStyle = p.mark;
    for (let i = 0; i < 14; i++) ctx.fillRect(Math.floor(r() * TILE), Math.floor(r() * TILE), 2, 1);
  } else {
    // じゅうたん
    ctx.fillStyle = p.mark;
    for (let y = 2; y < TILE; y += 8) for (let x = (y / 8) % 2 ? 6 : 2; x < TILE; x += 8) ctx.fillRect(x, y, 2, 2);
  }
}

// 壁の色は場所ごとに変える（style は壁の種類。WALLS を見よ）
function drawWall(ctx, style) {
  if (style === 'wh') {
    // 倉庫：赤れんが
    rect(ctx, '#6a3c30', 0, 0, TILE, TILE);
    ctx.fillStyle = '#4c2a22';
    for (let y = 0; y < TILE - 5; y += 6) {
      ctx.fillRect(0, y, TILE, 1);
      for (let x = (y / 6) % 2 ? 4 : 12; x < TILE; x += 16) ctx.fillRect(x, y, 1, 6);
    }
    rect(ctx, '#7c4a3c', 0, 0, TILE, 2);
    rect(ctx, '#2e1c17', 0, TILE - 5, TILE, 5);
  } else if (style === 'bj') {
    // 北京本社：薄い灰緑の化粧板
    rect(ctx, '#4f5a55', 0, 0, TILE, TILE);
    rect(ctx, '#5f6b65', 0, 0, TILE, 4);
    rect(ctx, '#434c48', 15, 4, 1, TILE - 9);
    rect(ctx, '#2c3330', 0, TILE - 5, TILE, 5);
  } else if (style === 'hall') {
    // 発表会場：黒い壁に、メリディアンの緑の線
    rect(ctx, '#14171d', 0, 0, TILE, TILE);
    rect(ctx, '#1e222b', 0, 0, TILE, 3);
    rect(ctx, '#6fdc8c', 0, TILE - 9, TILE, 1);
    rect(ctx, '#0b0d11', 0, TILE - 5, TILE, 5);
  } else if (style === 'plaza') {
    // 本社の正面：濃い青のガラスの壁
    rect(ctx, '#1d2a3e', 0, 0, TILE, TILE);
    rect(ctx, '#2b3d58', 1, 1, 14, TILE - 7);
    rect(ctx, '#2b3d58', 17, 1, 14, TILE - 7);
    rect(ctx, '#45608a', 2, 2, 3, 8);
    rect(ctx, '#141c2a', 0, TILE - 5, TILE, 5);
  } else if (style === 'gv') {
    // ホテル：クリーム色の壁紙と、木の腰板
    rect(ctx, '#cbbf9f', 0, 0, TILE, TILE);
    ctx.fillStyle = '#bfb291';
    for (let x = 3; x < TILE; x += 8) ctx.fillRect(x, 0, 1, TILE - 9);
    rect(ctx, '#5a3a28', 0, TILE - 9, TILE, 4);
    rect(ctx, '#3e281c', 0, TILE - 5, TILE, 5);
  } else if (style === 'lake') {
    // 湖畔：刈りこんだ生け垣
    rect(ctx, '#2c4a2a', 0, 0, TILE, TILE);
    const r = rng(31);
    ctx.fillStyle = '#3b6136';
    for (let i = 0; i < 26; i++) ctx.fillRect(Math.floor(r() * TILE), Math.floor(r() * (TILE - 6)), 2, 2);
    rect(ctx, '#1d331c', 0, TILE - 5, TILE, 5);
  } else if (style === 'ww') {
    // 西棟：クリーム色の壁と、木の腰板
    rect(ctx, '#b9b09a', 0, 0, TILE, TILE);
    rect(ctx, '#cfc7b1', 0, 0, TILE, 4);
    rect(ctx, '#6b4f3a', 0, TILE - 9, TILE, 4);
    rect(ctx, '#4a3628', 0, TILE - 5, TILE, 5);
  } else if (style === 'tn') {
    // 天衡：打ちっぱなしのコンクリート
    rect(ctx, '#3a3f45', 0, 0, TILE, TILE);
    rect(ctx, '#464c53', 0, 0, TILE, 4);
    rect(ctx, '#2a2e33', 0, TILE - 5, TILE, 5);
    rect(ctx, '#333840', 8, 10, 2, 2);
    rect(ctx, '#333840', 22, 18, 2, 2);
  } else if (style === 'md') {
    // メリディアン：白っぽいパネルの壁
    rect(ctx, '#4a5568', 0, 0, TILE, TILE);
    rect(ctx, '#5a6680', 0, 0, TILE, 4);
    rect(ctx, '#323b4c', 0, TILE - 5, TILE, 5);
    rect(ctx, '#6fdc8c', 0, 8, TILE, 1);
  } else if (style === 'annex') {
    rect(ctx, '#34373d', 0, 0, TILE, TILE);
    rect(ctx, '#3d4047', 0, 0, TILE, 4);
    rect(ctx, '#2a2c31', 0, TILE - 5, TILE, 5);
    rect(ctx, '#4a4038', 0, 12, TILE, 3);   // 古い配管
  } else {
    rect(ctx, '#26304a', 0, 0, TILE, TILE);
    rect(ctx, '#2f3a57', 0, 0, TILE, 4);
    rect(ctx, '#1a2133', 0, TILE - 5, TILE, 5);
  }
}

function drawWindow(ctx, seed) {
  rect(ctx, '#26304a', 0, 0, TILE, TILE);
  rect(ctx, '#0a1120', 2, 3, TILE - 4, TILE - 9);
  const r = rng(seed);
  // ビルの影と灯り
  for (let x = 2; x < TILE - 2; x += 5) {
    const h = 6 + Math.floor(r() * 12);
    rect(ctx, '#111a2d', x, TILE - 6 - h, 4, h);
    for (let y = TILE - 6 - h + 2; y < TILE - 7; y += 3) if (r() < 0.35) rect(ctx, r() < 0.7 ? '#f1a646' : '#e8e4da', x + 1 + Math.floor(r() * 2), y, 1, 1);
  }
  rect(ctx, '#1a2133', 0, TILE - 5, TILE, 5);
}

// 昼の窓：霧の残る空と、遠くのビル
function drawWindowDay(ctx, seed) {
  rect(ctx, '#26304a', 0, 0, TILE, TILE);
  rect(ctx, '#a9c4d6', 2, 3, TILE - 4, TILE - 9);
  rect(ctx, '#c6d8e3', 2, 3, TILE - 4, 6);
  const r = rng(seed);
  for (let x = 2; x < TILE - 2; x += 5) {
    const h = 6 + Math.floor(r() * 12);
    rect(ctx, '#7f98ab', x, TILE - 6 - h, 4, h);
    for (let y = TILE - 6 - h + 2; y < TILE - 7; y += 3) if (r() < 0.3) rect(ctx, '#b7cbd8', x + 1 + Math.floor(r() * 2), y, 1, 1);
  }
  rect(ctx, '#1a2133', 0, TILE - 5, TILE, 5);
}

function drawElevator(ctx) {
  rect(ctx, '#26304a', 0, 0, TILE, TILE);
  rect(ctx, '#3b4354', 3, 6, TILE - 6, TILE - 11);
  rect(ctx, '#1b2130', TILE / 2 - 1, 6, 2, TILE - 11);
  rect(ctx, '#f1a646', TILE / 2 - 2, 2, 4, 2);
  rect(ctx, '#1a2133', 0, TILE - 5, TILE, 5);
}

function drawWhiteboard(ctx, seed, wall) {
  drawWall(ctx, wall);
  rect(ctx, '#d7dce5', 2, 5, TILE - 4, TILE - 12);
  const r = rng(seed);
  const inks = ['#45b4df', '#e7796c', '#2a3550'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = inks[i % 3];
    const y = 8 + i * 4;
    const len = 6 + Math.floor(r() * 16);
    ctx.fillRect(4 + Math.floor(r() * 6), y, len, 1);
  }
}

function drawTv(ctx, wall) {
  drawWall(ctx, wall);
  rect(ctx, '#0f2a3f', 2, 5, TILE - 4, TILE - 12);
  rect(ctx, '#f1a646', 2, TILE - 11, TILE - 4, 3);
  rect(ctx, '#e7796c', 4, 7, 2, 2);
}

function drawAssistant(ctx) {
  drawWall(ctx);
  rect(ctx, '#3b4354', 10, 8, 12, 8);
  rect(ctx, '#6fdc8c', 15, 11, 2, 2);
}

/* ---------- 家具（床の上に重ねる。背景は透明） ---------- */

function drawFurniture(ctx, ch, style) {
  switch (ch) {
    case 'D':
      rect(ctx, '#25242e', 1, 8, 30, 20);
      rect(ctx, '#3a3946', 1, 6, 30, 18);
      rect(ctx, '#0d1b29', 10, 7, 12, 8);
      rect(ctx, '#45b4df', 11, 8, 10, 1);
      rect(ctx, '#2a5b72', 11, 10, 7, 1);
      break;
    case 'G':
      rect(ctx, '#2b2833', 0, 2, 32, 28);
      rect(ctx, '#3a3644', 0, 6, 32, 1);
      break;
    case 'S': {
      rect(ctx, '#10141b', 3, 2, 26, 28);
      rect(ctx, '#1c222c', 3, 2, 26, 2);
      const r = rng(ch.charCodeAt(0));
      for (let y = 6; y < 28; y += 4) {
        rect(ctx, '#232a35', 6, y, 20, 2);
        rect(ctx, r() < 0.6 ? '#45b4df' : '#6fdc8c', 22, y, 2, 1);
      }
      break;
    }
    case 'B':
      rect(ctx, '#8e96a5', 1, 10, 30, 18);
      rect(ctx, '#c7ccd6', 1, 8, 30, 14);
      rect(ctx, '#6a7385', 5, 4, 8, 8);
      rect(ctx, '#45b4df', 6, 5, 6, 2);
      rect(ctx, '#6a7385', 20, 6, 6, 6);
      break;
    case 'P':
      rect(ctx, '#6b4f3a', 11, 20, 10, 10);
      ctx.fillStyle = '#3f7a52';
      ctx.beginPath(); ctx.arc(16, 13, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4f9466';
      ctx.beginPath(); ctx.arc(13, 11, 4, 0, Math.PI * 2); ctx.fill();
      break;
    case '=':
      rect(ctx, '#2c3145', 2, 8, 28, 20);
      rect(ctx, '#39405a', 2, 6, 28, 14);
      break;
    case 'R':
      rect(ctx, '#252b38', 0, 6, 32, 24);
      rect(ctx, '#4a5368', 0, 6, 32, 3);
      break;
    case 'Y':
      // 階段（どの場所でも同じ）
      rect(ctx, '#15171b', 0, 0, 32, 32);
      for (let y = 4; y < 30; y += 5) rect(ctx, '#2a2c31', 2, y, 28, 2);
      rect(ctx, '#8c95a9', 2, 2, 28, 1);
      break;
    case '~':
      // 湖の水
      rect(ctx, '#2a4a66', 0, 0, 32, 32);
      rect(ctx, '#3a6386', 3, 8, 9, 1); rect(ctx, '#3a6386', 18, 18, 10, 1); rect(ctx, '#3a6386', 8, 26, 7, 1);
      rect(ctx, '#6f9cc0', 22, 6, 4, 1);
      break;
    case 'O':
      // 発表会場の壇
      rect(ctx, '#262a34', 0, 0, 32, 32);
      rect(ctx, '#323744', 0, 0, 32, 2);
      rect(ctx, '#1a1d24', 0, 26, 32, 6);
      rect(ctx, '#6fdc8c', 0, 26, 32, 1);
      break;
    case 'X':
      if (style === 'annex' || style === 'tn' || style === 'tnroof' || style === 'ww') {
        // 階段
        rect(ctx, '#15171b', 0, 0, 32, 32);
        for (let y = 4; y < 30; y += 5) rect(ctx, '#2a2c31', 2, y, 28, 2);
      } else {
        rect(ctx, '#1f3a52', 0, 0, 32, 32);
        rect(ctx, '#2f5677', 4, 2, 2, 28);
        rect(ctx, '#2f5677', 26, 2, 2, 28);
        rect(ctx, '#6fdc8c', 12, 1, 8, 2);
      }
      break;
    case 'T':
      rect(ctx, '#25242e', 0, 12, 32, 18);
      rect(ctx, '#3a3946', 0, 12, 32, 6);
      rect(ctx, '#0a1924', 3, 1, 26, 14);
      rect(ctx, '#45b4df', 5, 4, 14, 1);
      rect(ctx, '#45b4df', 5, 7, 20, 1);
      rect(ctx, '#45b4df', 5, 10, 9, 1);
      break;
    case 'Q':
      rect(ctx, '#6e5536', 4, 8, 24, 22);
      rect(ctx, '#8a6a44', 4, 6, 24, 18);
      rect(ctx, '#b08a5a', 14, 6, 4, 18);
      break;
    case 'C':
      rect(ctx, '#2b2f3a', 9, 6, 14, 18);
      rect(ctx, '#363b48', 9, 6, 14, 4);
      break;
    case 'K':
      // 給湯スペースとコーヒーメーカー
      rect(ctx, '#2a2f3b', 0, 8, 32, 22);
      rect(ctx, '#454c5c', 0, 8, 32, 3);
      rect(ctx, '#15181f', 8, 2, 12, 16);
      rect(ctx, '#f1a646', 10, 5, 2, 2);
      rect(ctx, '#e8e4da', 22, 12, 5, 6);
      break;
    case 'L': {
      // 本棚
      rect(ctx, '#3a2d24', 1, 1, 30, 30);
      const colors = ['#6b4f7a', '#2f5677', '#8a6a44', '#3f6b4f', '#7a3b3b', '#c9cfd8'];
      for (let shelf = 0; shelf < 3; shelf++) {
        const y = 3 + shelf * 9;
        rect(ctx, '#271e18', 2, y + 7, 28, 2);
        for (let x = 3; x < 29; x += 3) rect(ctx, colors[(x + shelf * 2) % colors.length], x, y + 1, 2, 6);
      }
      break;
    }
    case 'F':
      rect(ctx, '#c7ccd6', 9, 10, 14, 20);
      rect(ctx, '#45b4df', 10, 1, 12, 11);
      rect(ctx, '#7fd0ee', 12, 3, 3, 6);
      break;
    case 'M':
      rect(ctx, '#3b4354', 3, 8, 26, 20);
      rect(ctx, '#565f72', 3, 8, 26, 4);
      rect(ctx, '#e8e4da', 8, 4, 16, 6);
      rect(ctx, '#6fdc8c', 24, 14, 2, 2);
      break;
    case 'U':
      rect(ctx, '#3b4354', 9, 14, 14, 16);
      rect(ctx, '#2f5677', 11, 4, 2, 12);
      rect(ctx, '#7a3b3b', 15, 2, 2, 14);
      rect(ctx, '#3f6b4f', 19, 5, 2, 11);
      break;
  }
}

// 床の上の飾り（上を歩ける）
function drawDecal(ctx, ch) {
  switch (ch) {
    case 'r':
      rect(ctx, '#2d2a3d', 0, 0, 32, 32);
      rect(ctx, '#3a3550', 2, 2, 28, 28);
      rect(ctx, '#2d2a3d', 4, 4, 24, 24);
      break;
    case 'p':
      ctx.save();
      ctx.translate(16, 16); ctx.rotate(0.3);
      rect(ctx, '#d7dce5', -8, -6, 12, 9);
      ctx.rotate(-0.7);
      rect(ctx, '#c7ccd6', -2, -2, 11, 8);
      rect(ctx, '#8c95a9', 0, 1, 7, 1);
      ctx.restore();
      break;
    case 'w':
      ctx.fillStyle = 'rgba(69,180,223,0.18)';
      ctx.beginPath(); ctx.ellipse(16, 18, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(232,228,218,0.18)';
      ctx.fillRect(10, 15, 5, 1);
      break;
    case 'k':
      ctx.fillStyle = '#0b0e13';
      for (let x = 0; x < 32; x++) ctx.fillRect(x, 14 + Math.round(Math.sin(x / 4) * 2), 1, 2);
      ctx.fillStyle = '#1f3a52';
      for (let x = 0; x < 32; x++) ctx.fillRect(x, 19 + Math.round(Math.cos(x / 5) * 2), 1, 2);
      break;
  }
}

function drawMonitors(ctx, seed) {
  drawWall(ctx);
  const r = rng(seed);
  for (let i = 0; i < 2; i++) {
    const x = 2 + i * 15;
    rect(ctx, '#0b0e13', x, 5, 13, 11);
    rect(ctx, '#1d3546', x + 1, 6, 11, 9);
    // 監視カメラの映像（廊下と人影）
    rect(ctx, '#2a4a5e', x + 1, 12, 11, 3);
    if (r() < 0.6) rect(ctx, '#e8e4da', x + 4 + Math.floor(r() * 4), 9, 2, 4);
    rect(ctx, '#e7796c', x + 10, 7, 1, 1);
  }
}

function drawPoster(ctx, wall) {
  drawWall(ctx, wall);
  rect(ctx, '#e8e4da', 7, 4, 18, 18);
  rect(ctx, '#45b4df', 9, 6, 14, 8);
  rect(ctx, '#f1a646', 13, 9, 6, 3);
  rect(ctx, '#2a3550', 9, 16, 14, 1);
  rect(ctx, '#2a3550', 9, 18, 10, 1);
}

// ハルシオンのロゴ（カワセミ）
function drawLogo(ctx, wall) {
  drawWall(ctx, wall);
  ctx.fillStyle = '#45b4df';
  ctx.beginPath(); ctx.ellipse(14, 13, 8, 5, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f1a646';
  ctx.beginPath(); ctx.ellipse(13, 16, 5, 3, -0.3, 0, Math.PI * 2); ctx.fill();
  rect(ctx, '#e8e4da', 20, 9, 7, 2);   // くちばし
  rect(ctx, '#0b0e13', 17, 10, 2, 2);  // 目
}

function drawFusebox(ctx) {
  drawWall(ctx, 'annex');
  rect(ctx, '#4a4f58', 8, 3, 16, 20);
  rect(ctx, '#2a2c31', 10, 6, 12, 14);
  for (let y = 8; y < 18; y += 4) rect(ctx, '#8c95a9', 12, y, 8, 2);
  rect(ctx, '#e7796c', 21, 4, 2, 2);
}

/* ---------- 人物 ---------- */

// 16×16 の型を2倍で描く。h=髪 s=肌 e=目 t=上着 a=差し色 b=下 f=靴
const DOWN = [
  '................',
  '......hhhh......',
  '.....hhhhhh.....',
  '.....hhhhhh.....',
  '.....hssssh.....',
  '.....sesses.....',
  '.....ssssss.....',
  '......ssss......',
  '.....tttttt.....',
  '....ttaaaatt....',
  '....tttaattt....',
  '....s.tttt.s....',
  '......bbbb......',
  '......bbbb......',
  '......b..b......',
  '......f..f......',
];
const UP = [
  '................',
  '......hhhh......',
  '.....hhhhhh.....',
  '.....hhhhhh.....',
  '.....hhhhhh.....',
  '.....hhhhhh.....',
  '.....shhhhs.....',
  '......ssss......',
  '.....tttttt.....',
  '....tttttttt....',
  '....tttttttt....',
  '....s.tttt.s....',
  '......bbbb......',
  '......bbbb......',
  '......b..b......',
  '......f..f......',
];
const LEFT = [
  '................',
  '......hhhh......',
  '.....hhhhhh.....',
  '.....hhhhhh.....',
  '.....sshhhh.....',
  '....sesshhh.....',
  '.....ssshhh.....',
  '......sss.......',
  '......tttt......',
  '.....tttatt.....',
  '.....tttatt.....',
  '......stt.......',
  '......bbb.......',
  '......bbb.......',
  '......b.b.......',
  '.....ff.ff......',
];
const LEGS_FRONT_STEP = ['......bbbb......', '.....bb..bb.....', '.....b....b.....', '.....f....f.....'];
const LEGS_SIDE_STEP = ['......bbb.......', '.....bb.bb......', '.....b...b......', '....ff...ff.....'];

export const LOOKS = {
  voss: { h: '#3b2a20', s: '#e2b896', e: '#1a1410', t: '#2b3140', a: '#f1a646', b: '#1f2430', f: '#0e0f12', style: 'short' },
  okafor: { h: '#16110d', s: '#7a4a2e', e: '#120c08', t: '#dfe3ea', a: '#45b4df', b: '#2b3140', f: '#0e0f12', style: 'puff' },
  gideon: { h: '#c9a25a', s: '#e8c3a6', e: '#1a1410', t: '#5a6170', a: '#8c95a9', b: '#2e4a6b', f: '#0e0f12', style: 'short' },
  ramirez: { h: '#221a15', s: '#b07a55', e: '#120c08', t: '#1f2d4a', a: '#f1a646', b: '#1a2234', f: '#0e0f12', style: 'short' },
  noah: { h: '#8a4b2a', s: '#f0c8aa', e: '#1a1410', t: '#3f6b4f', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  res1: { h: '#2a1d14', s: '#d9a77f', e: '#1a1410', t: '#6b4f7a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  res2: { h: '#5b5b5b', s: '#e8c3a6', e: '#1a1410', t: '#7a5a3a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  guard: { h: '#3a2a1a', s: '#c58c63', e: '#1a1410', t: '#2a3a5a', a: '#dfe3ea', b: '#1a2234', f: '#0e0f12', style: 'short' },
  sysadmin: { h: '#1f1a16', s: '#d6a985', e: '#1a1410', t: '#2f4f4f', a: '#6fdc8c', b: '#2b3140', f: '#0e0f12', style: 'long' },
  lowe: { h: '#c4c0b8', s: '#e8c3a6', e: '#1a1410', t: '#1f2430', a: '#8c95a9', b: '#1f2430', f: '#0e0f12', style: 'short' },
  kane: { h: '#cdbb94', s: '#ecc9ad', e: '#1a1410', t: '#1d2840', a: '#c9cfd8', b: '#1d2840', f: '#0e0f12', style: 'long' },
  mercer: { h: '#5a3b26', s: '#d9a77f', e: '#1a1410', t: '#3b3f46', a: '#6fdc8c', b: '#2b3140', f: '#0e0f12', style: 'short' },
  mdsafety: { h: '#1b1410', s: '#b07a55', e: '#120c08', t: '#dfe3ea', a: '#6fdc8c', b: '#2b3140', f: '#0e0f12', style: 'long' },
  chen: { h: '#0f0c0a', s: '#e0b894', e: '#120c08', t: '#3a3f4a', a: '#b83a3a', b: '#2b2f38', f: '#0e0f12', style: 'short' },
  liming: { h: '#5e5e5e', s: '#d9b08a', e: '#120c08', t: '#1d2330', a: '#b83a3a', b: '#1d2330', f: '#0e0f12', style: 'short' },
  zhoulan: { h: '#0f0c0a', s: '#e6c0a0', e: '#120c08', t: '#dfe3ea', a: '#45b4df', b: '#2b3140', f: '#0e0f12', style: 'long' },
  wanghao: { h: '#14100c', s: '#d9ad85', e: '#120c08', t: '#3f6b4f', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  aide: { h: '#14100c', s: '#dcb08a', e: '#120c08', t: '#22293a', a: '#dfe3ea', b: '#22293a', f: '#0e0f12', style: 'short' },
  cnres1: { h: '#1a1410', s: '#e3bb98', e: '#120c08', t: '#5a6170', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  cnres2: { h: '#1a1410', s: '#d6a985', e: '#120c08', t: '#6b4f3a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  daughter: { h: '#16100c', s: '#ecc6a6', e: '#120c08', t: '#b23a3a', a: '#f2efe8', b: '#2b3140', f: '#0e0f12', style: 'long' },   // 陳の娘（第30章。母と同じ赤を一点）
  price: { h: '#d8d4cc', s: '#ecc9ad', e: '#1a1410', t: '#6b3a4a', a: '#dfe3ea', b: '#2b2f38', f: '#0e0f12', style: 'long' },
  cos: { h: '#6b5a48', s: '#e8c3a6', e: '#1a1410', t: '#2b3140', a: '#c9cfd8', b: '#2b3140', f: '#0e0f12', style: 'short' },
  mercado: { h: '#8a8a8a', s: '#c58c63', e: '#1a1410', t: '#2a3a2a', a: '#c9b458', b: '#2a3a2a', f: '#0e0f12', style: 'short' },
  whitfield: { h: '#6b4a2a', s: '#e8c3a6', e: '#1a1410', t: '#3a4a6b', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  analyst: { h: '#14100c', s: '#c99a74', e: '#120c08', t: '#5a6170', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },
  nkosi: { h: '#120c08', s: '#6e4228', e: '#120c08', t: '#4a5060', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'short' },
  acct: { h: '#7a4a2a', s: '#ecc9ad', e: '#1a1410', t: '#4a6b7a', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },      // ハルシオンの経理担当
  gongan: { h: '#14100c', s: '#d9ad85', e: '#120c08', t: '#3a4a3a', a: '#c9b458', b: '#2a3328', f: '#0e0f12', style: 'short' },  // 公安の担当者
  cnrep: { h: '#3a2a20', s: '#e3bb98', e: '#120c08', t: '#6b4f3a', a: '#dfe3ea', b: '#2b2f38', f: '#0e0f12', style: 'long' },    // 他社から来た研究者の代表
  lobbyist: { h: '#9a9a9a', s: '#e8c3a6', e: '#1a1410', t: '#4a3a2a', a: '#c9cfd8', b: '#2b2f38', f: '#0e0f12', style: 'short' }, // 業界団体の代表
  officer: { h: '#2a1d14', s: '#c58c63', e: '#1a1410', t: '#2a3a5a', a: '#c9b458', b: '#1a2234', f: '#0e0f12', style: 'short' },  // 国防総省の担当者
  commerce: { h: '#4a3a2a', s: '#ecc9ad', e: '#1a1410', t: '#5a4a6b', a: '#dfe3ea', b: '#2b3140', f: '#0e0f12', style: 'long' },  // 商務省の担当者
  secdef: { h: '#b8b8b8', s: '#e2b896', e: '#1a1410', t: '#232b38', a: '#c9b458', b: '#232b38', f: '#0e0f12', style: 'short' },   // 国防長官
  president: { h: '#d0ccc4', s: '#ecc9ad', e: '#1a1410', t: '#1d2433', a: '#b83a3a', b: '#1d2433', f: '#0e0f12', style: 'short' }, // 大統領
  elder: { h: '#e0e0e0', s: '#d9b08a', e: '#120c08', t: '#3a3a3a', a: '#dfe3ea', b: '#3a3a3a', f: '#0e0f12', style: 'short' },     // 引退した党の長老
  protester: { h: '#4a2a1a', s: '#c58c63', e: '#1a1410', t: '#7a3b3b', a: '#e8e4da', b: '#2b3140', f: '#0e0f12', style: 'long' }, // 抗議の人々
  diplomat: { h: '#3a2a20', s: '#e8c3a6', e: '#1a1410', t: '#2a3a4a', a: '#c9cfd8', b: '#2a3a4a', f: '#0e0f12', style: 'short' },  // 国務省の交渉官
  cndiplomat: { h: '#14100c', s: '#dcb08a', e: '#120c08', t: '#2b2f38', a: '#b83a3a', b: '#2b2f38', f: '#0e0f12', style: 'short' }, // 中国代表団の随員
};

function setAt(rows, y, x, c) {
  const r = [...rows[y]];
  if (r[x] === '.') r[x] = c;
  rows[y] = r.join('');
}
function fill(rows, y, x0, x1, c) { for (let x = x0; x <= x1; x++) setAt(rows, y, x, c); }

function styled(base, dir, style) {
  const rows = [...base];
  if (style === 'long') {
    if (dir === 'down') for (let y = 4; y <= 8; y++) { setAt(rows, y, 4, 'h'); setAt(rows, y, 11, 'h'); }
    if (dir === 'up') for (let y = 6; y <= 8; y++) { fill(rows, y, 4, 11, 'h'); }
    if (dir === 'left') for (let y = 4; y <= 8; y++) { setAt(rows, y, 11, 'h'); setAt(rows, y, 12, 'h'); }
  }
  if (style === 'puff') {
    if (dir === 'left') { fill(rows, 1, 5, 11, 'h'); fill(rows, 2, 4, 12, 'h'); fill(rows, 3, 4, 12, 'h'); setAt(rows, 4, 12, 'h'); }
    else { fill(rows, 1, 4, 11, 'h'); fill(rows, 2, 3, 12, 'h'); fill(rows, 3, 3, 12, 'h'); setAt(rows, 4, 4, 'h'); setAt(rows, 4, 11, 'h'); }
  }
  return rows;
}

function drawPerson(ctx, rows, pal, mirror) {
  ctx.save();
  if (mirror) { ctx.translate(TILE, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(16, 30, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    ctx.fillStyle = pal[c];
    ctx.fillRect(x * 2, y * 2, 2, 2);
  }));
  ctx.restore();
}

export function makeCharacter(scene, look) {
  const pal = LOOKS[look];
  const sets = {
    down: [DOWN, [...DOWN.slice(0, 12), ...LEGS_FRONT_STEP]],
    up: [UP, [...UP.slice(0, 12), ...LEGS_FRONT_STEP]],
    left: [LEFT, [...LEFT.slice(0, 12), ...LEGS_SIDE_STEP]],
  };
  for (const [dir, frames] of Object.entries(sets)) {
    frames.forEach((base, i) => {
      const rows = styled(base, dir, pal.style);
      canvasTex(scene, `${look}_${dir}_${i}`, TILE, TILE, ctx => drawPerson(ctx, rows, pal, false));
      if (dir === 'left') canvasTex(scene, `${look}_right_${i}`, TILE, TILE, ctx => drawPerson(ctx, styled(base, 'left', pal.style), pal, true));
    });
  }
}

/* ---------- まとめて作る ---------- */

// 壁の種類。'' はハルシオン本社の紺の壁
const WALLS = ['', 'annex', 'md', 'tn', 'ww', 'wh', 'bj', 'hall', 'plaza', 'gv', 'lake'];
// 床の種類から、その場所の壁の種類を引く
export const WALL_OF = { annex: 'annex', md: 'md', tn: 'tn', tnroof: 'tn', ww: 'ww', wh: 'wh', whroof: 'wh', bj: 'bj', hall: 'hall', plaza: 'plaza', gv: 'gv', lake: 'lake' };

export function makeTextures(scene) {
  for (const style of Object.keys(FLOOR)) {
    canvasTex(scene, `floor_${style}`, TILE, TILE, ctx => drawFloor(ctx, style));
    for (const ch of ['D', 'G', 'S', 'B', 'P', '=', 'R', 'X', 'T', 'Q', 'C', 'K', 'L', 'F', 'M', 'U', 'Y', 'O', '~']) {
      canvasTex(scene, `furn_${style}_${ch}`, TILE, TILE, ctx => drawFurniture(ctx, ch, style));
    }
  }
  for (const ch of ['r', 'p', 'w', 'k']) canvasTex(scene, `decal_${ch}`, TILE, TILE, ctx => drawDecal(ctx, ch));
  for (let i = 0; i < 2; i++) canvasTex(scene, `monitors_${i}`, TILE, TILE, ctx => drawMonitors(ctx, 3 + i * 29));
  canvasTex(scene, 'fusebox', TILE, TILE, drawFusebox);
  // 雨のしずくと、明かりの丸い光
  canvasTex(scene, 'raindrop', 2, 8, ctx => { rect(ctx, 'rgba(200,225,255,0.9)', 0, 0, 1, 8); rect(ctx, 'rgba(200,225,255,0.5)', 1, 2, 1, 6); });
  canvasTex(scene, 'light', 128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  // 壁と、壁に掛けるもの（ホワイトボード、テレビ、ポスター、ロゴ）は、壁の種類ごとに作る
  for (const w of WALLS) {
    const k = w ? '_' + w : '';
    canvasTex(scene, 'wall' + k, TILE, TILE, ctx => drawWall(ctx, w));
    canvasTex(scene, 'tv' + k, TILE, TILE, ctx => drawTv(ctx, w));
    canvasTex(scene, 'poster' + k, TILE, TILE, ctx => drawPoster(ctx, w));
    canvasTex(scene, 'logo' + k, TILE, TILE, ctx => drawLogo(ctx, w));
    for (let i = 0; i < 3; i++) canvasTex(scene, `board${k}_${i}`, TILE, TILE, ctx => drawWhiteboard(ctx, 5 + i * 13, w));
  }
  canvasTex(scene, 'snowflake', 2, 2, ctx => rect(ctx, 'rgba(240,245,255,0.95)', 0, 0, 2, 2));
  for (let i = 0; i < 3; i++) {
    canvasTex(scene, `window_${i}`, TILE, TILE, ctx => drawWindow(ctx, 11 + i * 17));
    canvasTex(scene, `windowday_${i}`, TILE, TILE, ctx => drawWindowDay(ctx, 11 + i * 17));
  }
  canvasTex(scene, 'elevator', TILE, TILE, drawElevator);
  canvasTex(scene, 'assistant', TILE, TILE, drawAssistant);
  canvasTex(scene, 'cam', 14, 10, ctx => {
    rect(ctx, '#1a1f29', 0, 0, 12, 10);
    rect(ctx, '#0b0e13', 10, 3, 4, 4);
    rect(ctx, '#e7796c', 2, 2, 2, 2);
  });
  for (const look of Object.keys(LOOKS)) makeCharacter(scene, look);
}
