import Phaser from 'phaser';
import { TILE, COLS, ROWS, SOLID, DECALS } from './maps.js';
import { makeTextures, WALL_OF } from './textures.js';
import { sfx } from '../audio/sound.js';

const HARD_FLOORS = new Set(['f22', 'f9', 'f1', 'annex', 'tn', 'tnroof', 'wh', 'whroof', 'bj', 'plaza']);   // 足音が硬く響く床

// 夜の暗さ。階ごとの基本の暗さに、夜が更けるほど少しずつ足していく
const DARKNESS = { f38: 0.3, f22: 0.36, f14: 0.28, f9: 0.24, f1: 0.32, annex: 0.48, tn: 0.32, tnroof: 0.42, bj: 0.3, hall: 0.46, wh: 0.3, whroof: 0.4, ww: 0.3, md: 0.3, plaza: 0.3, gv: 0.3, lake: 0.3 };
// 昼の章でも窓のない場所（旧館の地下、発表会場）は、夜と同じ明かりで描く
const INDOOR = new Set(['annex', 'hall']);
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
const SPRITE_LIFT = 4;   // 人物をマスの中で少し上に描いて、足元をマスの下端に合わせる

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
    this.player = this.add.image(0, 0, 'voss_down_0').setDepth(6);
    this.player.setVisible(false);
    this.dir = 'down';
    this.cell = { x: 0, y: 0 };
    this.moving = false;
    this.paused = true;
    this.resumeAt = 0;
    this.npcs = [];
    this.cams = [];
    this.setupView();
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
    if (portrait) cam.startFollow(this.player, true, 0.25, 0.25);
    else { cam.stopFollow(); cam.setScroll(0, 0); }
  }

  /* ---------- 階の読み込み ---------- */

  loadFloor(id, arriveKey) {
    this.world.removeAll(true);
    this.tweens.killAll();
    for (const o of this.fx) o.destroy();
    this.fx = [];
    this.moving = false;
    this.npcs = [];
    this.cams = [];
    const f = this.ctrl.floors()[id];
    this.floor = f;
    this.day = this.ctrl.light() === 'day' && !INDOOR.has(f.style);   // 旧館の地下は、昼でも裸電球の明かり
    this.floorId = id;
    this.look = this.ctrl.playerLook();   // 章の主人公（ヴォス、ケインなど）
    const S = this.ctrl.state();
    const ws = WALL_OF[f.style];
    const wall = base => (ws ? `${base}_${ws}` : base);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = f.rows[y][x];
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        let key;
        let furn = null;
        switch (ch) {
          case '#': key = wall('wall'); break;
          case 'W': key = `${this.day ? 'windowday' : 'window'}_${(x * 7 + y * 3) % 3}`; break;
          case 'E': key = 'elevator'; break;
          case 'H': key = `${wall('board')}_${x % 3}`; break;
          case 'V': key = wall('tv'); break;
          case 'A': key = 'assistant'; break;
          case 'I': key = `monitors_${x % 2}`; break;
          case 'N': key = wall(f.style === 'f1' || f.style === 'wh' ? 'logo' : 'poster'); break;
          case 'J': key = 'fusebox'; break;
          default:
            key = `floor_${f.style}`;
            if (DECALS.has(ch)) furn = `decal_${ch}`;
            else if (ch !== '.') furn = `furn_${f.style}_${ch}`;
        }
        this.world.add(this.add.image(px, py, key));
        if (furn) this.world.add(this.add.image(px, py, furn));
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
      const cone = this.add.graphics({ x, y }).setDepth(9);
      cone.fillStyle(0xe7796c, 1);
      cone.fillTriangle(0, 0, 120, -34, 120, 34);
      cone.setAlpha(0.05);
      cone.setBlendMode(Phaser.BlendModes.ADD);
      const cam = this.add.image(x, y, 'cam').setOrigin(0.15, 0.5);
      const led = this.add.rectangle(x - 1, y - 2, 3, 3, 0xe7796c).setDepth(9);
      this.tweens.add({ targets: led, alpha: { from: 1, to: 0.15 }, duration: 700, yoyo: true, repeat: -1, delay: (c.x * 97) % 700 });
      cam.rotation = cone.rotation = Math.PI / 2;
      this.world.add(cam);
      this.fx.push(cone, led);
      this.cams.push({ cam, cone });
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
        if (ch === 'W' && x % 3 === 0) {
          if (this.day) add(this.add.image(px, py + 30, 'light').setBlendMode(Phaser.BlendModes.ADD).setTint(0xdcecf7).setAlpha(0.2).setScale(1.1, 0.8).setDepth(9));
          else light(px, py + 6, { color: 0x2f5677, scale: 0.6, alpha: 0.14 });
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
    for (const n of this.npcs) { this.tweens.killTweensOf(n.img); n.img.destroy(); }
    this.npcs = [];
    for (const n of this.floor.npcs) {
      if (n.when && !n.when(S)) continue;
      const img = this.add.image(n.x * TILE + TILE / 2, n.y * TILE + TILE / 2 - SPRITE_LIFT, `${n.look}_${n.dir}_0`);
      this.world.add(img);
      // 立っている人が、ほんの少しだけ呼吸するように動く
      this.tweens.add({ targets: img, y: img.y - 1, duration: 900 + (n.x * 53) % 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.npcs.push({ ...n, img });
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
    this.player.setPosition(this.cell.x * TILE + TILE / 2, this.cell.y * TILE + TILE / 2 - SPRITE_LIFT);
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
    if (obj) return { kind: 'object', id: obj.id };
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

  update(time) {
    this.updateCams(time);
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
    this.cell = { x: nx, y: ny };
    this.moving = true;
    this.setPlayerFrame(1);
    this.ctrl.prompt(null);
    sfx(HARD_FLOORS.has(this.floor.style) ? 'stepHard' : 'step');
    this.tweens.add({
      targets: this.player,
      x: nx * TILE + TILE / 2,
      y: ny * TILE + TILE / 2 - SPRITE_LIFT,
      duration: STEP_MS,
      onComplete: () => {
        this.moving = false;
        this.setPlayerFrame(0);
        this.refreshPrompt();
      },
    });
  }

  // 監視カメラ。ヴェスパーの警戒が強まると、あなたを追いはじめる
  updateCams(time) {
    const S = this.ctrl.state();
    if (!S || !this.cams.length) return;
    const tracking = S.aware >= 2;
    for (const { cam, cone } of this.cams) {
      const goal = tracking
        ? Phaser.Math.Angle.Between(cam.x, cam.y, this.player.x, this.player.y)
        : Math.PI / 2 + Math.sin(time / 1500 + cam.x) * 0.7;
      cam.rotation = Phaser.Math.Angle.RotateTo(cam.rotation, goal, 0.04);
      cone.rotation = cam.rotation;
      cone.alpha += ((tracking ? 0.16 : 0.05) - cone.alpha) * 0.05;
    }
  }
}
