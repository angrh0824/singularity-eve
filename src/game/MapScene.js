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
const STEP_MS = 150;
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
    this.moving = false;
    this.paused = true;
    this.resumeAt = 0;
    this.npcs = [];
    this.cams = [];
    this.setupView();
    // 画面のふちを少し暗く（WebGL で描けるときだけ）
    if (this.cameras.main.postFX) this.cameras.main.postFX.addVignette(0.5, 0.5, 0.92, 0.28);
    let rz = null;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => this.setupView(), 150); });
    this.ctrl.attachMap(this);
  }

  // 縦長の画面（スマホを縦に持ったとき）は、階の半分を大きく映して、カメラがヴォスを追う
  setupView() {
    const portrait = window.innerHeight > window.innerWidth * 1.1;
    const w = portrait ? 480 : COLS * TILE;
    const h = ROWS * TILE;
    if (this.scale.gameSize.width !== w) this.scale.setGameSize(w, h);
    const cam = this.cameras.main;
    cam.setSize(w, h);
    cam.setBounds(0, 0, COLS * TILE, h);
    this.portraitView = portrait;
    this.focused = false;
    cam.zoomEffect.reset(); cam.panEffect.reset();
    cam.setZoom(1);
    cam.setFollowOffset(0, 0);
    if (portrait) cam.startFollow(this.player, true, 0.25, 0.25);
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
    this.ctrl.prompt(null);
    this.ctrl.mapActive(false);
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

  // 目の前のマスにいる人、または調べられる物
  target() {
    const [dx, dy] = DIRS[this.dir];
    const x = this.cell.x + dx;
    const y = this.cell.y + dy;
    const npc = this.npcAt(x, y);
    if (npc) return { kind: 'npc', id: npc.id, npc };
    const obj = this.objectAt(x, y);
    if (obj) return { kind: 'object', id: obj.id, obj };
    return null;
  }

  refreshPrompt() {
    if (this.paused) return;
    this.ctrl.prompt(this.target());
  }

  justPressed(key) {
    return Phaser.Input.Keyboard.JustDown(key) && key.timeDown >= this.resumeAt;
  }

  /* ---------- 毎フレーム ---------- */

  update(time, delta) {
    this.updateCams(time, delta);
    if (!this.paused && !this.ctrl.uiBlocked() && !this.ctrl.talking()) this.updatePatrols(time);
    if (this.paused || this.moving || !this.floor || this.ctrl.uiBlocked()) return;
    const k = this.keys;
    const touch = this.ctrl.touch;
    const touchAction = touch.action;
    touch.action = false;

    if (this.justPressed(k.SPACE) || this.justPressed(k.ENTER) || this.justPressed(k.Z) || touchAction) {
      const t = this.target();
      if (t) {
        if (t.npc) t.npc.img.setTexture(`${t.npc.look}_${OPPOSITE[this.dir]}_0`);
        this.ctrl.interact(t);
        return;
      }
    }

    let dir = touch.dir;
    if (k.LEFT.isDown || k.A.isDown) dir = 'left';
    else if (k.RIGHT.isDown || k.D.isDown) dir = 'right';
    else if (k.UP.isDown || k.W.isDown) dir = 'up';
    else if (k.DOWN.isDown || k.S.isDown) dir = 'down';
    if (!dir) return;

    if (dir !== this.dir) {
      this.dir = dir;
      this.setPlayerFrame(0);
    }
    const [dx, dy] = DIRS[dir];
    const nx = this.cell.x + dx;
    const ny = this.cell.y + dy;
    if (this.blocked(nx, ny)) {
      this.refreshPrompt();
      return;
    }
    const fromY = this.cell.y;
    this.cell = { x: nx, y: ny };
    this.moving = true;
    this.stepN++;
    this.setPlayerFrame(this.stepN % 2 ? 1 : 3);
    this.player.setDepth(personDepth(Math.max(fromY, ny)) + 0.001);
    this.ctrl.prompt(null);
    sfx(HARD_FLOORS.has(this.floor.style) ? 'stepHard' : 'step');
    this.tweens.add({
      targets: this.player,
      x: nx * TILE + TILE / 2,
      y: ny * TILE + TILE + FOOT,
      duration: STEP_MS,
      onComplete: () => {
        this.moving = false;
        this.player.setDepth(personDepth(ny) + 0.001);
        this.setPlayerFrame(0);
        this.refreshPrompt();
      },
    });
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
