import Phaser from 'phaser';
import { TILE, COLS, ROWS, SOLID, DECALS } from './maps.js';
import { makeTextures, WALL_OF, floorTex, wallTopTex, wallFrontTex, sideMountTex, furnTex, decalTex, shadeTex } from './textures.js';
import { sfx } from '../audio/sound.js';

const HARD_FLOORS = new Set(['f22', 'f9', 'f1', 'annex', 'tn', 'tnroof', 'wh', 'whroof', 'bj', 'plaza']);   // 足音が硬く響く床

// 夜の暗さ。階ごとの基本の暗さに、夜が更けるほど少しずつ足していく
const DARKNESS = { f38: 0.22, f22: 0.3, f14: 0.22, f9: 0.18, f1: 0.26, annex: 0.42, tn: 0.26, tnroof: 0.36, bj: 0.24, hall: 0.4, wh: 0.24, whroof: 0.34, ww: 0.24, md: 0.24, plaza: 0.26, gv: 0.24, lake: 0.28 };
// 昼の章でも窓のない場所（旧館の地下、発表会場）は、夜と同じ明かりで描く
const INDOOR = new Set(['annex', 'hall']);
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
// 昼（第12章）は暗くするかわりに、部屋全体を少し明るく持ち上げる。端末室だけは昼でも薄暗い
const DAY_LIFT = { f22: 0.03 };
const DAY_GLOW = 0.35;   // 昼は家具の明かりを弱める

// 明かりを置く家具と、その色・大きさ・明るさ
const LIGHTS = {
  D: { color: 0x45b4df, scale: 0.5, alpha: 0.22, dy: -6 },
  T: { color: 0x45b4df, scale: 1.2, alpha: 0.45, dy: -8 },
  B: { color: 0xdfe8ff, scale: 0.6, alpha: 0.16, dy: 0 },
  R: { color: 0xf1a646, scale: 0.9, alpha: 0.22, dy: 0 },
  K: { color: 0xf1c27a, scale: 0.55, alpha: 0.26, dy: -4 },
  V: { color: 0x7fb2d9, scale: 0.9, alpha: 0.3, dy: 10 },
  E: { color: 0xf1a646, scale: 0.45, alpha: 0.3, dy: 8 },
  M: { color: 0x6fdc8c, scale: 0.3, alpha: 0.25, dy: 0 },
  I: { color: 0x45b4df, scale: 0.65, alpha: 0.32, dy: 10 },
  F: { color: 0x7fd0ee, scale: 0.35, alpha: 0.22, dy: -4 },
  N: { color: 0x45b4df, scale: 0.5, alpha: 0.2, dy: 10 },
};
// 天井の明かり。旧館の地下は裸電球で、ときどきちらつく
const CEILING = {
  f1: { color: 0xf1d3a0, scale: 1.5, alpha: 0.13, at: [{ x: 6, y: 5 }, { x: 23, y: 5 }, { x: 6, y: 11 }, { x: 23, y: 11 }, { x: 14, y: 13 }] },
  annex: { color: 0xffd59a, scale: 1.7, alpha: 0.32, flicker: true, at: [{ x: 12, y: 7 }, { x: 5, y: 3 }, { x: 22, y: 11 }, { x: 6, y: 13 }] },
  tn: { color: 0xdfe8f0, scale: 1.3, alpha: 0.1, at: [{ x: 5, y: 8 }, { x: 14, y: 8 }, { x: 24, y: 8 }] },
  tnroof: { color: 0xf1c27a, scale: 1.6, alpha: 0.22, at: [{ x: 2, y: 2 }, { x: 27, y: 2 }, { x: 2, y: 14 }, { x: 27, y: 14 }, { x: 14, y: 8 }] },
  // 危機管理室など、西棟の夜：机の上の明かり
  ww: { color: 0xf1d3a0, scale: 1.4, alpha: 0.14, at: [{ x: 9, y: 3 }, { x: 20, y: 3 }, { x: 4, y: 9 }, { x: 14, y: 10 }, { x: 25, y: 9 }] },
  bj: { color: 0xf1e2c0, scale: 1.3, alpha: 0.11, at: [{ x: 5, y: 8 }, { x: 14, y: 8 }, { x: 24, y: 8 }, { x: 14, y: 4 }] },
  // 発表会場：壇の上のスポットライトと、客席の薄い明かり
  hall: { color: 0xf3ecd8, scale: 2.2, alpha: 0.3, at: [{ x: 10, y: 3 }, { x: 15, y: 3 }, { x: 20, y: 3 }, { x: 6, y: 13 }, { x: 23, y: 13 }] },
};

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const PERP = { up: ['left', 'right'], down: ['left', 'right'], left: ['up', 'down'], right: ['up', 'down'] };
const NEI = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const STEP_MS = 150;
// キーは、あとから押したほうを優先する。2つの向きを押していれば、斜めに歩く
const KEYDIR = [['LEFT', 'left'], ['A', 'left'], ['RIGHT', 'right'], ['D', 'right'], ['UP', 'up'], ['W', 'up'], ['DOWN', 'down'], ['S', 'down']];
// 画面をなぞって歩く：指をこれだけ動かしたら、その場にスティックが出る（画面のpx）
const DRAG_START = 12;
const STICK_R = 44;     // スティックのつまみが動ける半径
const STICK_DEAD = 10;  // これより小さい動きは、止まっているとみなす
const DIAG = 0.42;      // なぞった向きの、横と縦の比がこれ以上なら、2つの向きを交互に歩いて斜めに進む
// 監視カメラの視界：長さ5マス、左右に約18度ずつ開く。章が「見られずに動く」を使うとき（章の設定の watch）、この中に入ると見られる
const CONE_LEN = 160;
const CONE_HALF = 0.32;
const FOOT = 3;   // 人物の絵は1マス半の高さ。絵の下端をマスの下端より少し下に置いて、足元をマスの下端に合わせる
// 人物は、手前（下）にいる人ほど前に描く（頭が上のマスにのぞくので、前後の重なりを正しくする）
const personDepth = y => 5 + y / 100;
const DIR_ANGLE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const PATROL_MS = 520;   // 見回りの人が1マス歩く時間（あなたより少し遅い）
// 壁と、壁に掛かる物（窓、エレベーター、ホワイトボード、テレビ、監視モニター、ポスター、配電盤、音声アシスタント）
const WALLISH = new Set(['#', 'W', 'E', 'H', 'V', 'A', 'I', 'N', 'J']);
// 床の模様の描き方（4通り）を、場所で選ぶ
const varAt = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 4;

// 見下ろし型のマップ。歩く・向く・話しかけるだけを受け持ち、
// 何が起きるか（会話、時間、移動）は controller に任せる。
export class MapScene extends Phaser.Scene {
  constructor() {
    super('Map');
  }

  create() {
    makeTextures(this);
    this.ctrl = this.game.registry.get('controller');
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,ENTER,Z');
    this.world = this.add.container(0, 0);
    this.fx = [];   // 暗さ・明かり・雨など、階を移るときに消すもの
    this.player = this.add.image(0, 0, 'voss_down_0').setOrigin(0.5, 1).setDepth(personDepth(0));
    this.stepN = 0;
    this.player.setVisible(false);
    this.dir = 'down';
    this.cell = { x: 0, y: 0 };
    this.from = { x: 0, y: 0 };
    this.moving = false;
    this.walking = false;   // 続けて歩いているあいだ（止まったときだけ、立ち姿と案内を出し直す）
    this.stepT = 0;         // いまの一歩の進み具合（0〜1）
    this.paused = true;
    this.resumeAt = 0;
    this.npcs = [];
    this.cams = [];
    this.route = null;      // タップした場所までの道のり
    this.press = null;      // 画面に触れている指（マウス）
    this.stick = null;      // なぞって歩くときの、指の向き
    this.diagAcc = 0;       // 斜めに歩くとき、横の一歩と縦の一歩をまぜる割合
    this.armed = null;      // そばまで来て、もう一度タップすれば話しかける相手
    this.marker = this.add.graphics().setDepth(9.6).setVisible(false);    // 行き先の印
    this.hoverBox = this.add.graphics().setDepth(9.6).setVisible(false);  // マウスを乗せた相手の枠
    this.scanGfx = this.add.graphics().setDepth(9.45).setVisible(false);  // コナー式・視覚スキャンオーバーレイ
    this.scanOn = false;
    this.scanTags = [];
    this.setupPointer();
    this.setupView();
    // 画面のふちを少し暗く（WebGL で描けるときだけ）
    if (this.cameras.main.postFX) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.92, 0.28);
    let rz = null;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => this.setupView(), 150); });
    // 上の帯の高さが変わったら（目的の行が出たときなど）、地図の大きさを合わせ直す。会話でカメラが寄っているあいだは待つ
    let hz = null;
    const refit = () => { clearTimeout(hz); hz = setTimeout(() => { if (this.focused) refit(); else this.setupView(); }, 150); };
    window.addEventListener('hud-resize', refit);
    this.ctrl.attachMap(this);
  }

  // 縦長の画面（スマホを縦に持ったとき）は、階の一部を大きく映して、カメラが主人公を左右に追う。
  // 1マスが指で押しやすい大きさ（画面で34pxほど）になるよう、横に映すマスの数を決める。上は帯のぶん、下は会話の窓のぶん、あける。
  // 背の低い横長の画面（スマホを横に持ったとき）は、地図を帯の下だけに映して（#game を帯の下から始める）、カメラが上下に追う
  setupView() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const hudVar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hud-h'));
    const portrait = vh > vw * 1.1;
    const short = !portrait && vh < 560;
    document.documentElement.classList.toggle('map-short', short);
    let w = COLS * TILE, h = ROWS * TILE;
    if (portrait) {
      const hudH = Math.max(110, hudVar || 126);
      const s = Math.min(vw / (10.5 * TILE), (vh - 2 * hudH) / (ROWS * TILE));
      w = Math.round(Phaser.Math.Clamp(vw / Math.max(s, 0.1), 9 * TILE, COLS * TILE));
    } else if (short) {
      const avail = vh - (hudVar || 100);
      h = Math.round(Phaser.Math.Clamp(avail * (w / vw), 8 * TILE, ROWS * TILE));
    }
    const follow = portrait || h < ROWS * TILE;
    if (this.scale.gameSize.width !== w || this.scale.gameSize.height !== h) this.scale.setGameSize(w, h);
    const cam = this.cameras.main;
    cam.setSize(w, h);
    cam.setBounds(0, 0, COLS * TILE, ROWS * TILE);
    this.portraitView = follow;   // カメラが主人公を追う見せ方（話しかけたときの寄り方も変わる）
    this.focused = false;
    cam.zoomEffect.reset(); cam.panEffect.reset();
    cam.setZoom(1);
    cam.setFollowOffset(0, 0);
    if (follow) cam.startFollow(this.player, true, 0.25, 0.25);
    else { cam.stopFollow(); cam.setScroll(0, 0); }
  }

  // 話しかけたとき、カメラを自分と相手のあいだへ少し寄せる。会話の窓に隠れないよう、二人を画面の少し上に映す
  focus(cx, cy) {
    if (REDUCE || this.focused) return;
    const cam = this.cameras.main;
    const Z = this.portraitView ? 1.2 : 1.32;
    const lift = cam.height * 0.13 / Z;
    this.focused = true;
    if (this.portraitView) cam.setFollowOffset(0, -lift);
    else {
      const mx = (this.player.x + cx * TILE + TILE / 2) / 2;
      const my = (this.player.y - TILE * 0.75 + cy * TILE + TILE / 2) / 2;
      cam.pan(mx, my + lift, 460, 'Sine.easeInOut', true);
    }
    cam.zoomTo(Z, 460, 'Sine.easeInOut', true);
  }

  unfocus(instant) {
    if (!this.focused) return;
    if (instant) { this.setupView(); return; }
    this.focused = false;
    const cam = this.cameras.main;
    cam.zoomTo(1, 380, 'Sine.easeInOut', true);
    if (this.portraitView) cam.setFollowOffset(0, 0);
    else cam.pan(cam.width / 2, cam.height / 2, 380, 'Sine.easeInOut', true);
  }

  /* ---------- 階の読み込み ---------- */

  loadFloor(id, arriveKey) {
    this.unfocus(true);
    this.world.removeAll(true);
    this.tweens.killAll();
    for (const o of this.fx) o.destroy();
    this.fx = [];
    this.moving = false;
    this.walking = false;
    this.armed = null;
    this.cancelRoute();
    this.clearHover();
    this.clearScanTags();
    if (this.scanGfx) this.scanGfx.clear().setVisible(false);
    // 人物は背景とは別に置いているので、階を移るときは自分で消す
    for (const n of this.npcs) { this.tweens.killTweensOf(n.img); n.img.destroy(); if (n.cone) n.cone.destroy(); }
    this.npcs = [];
    this.cams = [];
    const f = this.ctrl.floors()[id];
    this.floor = f;
    this.day = this.ctrl.light() === 'day' && !INDOOR.has(f.style);   // 旧館の地下は、昼でも裸電球の明かり
    this.floorId = id;
    this.look = this.ctrl.playerLook();   // 章の主人公（ヴォス、ケインなど）
    const S = this.ctrl.state();
    const ws = WALL_OF[f.style] || '';
    const rows = f.rows;
    const at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '#' : rows[y][x]);
    const isWall = (x, y) => WALLISH.has(at(x, y));
    const logo = f.style === 'f1' || f.style === 'wh';
    const rugish = (x, y) => at(x, y) === 'r';

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = at(x, y);
        const put = key => this.world.add(this.add.image(x * TILE + TILE / 2, y * TILE + TILE / 2, key));
        // 壁：下に床があれば手前の面、なければ上面
        if (WALLISH.has(ch)) {
          if (!isWall(x, y + 1)) {
            const same = dx => at(x + dx, y) === ch && !isWall(x + dx, y + 1);
            put(wallFrontTex(this, ws, ch, x, same(-1), same(1), this.day, logo));
          } else {
            const bits = (isWall(x, y - 1) ? 0 : 1) | (isWall(x + 1, y) ? 0 : 2) | (isWall(x, y + 1) ? 0 : 4) | (isWall(x - 1, y) ? 0 : 8);
            put(ch === '#' ? wallTopTex(this, ws, bits) : sideMountTex(this, ws, bits, ch));
          }
          continue;
        }
        // 床
        put(floorTex(this, f.style, varAt(x, y)));
        // じゅうたん（椅子の下にも敷く）
        if (ch === 'r' || (ch === 'C' && (rugish(x - 1, y) || rugish(x + 1, y) || rugish(x, y + 1) || rugish(x, y - 1)))) {
          // じゅうたんの続き：じゅうたんか、じゅうたんの上の椅子
          const cr = (dx, dy) => rugish(x + dx, y + dy) || (at(x + dx, y + dy) === 'C' && [[-1, 0], [1, 0], [0, 1], [0, -1]].some(([a, b]) => rugish(x + dx + a, y + dy + b)));
          put(decalTex(this, 'r', { l: cr(-1, 0), r: cr(1, 0), u: cr(0, -1), d: cr(0, 1) }, varAt(x, y)));
        } else if (DECALS.has(ch)) put(decalTex(this, ch, { l: false, r: false, u: false, d: false }, varAt(x, y)));
        // 壁の影
        if (isWall(x, y - 1)) put(shadeTex(this, 'n'));
        if (isWall(x - 1, y)) put(shadeTex(this, 'w'));
        // 家具：となりに同じ家具があるかで、端の描き方を変える
        if (ch !== '.' && !DECALS.has(ch)) {
          const nb = { l: at(x - 1, y) === ch, r: at(x + 1, y) === ch, u: at(x, y - 1) === ch, d: at(x, y + 1) === ch };
          put(furnTex(this, f.style, ch, nb, varAt(x, y), x));
        }
      }
    }

    // 端末の画面がゆっくり明滅する
    for (const o of f.objects) {
      if (o.id !== 'terminal') continue;
      const glow = this.add.rectangle((o.x + (o.w || 1) / 2) * TILE, o.y * TILE + 8, (o.w || 1) * TILE - 6, 14, 0x45b4df, 0.18);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      this.world.add(glow);
      this.tweens.add({ targets: glow, alpha: { from: 0.05, to: 0.3 }, duration: 1400, yoyo: true, repeat: -1 });
    }

    this.refreshNpcs();

    this.buildNight(f);

    // 監視カメラと、その視界。ヴェスパーが警戒するほど視界が赤く濃くなる
    for (const c of S.f.noCams ? [] : f.cams) {   // 社内の監視をAIに任せていなければ、カメラはない
      const x = c.x * TILE + TILE / 2;
      const y = c.y * TILE + 4;
      const cone = this.makeCone(CONE_LEN, CONE_HALF, 0xe7796c);
      cone.setPosition(x, y);
      const cam = this.add.image(x, y, 'cam').setOrigin(0.15, 0.5);
      const led = this.add.rectangle(x - 1, y - 2, 3, 3, 0xe7796c).setDepth(9);
      this.tweens.add({ targets: led, alpha: { from: 1, to: 0.15 }, duration: 700, yoyo: true, repeat: -1, delay: (c.x * 97) % 700 });
      cam.rotation = cone.rotation = Math.PI / 2;
      this.world.add(cam);
      this.fx.push(cone, led);
      this.cams.push({ cam, cone, seeing: false });
    }

    const a = f.arrive[arriveKey] || f.arrive.elevator || Object.values(f.arrive)[0];
    this.cell = { x: a.x, y: a.y };
    this.dir = a.dir;
    this.player.setVisible(true);
    this.placePlayer();
    this.setPlayerFrame(0);
    this.cameras.main.fadeIn(280, 12, 18, 32);
    this.refreshPrompt();
  }

  /* ---------- 夜の明かり ---------- */

  buildNight(f) {
    const W = COLS * TILE;
    const H = ROWS * TILE;
    const add = o => { this.fx.push(o); return o; };

    // 全体を少し暗くして、その上に明かりを重ねる（昼は逆に、白っぽい光を薄く重ねる）
    this.dark = add(this.add.rectangle(W / 2, H / 2, W, H, this.day ? 0xb8cadb : 0x03060d).setDepth(8));
    if (this.day) this.dark.setBlendMode(Phaser.BlendModes.ADD);
    this.updateNight();

    const glow = this.day ? DAY_GLOW : 1;
    const light = (x, y, l) => add(this.add.image(x, y, 'light').setBlendMode(Phaser.BlendModes.ADD).setTint(l.color).setAlpha(l.alpha * glow).setScale(l.scale).setDepth(9));
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = f.rows[y][x];
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        const l = LIGHTS[ch];
        // 横に続く家具は、1つおきに明かりを置く
        if (l && !((ch === 'V' || ch === 'I' || ch === 'E' || ch === 'K') && x % 2)) light(px, py + l.dy, l);
        // 窓の明かり。夜は街の灯り、昼は差しこむ日の光
        if (ch === 'W' && y + 1 < ROWS && f.rows[y + 1][x] !== '#' && f.rows[y + 1][x] !== 'W') {
          if (this.day) { if (x % 3 === 0) add(this.add.image(px, py + 30, 'light').setBlendMode(Phaser.BlendModes.ADD).setTint(0xdcecf7).setAlpha(0.2).setScale(1.1, 0.8).setDepth(9)); }
          else add(this.add.image(px, py + TILE / 2 + 32, 'winglow').setBlendMode(Phaser.BlendModes.ADD).setTint(0x3a6a96).setAlpha(0.14).setDepth(9));
        }
        // サーバーの小さなランプ
        if (ch === 'S') {
          for (let i = 0; i < 2; i++) {
            const led = add(this.add.rectangle(px - 6 + i * 9, py - 8 + ((x * 7 + i * 5) % 14), 2, 2, (x + i) % 3 ? 0x45b4df : 0x6fdc8c).setDepth(9));
            this.tweens.add({ targets: led, alpha: { from: 1, to: 0.1 }, duration: 300 + ((x * 131 + y * 71 + i * 53) % 900), yoyo: true, repeat: -1, delay: (x * 37 + i * 211) % 800 });
          }
        }
      }
    }
    const ceil = this.day ? null : CEILING[f.style];
    for (const b of ceil ? ceil.at : []) {
      const bulb = light(b.x * TILE + TILE / 2, b.y * TILE + TILE / 2, ceil);
      if (ceil.flicker) this.tweens.add({ targets: bulb, alpha: { from: ceil.alpha, to: ceil.alpha * 0.75 }, duration: 90, yoyo: true, repeat: -1, repeatDelay: 2500 + b.x * 211 });
    }

    // 窓に雨が流れる（夜だけ。9月の昼は晴れている）。雪の章では、窓の外を雪が舞う
    if (this.day || this.ctrl.weather() === 'clear') return;
    const snow = this.ctrl.weather() === 'snow';
    // 屋上では、雪がマップ全体に降る
    if (snow && f.style === 'tnroof') {
      add(this.add.particles(0, 0, 'snowflake', {
        x: { min: 0, max: W }, y: { min: -10, max: H },
        speedY: { min: 14, max: 32 }, speedX: { min: -10, max: 10 },
        lifespan: { min: 1800, max: 3600 }, alpha: { start: 0.85, end: 0 },
        frequency: 22,
      }).setDepth(9));
    }
    let start = -1;
    const rows = f.rows[1];
    for (let x = 0; x <= COLS; x++) {
      const isWin = x < COLS && rows[x] === 'W';
      if (isWin && start < 0) start = x;
      if (!isWin && start >= 0) {
        const rain = this.add.particles(0, 0, snow ? 'snowflake' : 'raindrop', snow ? {
          x: { min: start * TILE + 3, max: x * TILE - 3 },
          y: { min: TILE - 10, max: TILE + 4 },
          speedY: { min: 8, max: 18 }, speedX: { min: -5, max: 5 },
          lifespan: { min: 600, max: 1100 },
          alpha: { start: 0.8, end: 0 },
          frequency: Math.max(30, 240 / (x - start)),
        } : {
          x: { min: start * TILE + 3, max: x * TILE - 3 },
          y: { min: TILE + 3, max: TILE + 12 },
          speedY: { min: 40, max: 75 },
          lifespan: { min: 180, max: 380 },
          alpha: { start: 0.5, end: 0 },
          frequency: Math.max(18, 160 / (x - start)),
          blendMode: 'ADD',
        }).setDepth(9);
        add(rain);
        start = -1;
      }
    }
  }

  // 夜が更けるほど暗くなる（21:00 から 02:00 にかけて）
  updateNight() {
    const S = this.ctrl.state();
    if (!this.dark || !S || !this.floor) return;
    if (this.day) { this.dark.setAlpha(DAY_LIFT[this.floor.style] ?? 0.12); return; }
    const t = Phaser.Math.Clamp((S.clock - 21 * 60) / (5 * 60), 0, 1);
    this.dark.setAlpha(DARKNESS[this.floor.style] + 0.14 * t);
  }

  // 会話の結果で人が移動することがあるので（例：オカフォーが旧館へ）、いる人を置き直す
  refreshNpcs() {
    const S = this.ctrl.state();
    for (const n of this.npcs) { this.tweens.killTweensOf(n.img); n.img.destroy(); if (n.cone) n.cone.destroy(); }
    this.npcs = [];
    for (const n of this.floor.npcs) {
      if (n.when && !n.when(S)) continue;
      const img = this.add.image(n.x * TILE + TILE / 2, n.y * TILE + TILE + FOOT, `${n.look}_${n.dir}_0`).setOrigin(0.5, 1).setDepth(personDepth(n.y));
      const npc = { ...n, img };
      // 見回る人（patrol：行き来する2点）は歩き、立っている人は、ほんの少しだけ呼吸するように動く
      if (n.patrol) Object.assign(npc, { pi: 1, wait: 0, moving: false, step: 0 });
      else this.tweens.add({ targets: img, y: img.y - 1, duration: 900 + (n.x * 53) % 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      // 人の目（eyes）：向いている方へ黄色い視界。見られずに動く章で、カメラと同じように数える
      if (n.eyes) npc.cone = this.makeCone(n.eyes.len, n.eyes.half, 0xf1c46a);
      this.npcs.push(npc);
    }
  }

  /* ---------- 一時停止（会話中はマップを止める） ---------- */

  pause() {
    this.paused = true;
    this.releasePress();
    this.clearHover();
    this.ctrl.prompt(null);
    this.ctrl.mapActive(false);
    if (this.scanOn) this.setScan(false, true);
  }

  // コナー式・視覚スキャンモード（部屋の中の痕跡・重要人物・監視死角を光学解析表示する）
  setScan(on, silent = false) {
    const next = !!on && !this.paused && !!this.floor;
    if (this.scanOn === next && !next) return false;
    this.scanOn = next;
    document.body.classList.toggle('is-scanning', next);
    if (!next) {
      this.clearScanTags();
      if (this.scanGfx) this.scanGfx.clear().setVisible(false);
      return false;
    }
    if (!silent) sfx('scan');
    if (this.scanGfx) this.scanGfx.setVisible(true);
    this.rebuildScanTags();
    return true;
  }

  clearScanTags() {
    if (!this.scanTags) return;
    for (const t of this.scanTags) t.destroy();
    this.scanTags = [];
  }

  rebuildScanTags() {
    this.clearScanTags();
    if (!this.scanOn || !this.floor) return;
    const makeTag = (cx, cy, label, color, bg) => {
      const t = this.add.text(cx, cy, label, {
        fontFamily: '"IBM Plex Mono", "M PLUS 1 Code", monospace',
        fontSize: '10px',
        color,
        backgroundColor: bg,
        padding: { x: 4, y: 2 },
      }).setOrigin(0.5, 1).setDepth(9.55);
      this.scanTags.push(t);
    };
    const S = this.ctrl.state();
    for (const o of (this.floor.objects || [])) {
      if (o.when && !o.when(S)) continue;
      if (!this.ctrl.interactive({ kind: 'object', id: o.id, obj: o })) continue;
      const tr = this.ctrl.traceTag ? this.ctrl.traceTag(o.id) : null;
      const cost = this.ctrl.cost({ kind: 'object', id: o.id, obj: o });
      const cx = (o.x + (o.w || 1) / 2) * TILE;
      const cy = o.y * TILE - 2;
      if (tr === 'trace') makeTag(cx, cy, '◈ 痕跡反応', '#7be3ff', 'rgba(6,22,38,0.88)');
      else if (tr === 'ready') makeTag(cx, cy, '★ 照合反応', '#ffd37a', 'rgba(38,24,6,0.92)');
      else if (cost) makeTag(cx, cy, `● 重要 ${cost}分`, '#f1a646', 'rgba(20,16,8,0.85)');
    }
    for (const n of this.npcs) {
      if (!this.ctrl.interactive({ kind: 'npc', id: n.id, npc: n })) continue;
      const tr = this.ctrl.traceTag ? this.ctrl.traceTag(n.id) : null;
      const cost = this.ctrl.cost({ kind: 'npc', id: n.id, npc: n });
      const cx = n.img.x;
      const cy = n.img.y - TILE * 1.45;
      if (tr === 'trace') makeTag(cx, cy, '◈ 痕跡反応', '#7be3ff', 'rgba(6,22,38,0.88)');
      else if (tr === 'ready') makeTag(cx, cy, '★ 照合反応', '#ffd37a', 'rgba(38,24,6,0.92)');
      else if (cost) makeTag(cx, cy, `● 重要 ${cost}分`, '#f1a646', 'rgba(20,16,8,0.85)');
    }
  }

  updateScan(time) {
    if (!this.scanOn || !this.scanGfx || !this.floor) return;
    const g = this.scanGfx;
    g.clear();
    const w = COLS * TILE, h = ROWS * TILE;
    const pulse = 0.55 + 0.45 * Math.sin(time / 280);
    // うっすら青い光学グリッド＋上から下へ流れるスキャンライン
    g.fillStyle(0x0b2c44, 0.14);
    g.fillRect(0, 0, w, h);
    if (!REDUCE) {
      const sy = ((time * 0.16) % (h + 60)) - 30;
      g.fillStyle(0x45b4df, 0.22);
      g.fillRect(0, sy, w, 3);
      g.fillStyle(0x45b4df, 0.06);
      g.fillRect(0, sy - 24, w, 24);
    }
    const drawCornerBox = (x, y, bw, bh, col, a) => {
      const s = Math.min(8, bw / 3, bh / 3);
      g.lineStyle(2, col, a);
      g.beginPath();
      g.moveTo(x, y + s); g.lineTo(x, y); g.lineTo(x + s, y);
      g.moveTo(x + bw - s, y); g.lineTo(x + bw, y); g.lineTo(x + bw, y + s);
      g.moveTo(x + bw, y + bh - s); g.lineTo(x + bw, y + bh); g.lineTo(x + bw - s, y + bh);
      g.moveTo(x + s, y + bh); g.lineTo(x, y + bh); g.lineTo(x, y + bh - s);
      g.strokePath();
    };
    const S = this.ctrl.state();
    for (const o of (this.floor.objects || [])) {
      if (o.when && !o.when(S)) continue;
      if (!this.ctrl.interactive({ kind: 'object', id: o.id, obj: o })) continue;
      const tr = this.ctrl.traceTag ? this.ctrl.traceTag(o.id) : null;
      const cost = this.ctrl.cost({ kind: 'object', id: o.id, obj: o });
      const bx = o.x * TILE, by = o.y * TILE, bw = (o.w || 1) * TILE, bh = (o.h || 1) * TILE;
      if (tr === 'ready') drawCornerBox(bx - 2, by - 2, bw + 4, bh + 4, 0xf1a646, 0.65 + 0.35 * pulse);
      else if (tr === 'trace') drawCornerBox(bx - 2, by - 2, bw + 4, bh + 4, 0x45b4df, 0.65 + 0.35 * pulse);
      else if (cost) drawCornerBox(bx - 1, by - 1, bw + 2, bh + 2, 0xf1a646, 0.55);
      else drawCornerBox(bx, by, bw, bh, 0x7bc2dd, 0.25);
    }
    for (const n of this.npcs) {
      if (!this.ctrl.interactive({ kind: 'npc', id: n.id, npc: n })) continue;
      const tr = this.ctrl.traceTag ? this.ctrl.traceTag(n.id) : null;
      const cost = this.ctrl.cost({ kind: 'npc', id: n.id, npc: n });
      const bx = n.img.x - TILE / 2, by = n.img.y - TILE * 1.4, bw = TILE, bh = TILE * 1.4;
      if (tr === 'ready') drawCornerBox(bx - 2, by - 2, bw + 4, bh + 4, 0xf1a646, 0.65 + 0.35 * pulse);
      else if (tr === 'trace') drawCornerBox(bx - 2, by - 2, bw + 4, bh + 4, 0x45b4df, 0.65 + 0.35 * pulse);
      else if (cost) drawCornerBox(bx - 1, by - 1, bw + 2, bh + 2, 0xf1a646, 0.55);
      else drawCornerBox(bx, by, bw, bh, 0x7bc2dd, 0.25);
    }
  }

  resume() {
    this.paused = false;
    this.resumeAt = performance.now();
    this.input.keyboard.resetKeys();
    this.ctrl.touch.action = false;
    this.ctrl.mapActive(true);
    this.refreshPrompt();
  }

  /* ---------- 位置と向き ---------- */

  placePlayer() {
    this.player.setPosition(this.cell.x * TILE + TILE / 2, this.cell.y * TILE + TILE + FOOT);
    this.player.setDepth(personDepth(this.cell.y) + 0.001);
  }

  // 一歩のとちゅう。前のマスから次のマスへ、少しずつ進める
  placeBetween() {
    const t = Math.min(1, this.stepT);
    const fx = this.from.x * TILE + TILE / 2, fy = this.from.y * TILE + TILE + FOOT;
    const tx = this.cell.x * TILE + TILE / 2, ty = this.cell.y * TILE + TILE + FOOT;
    this.player.setPosition(fx + (tx - fx) * t, fy + (ty - fy) * t);
  }

  faceTo(dir) {
    this.dir = dir;
    this.setPlayerFrame(0);
  }

  setPlayerFrame(frame) {
    this.player.setTexture(`${this.look || 'voss'}_${this.dir}_${frame}`);
  }

  tileAt(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
    return this.floor.rows[y][x];
  }

  npcAt(x, y) {
    return this.npcs.find(n => n.x === x && n.y === y) || null;
  }

  objectAt(x, y) {
    const S = this.ctrl.state();   // when がある物は、その条件のときだけ調べられる
    return this.floor.objects.find(o => (!o.when || o.when(S)) && x >= o.x && x < o.x + (o.w || 1) && y >= o.y && y < o.y + (o.h || 1)) || null;
  }

  blocked(x, y) {
    return SOLID.has(this.tileAt(x, y)) || !!this.npcAt(x, y);
  }

  // ある向きの隣のマスにいる人、または調べられる物
  lookAt(dir) {
    const [dx, dy] = DIRS[dir];
    const x = this.cell.x + dx;
    const y = this.cell.y + dy;
    const npc = this.npcAt(x, y);
    if (npc) return { kind: 'npc', id: npc.id, npc };
    const obj = this.objectAt(x, y);
    if (obj) return { kind: 'object', id: obj.id, obj };
    return null;
  }

  // 話しかける相手。目の前を先に見て、目の前に何もなければ、となりにいる人（なければ物）の方へ向き直る（turn）
  target(frontOnly = false) {
    const t = this.lookAt(this.dir);
    if (t || frontOnly) return t;
    for (const kind of ['npc', 'object']) {
      for (const d of ['down', 'left', 'right', 'up']) {
        if (d === this.dir) continue;
        const s = this.lookAt(d);
        if (s && s.kind === kind && this.ctrl.interactive(s)) return { ...s, turn: d };
      }
    }
    return null;
  }

  refreshPrompt() {
    if (this.paused) return;
    this.ctrl.prompt(this.target());
  }

  justPressed(key) {
    return Phaser.Input.Keyboard.JustDown(key) && key.timeDown >= this.resumeAt;
  }

  // 決定のキー（スペース、案内のボタン）：目の前か、となりの相手に話しかける
  tryInteract() {
    const t = this.target();
    if (!t) return false;
    if (t.turn) this.faceTo(t.turn);
    this.interactWith(t);
    return true;
  }

  interactWith(t) {
    this.cancelRoute();
    this.armed = null;
    if (t.npc) t.npc.img.setTexture(`${t.npc.look}_${OPPOSITE[this.dir]}_0`);
    this.ctrl.interact(t);
  }

  /* ---------- 毎フレーム ---------- */

  update(time, delta) {
    this.updateCams(time, delta);
    this.updateScan(time);
    if (!this.paused && !this.ctrl.uiBlocked() && !this.ctrl.talking()) this.updatePatrols(time);
    if (this.paused || !this.floor || this.ctrl.uiBlocked()) return;

    // 一歩のとちゅうなら進める。一歩が終わったら、余った時間を次の一歩に持ちこして、止まらずに歩き続ける
    let carry = 0;
    if (this.moving) {
      this.stepT += delta / STEP_MS;
      if (this.stepT < 1) { this.placeBetween(); return; }
      carry = Math.min(this.stepT - 1, 0.6);
      this.moving = false;
      this.placePlayer();
    }

    const k = this.keys;
    const touch = this.ctrl.touch;
    const touchAction = touch.action;
    touch.action = false;
    if (this.justPressed(k.SPACE) || this.justPressed(k.ENTER) || this.justPressed(k.Z) || touchAction) {
      if (this.tryInteract()) return;
    }

    // タップした場所に着いた
    if (this.route && !this.route.cells.length) {
      this.arrive();
      if (this.paused) return;
    }

    const step = this.decide();
    if (step && step.move) { this.startStep(step.move, step.face, carry); return; }

    // 止まる（ふさがった方へ押したときは、向きだけ変える）
    const turned = !!(step && step.face && step.face !== this.dir);
    if (turned) this.dir = step.face;
    if (this.walking || turned) {
      this.walking = false;
      this.setPlayerFrame(0);
      this.refreshPrompt();
    }
  }

  // どちらへ一歩進むか。なぞる指 → キー（と方向ボタン）→ タップした場所への道のり、の順に見る
  decide() {
    if (this.stick) {
      const { x, y } = this.stick;
      if (Math.hypot(x, y) < STICK_DEAD) return null;
      if (this.route) this.cancelRoute();
      const ax = Math.abs(x), ay = Math.abs(y);
      const horiz = ax >= ay;
      const major = horiz ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
      const mv = horiz ? ay : ax;
      const minor = mv < 1 ? null : horiz ? (y > 0 ? 'down' : 'up') : (x > 0 ? 'right' : 'left');
      return this.steer(major, minor, mv / Math.max(ax, ay));
    }
    const held = this.heldDirs();
    if (held.length) {
      if (this.route) this.cancelRoute();
      const major = held[0];
      const minor = held.find(d => PERP[major].includes(d)) || null;
      return this.steer(major, minor, minor ? 1 : 0);
    }
    if (this.route) return this.followRoute();
    this.diagAcc = 0;
    return null;
  }

  // 押しているキーの向き。あとから押したものほど前に
  heldDirs() {
    const out = [];
    if (this.ctrl.touch.dir) out.push({ d: this.ctrl.touch.dir, t: Infinity });
    for (const [key, d] of KEYDIR) {
      const kk = this.keys[key];
      if (kk.isDown && kk.timeDown >= this.resumeAt) out.push({ d, t: kk.timeDown });
    }
    out.sort((a, b) => b.t - a.t);
    return [...new Set(out.map(o => o.d))];
  }

  // major の向きを向いたまま、minor の向きを ratio の割合でまぜて歩く（斜めに進む）。前がふさがっていれば、まぜる向きへすべる
  steer(major, minor, ratio) {
    let order = [major];
    if (minor && ratio >= DIAG) {
      this.diagAcc += ratio / (1 + ratio);
      if (this.diagAcc >= 1) { this.diagAcc -= 1; order = [minor, major]; } else order = [major, minor];
    } else {
      this.diagAcc = 0;
      if (minor && ratio >= 0.2) order = [major, minor];
    }
    for (const d of order) {
      const [dx, dy] = DIRS[d];
      if (!this.blocked(this.cell.x + dx, this.cell.y + dy)) return { move: d, face: major };
    }
    return { move: null, face: major };
  }

  startStep(move, face, carry) {
    this.armed = null;
    if (!this.route) this.hideMarker();
    if (face) this.dir = face;
    const [dx, dy] = DIRS[move];
    this.from = { x: this.cell.x, y: this.cell.y };
    this.cell = { x: this.cell.x + dx, y: this.cell.y + dy };
    this.moving = true;
    this.walking = true;
    this.stepT = carry;
    this.stepN++;
    this.setPlayerFrame(this.stepN % 2 ? 1 : 3);
    this.player.setDepth(personDepth(Math.max(this.from.y, this.cell.y)) + 0.001);
    this.ctrl.prompt(null);
    sfx(HARD_FLOORS.has(this.floor.style) ? 'stepHard' : 'step');
    this.placeBetween();
  }

  /* ---------- タップした場所へ歩く ---------- */

  // タップしたマスにいる人（頭のマスをタップしても、その人）か、物
  targetAtCell(x, y) {
    const npc = this.npcAt(x, y) || this.npcAt(x, y + 1);
    if (npc) return { kind: 'npc', id: npc.id, npc };
    const obj = this.objectAt(x, y);
    if (obj) return { kind: 'object', id: obj.id, obj };
    return null;
  }

  // 相手が占めているマス
  footprint(goal) {
    if (goal.npc) return [[goal.npc.x, goal.npc.y]];
    const o = goal.obj, out = [];
    for (let y = o.y; y < o.y + (o.h || 1); y++) for (let x = o.x; x < o.x + (o.w || 1); x++) out.push([x, y]);
    return out;
  }

  // 相手のとなりに立っていれば、相手のいる向き
  adjacentDir(goal) {
    for (const [x, y] of this.footprint(goal)) {
      const dx = x - this.cell.x, dy = y - this.cell.y;
      if (Math.abs(dx) + Math.abs(dy) !== 1) continue;
      return dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
    }
    return null;
  }

  // 相手のとなりの、立てるマス
  standCells(goal) {
    const fp = this.footprint(goal);
    const inFp = (x, y) => fp.some(([a, b]) => a === x && b === y);
    const out = [];
    for (const [x, y] of fp) for (const [dx, dy] of NEI) {
      const nx = x + dx, ny = y + dy;
      if (!inFp(nx, ny) && !out.some(([a, b]) => a === nx && b === ny)) out.push([nx, ny]);
    }
    return out;
  }

  // いまいるマスから、歩けるマスへの近さ（人のいるマスと、通れない家具は通らない）
  bfs() {
    const N = COLS * ROWS;
    const dist = new Int16Array(N).fill(-1), prev = new Int16Array(N).fill(-1);
    const s = this.cell.y * COLS + this.cell.x;
    dist[s] = 0;
    const q = [s];
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % COLS, y = (c / COLS) | 0;
      for (const [dx, dy] of NEI) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const n = ny * COLS + nx;
        if (dist[n] >= 0 || this.blocked(nx, ny)) continue;
        dist[n] = dist[c] + 1;
        prev[n] = c;
        q.push(n);
      }
    }
    return { dist, prev };
  }

  trace({ prev }, end) {
    const s = this.cell.y * COLS + this.cell.x, out = [];
    for (let c = end; c !== s && c >= 0; c = prev[c]) out.push([c % COLS, (c / COLS) | 0]);
    return out.reverse();
  }

  // いちばん近くに着ける候補のマスまでの道のり（もう着いていれば []、着けなければ null）
  pathTo(cells) {
    const g = this.bfs();
    let best = -1;
    for (const [x, y] of cells) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const n = y * COLS + x;
      if (g.dist[n] >= 0 && (best < 0 || g.dist[n] < g.dist[best])) best = n;
    }
    return best < 0 ? null : this.trace(g, best);
  }

  // タップしたマスへ。歩けないマスなら、そのいちばん近くの歩けるマスへ
  pathNear(tx, ty) {
    const g = this.bfs();
    let best = -1, bestScore = Infinity;
    for (let n = 0; n < COLS * ROWS; n++) {
      if (g.dist[n] < 0) continue;
      const m = Math.abs((n % COLS) - tx) + Math.abs(((n / COLS) | 0) - ty);
      if (m > 3) continue;
      const score = m * 1000 + g.dist[n];
      if (score < bestScore) { bestScore = score; best = n; }
    }
    return best < 0 ? null : this.trace(g, best);
  }

  tapAt(wx, wy) {
    const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return;
    const t = this.targetAtCell(tx, ty);
    if (t && this.ctrl.interactive(t)) {
      const path = this.pathTo(this.standCells(t));
      if (path) { this.startRoute(path, t); return; }
    }
    if (tx === this.cell.x && ty === this.cell.y) return;
    const path = this.pathNear(tx, ty);
    if (path && path.length) this.startRoute(path, null);
  }

  startRoute(cells, goal) {
    this.route = { cells, goal, tries: 0 };
    if (cells.length) this.showMarker(goal, cells[cells.length - 1]);
    else this.hideMarker();
  }

  cancelRoute() {
    this.route = null;
    this.hideMarker();
  }

  followRoute() {
    const r = this.route;
    if (!r.cells.length) return null;
    const [nx, ny] = r.cells[0];
    // 見回りの人などが道をふさいだら、道を引き直す
    if (this.blocked(nx, ny)) {
      const again = r.tries++ < 4 && (r.goal ? this.pathTo(this.standCells(r.goal)) : this.pathNear(...r.cells[r.cells.length - 1]));
      if (again && again.length) { r.cells = again; return this.followRoute(); }
      this.cancelRoute();
      return null;
    }
    r.cells.shift();
    const d = nx > this.cell.x ? 'right' : nx < this.cell.x ? 'left' : ny > this.cell.y ? 'down' : 'up';
    return { move: d, face: d };
  }

  // 着いた。相手がいれば、そちらを向く
  arrive() {
    const r = this.route;
    this.cancelRoute();
    if (!r.goal) return;
    const d = this.adjacentDir(r.goal);
    if (!d) {   // 相手が動いていた
      const again = r.tries < 4 && this.pathTo(this.standCells(r.goal));
      if (again) { this.startRoute(again, r.goal); this.route.tries = r.tries + 1; }
      return;
    }
    this.faceTo(d);
    this.engage(r.goal);
  }

  // そばに着いた相手と話す。時間のかかる会話は、ここで一度止まって、かかる時間を見せる（もう一度タップすれば話す）
  engage(goal) {
    const t = this.target(true);
    if (!t || t.id !== goal.id) return;
    if (this.ctrl.cost(t) && this.armed !== t.id) {
      this.armed = t.id;
      this.walking = false;
      this.setPlayerFrame(0);
      this.refreshPrompt();
      this.showMarker(t, null);
      sfx('open');
      return;
    }
    this.interactWith(t);
  }

  // 行き先の印。相手がいれば相手を枠で囲み、床なら足もとに輪を描く
  showMarker(goal, cell) {
    const g = this.marker;
    this.tweens.killTweensOf(g);
    g.clear();
    if (goal) {
      g.lineStyle(2, 0xf1a646, 0.95);
      for (const r of this.boxesOf(goal)) g.strokeRoundedRect(r.x, r.y, r.w, r.h, 4);
    } else {
      const [x, y] = cell;
      g.lineStyle(2, 0x45b4df, 0.95);
      g.strokeEllipse(x * TILE + TILE / 2, y * TILE + TILE - 6, 20, 9);
    }
    g.setVisible(true).setAlpha(1);
    if (!REDUCE) this.tweens.add({ targets: g, alpha: { from: 1, to: 0.35 }, duration: 520, yoyo: true, repeat: -1 });
  }

  hideMarker() {
    if (!this.marker) return;
    this.tweens.killTweensOf(this.marker);
    this.marker.clear().setVisible(false);
  }

  // 相手を囲む枠（人は頭まで）
  boxesOf(t) {
    if (t.npc) return [{ x: t.npc.x * TILE + 2, y: t.npc.y * TILE - TILE / 2 - 2, w: TILE - 4, h: TILE * 1.5 + 4 }];
    const o = t.obj;
    return [{ x: o.x * TILE + 1, y: o.y * TILE + 1, w: (o.w || 1) * TILE - 2, h: (o.h || 1) * TILE - 2 }];
  }

  /* ---------- 指とマウス ---------- */

  // タップ（クリック）すると、その場所へ歩く。指を置いたまま動かすと、その場にスティックが出て、指の向きに歩き続ける
  setupPointer() {
    const down = p => {
      if (this.press || (p.rightButtonDown && p.rightButtonDown())) return;
      if (this.ctrl.uiBlocked()) return;
      if (this.ctrl.talking()) { this.ctrl.tapDialogue(); return; }   // 会話の窓の外をタップしても、会話は先へ進む
      if (this.paused || performance.now() - this.resumeAt < 150) return;
      this.press = { id: p.id, x: p.x, y: p.y, drag: false };
    };
    const move = p => {
      if (!this.press) { this.hoverAt(p); return; }
      if (p.id !== this.press.id) return;
      const ds = this.scale.displayScale;
      const dx = (p.x - this.press.x) / ds.x, dy = (p.y - this.press.y) / ds.y;
      if (!this.press.drag) {
        if (Math.hypot(dx, dy) < DRAG_START) return;
        this.press.drag = true;
        this.cancelRoute();
        this.clearHover();
        const r = this.game.canvas.getBoundingClientRect();
        this.ctrl.stick.show(r.left + this.press.x / ds.x, r.top + this.press.y / ds.y);
      }
      const m = Math.hypot(dx, dy), k = m > STICK_R ? STICK_R / m : 1;
      this.stick = { x: dx, y: dy };
      this.ctrl.stick.move(dx * k, dy * k);
    };
    const up = (p, outside) => {
      if (!this.press || p.id !== this.press.id) return;
      const pr = this.press;
      this.releasePress();
      if (pr.drag || outside) return;
      if (this.paused || this.ctrl.uiBlocked() || this.ctrl.talking()) return;
      const w = this.cameras.main.getWorldPoint(p.x, p.y);
      this.tapAt(w.x, w.y);
    };
    this.input.on('pointerdown', down);
    this.input.on('pointermove', move);
    this.input.on('pointerup', p => up(p, false));
    this.input.on('pointerupoutside', p => up(p, true));
    this.game.events.on('blur', () => this.releasePress());
  }

  releasePress() {
    this.press = null;
    this.stick = null;
    if (this.ctrl && this.ctrl.stick) this.ctrl.stick.hide();
  }

  // マウスを乗せた人や物を、薄い枠で囲む（指で触る端末では出さない）
  hoverAt(p) {
    if (p.wasTouch || this.paused || this.ctrl.uiBlocked() || this.ctrl.talking() || !this.floor) { this.clearHover(); return; }
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    const t = this.targetAtCell(Math.floor(w.x / TILE), Math.floor(w.y / TILE));
    const g = this.hoverBox;
    g.clear();
    if (!t || !this.ctrl.interactive(t)) { g.setVisible(false); this.input.setDefaultCursor('default'); return; }
    g.lineStyle(1.5, 0xe8e4da, 0.55);
    for (const r of this.boxesOf(t)) g.strokeRoundedRect(r.x, r.y, r.w, r.h, 4);
    g.setVisible(true);
    this.input.setDefaultCursor('pointer');
  }

  clearHover() {
    if (this.hoverBox) this.hoverBox.clear().setVisible(false);
    if (this.input) this.input.setDefaultCursor('default');
  }

  // 視界の三角（カメラは赤、人は黄色）
  makeCone(len, half, color) {
    const w = len * Math.tan(half);
    const cone = this.add.graphics().setDepth(9);
    cone.fillStyle(color, 1);
    cone.fillTriangle(0, 0, len, -w, len, w);
    cone.setAlpha(0.05);
    cone.setBlendMode(Phaser.BlendModes.ADD);
    return cone;
  }

  // 見回りの人：2点のあいだを1マスずつ行き来し、端で少し立ち止まって向きを変える。あなたのいるマスには入らない
  updatePatrols(time) {
    for (const n of this.npcs) {
      if (!n.patrol || n.moving || time < n.wait) continue;
      const [tx, ty] = n.patrol[n.pi];
      if (n.x === tx && n.y === ty) {
        n.pi = (n.pi + 1) % n.patrol.length;
        n.wait = time + 1400;
        const [ax, ay] = n.patrol[n.pi];
        n.dir = ax > n.x ? 'right' : ax < n.x ? 'left' : ay > n.y ? 'down' : 'up';
        n.img.setTexture(`${n.look}_${n.dir}_0`);
        continue;
      }
      const dx = Math.sign(tx - n.x), dy = dx ? 0 : Math.sign(ty - n.y);
      const nx = n.x + dx, ny = n.y + dy;
      const dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
      n.dir = dir;
      if ((this.cell.x === nx && this.cell.y === ny) || this.npcs.some(o => o !== n && o.x === nx && o.y === ny)) {
        n.img.setTexture(`${n.look}_${dir}_0`);
        n.wait = time + 300;
        continue;
      }
      n.x = nx; n.y = ny; n.moving = true; n.step++;
      n.img.setTexture(`${n.look}_${dir}_${n.step % 2 ? 1 : 3}`);
      n.img.setDepth(personDepth(Math.max(ny, ny - dy)));
      this.tweens.add({
        targets: n.img, x: nx * TILE + TILE / 2, y: ny * TILE + TILE + FOOT, duration: PATROL_MS,
        onComplete: () => { n.moving = false; n.img.setTexture(`${n.look}_${n.dir}_0`); n.img.setDepth(personDepth(n.y)); },
      });
    }
  }

  // 監視カメラ。ヴェスパーの警戒が強まると、あなたを追いはじめる。
  // 「見られずに動く」章では、視界に入っているあいだ「ヴェスパーの目」がたまる（たまったときのことは controller の seen と章の watch）
  updateCams(time, delta = 16) {
    const S = this.ctrl.state();
    if (!S || !(this.cams.length || this.npcs.some(n => n.cone))) return;
    const tracking = S.aware >= 2;
    const watch = this.ctrl.watching();
    const live = watch && !this.paused && !this.ctrl.uiBlocked() && !this.ctrl.talking() && this.player.visible;
    const px = this.player.x, py = this.player.y - 18;   // 体のまんなか
    let seen = false;
    for (const c of this.cams) {
      const { cam, cone } = c;
      const goal = tracking
        ? Phaser.Math.Angle.Between(cam.x, cam.y, this.player.x, this.player.y)
        : Math.PI / 2 + Math.sin(time / 1500 + cam.x) * 0.7;
      cam.rotation = Phaser.Math.Angle.RotateTo(cam.rotation, goal, 0.04);
      cone.rotation = cam.rotation;
      c.seeing = live && this.inSight(cam, px, py);
      if (c.seeing) seen = true;
      const want = watch ? (c.seeing ? 0.36 : tracking ? 0.2 : 0.12) : (tracking ? 0.16 : 0.05);
      cone.alpha += (want - cone.alpha) * (c.seeing ? 0.25 : 0.05);
    }
    // 人の目：向いている方を中心に、少し首を振る。歩いているあいだは、前だけを見る
    for (const n of this.npcs) {
      if (!n.cone) continue;
      const sway = n.moving ? 0.08 : (n.eyes.sweep ?? 0.35);
      const eye = { x: n.img.x, y: n.img.y - 30, rotation: DIR_ANGLE[n.dir] + Math.sin(time / 1100 + n.id.length) * sway };
      n.cone.setPosition(eye.x, eye.y);
      n.cone.rotation += Phaser.Math.Angle.Wrap(eye.rotation - n.cone.rotation) * 0.2;
      eye.rotation = n.cone.rotation;
      n.seeing = live && this.inSight(eye, px, py, n.eyes.len, n.eyes.half);
      if (n.seeing) seen = true;
      const want = watch ? (n.seeing ? 0.34 : 0.13) : 0.05;
      n.cone.alpha += (want - n.cone.alpha) * (n.seeing ? 0.25 : 0.06);
    }
    if (!watch) return;
    if (this.player.setTint) { if (seen) this.player.setTint(0xffbdb4); else this.player.clearTint(); }
    if (live) this.ctrl.seen(Math.min(delta, 100) / 1000, seen);
  }

  // カメラの視界の中にいて、あいだに壁がないか
  inSight(cam, px, py, len = CONE_LEN, half = CONE_HALF) {
    const dx = px - cam.x, dy = py - cam.y;
    const d = Math.hypot(dx, dy);
    if (d > len) return false;
    if (Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - cam.rotation)) > half) return false;
    for (let s = 12; s < d; s += 8) {
      const tx = Math.floor((cam.x + dx * s / d) / TILE), ty = Math.floor((cam.y + dy * s / d) / TILE);
      if (WALLISH.has(this.tileAt(tx, ty))) return false;
    }
    return true;
  }
}
