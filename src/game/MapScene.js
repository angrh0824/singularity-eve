import Phaser from 'phaser';
import { TILE, COLS, ROWS, FLOORS, SOLID } from './maps.js';
import { makeTextures } from './textures.js';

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
    this.player = this.add.image(0, 0, 'voss_down_0').setDepth(10);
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
    this.moving = false;
    this.npcs = [];
    this.cams = [];
    const f = FLOORS[id];
    this.floor = f;
    this.floorId = id;
    const S = this.ctrl.state();

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = f.rows[y][x];
        const px = x * TILE + TILE / 2;
        const py = y * TILE + TILE / 2;
        let key;
        let furn = null;
        switch (ch) {
          case '#': key = f.style === 'annex' ? 'wall_annex' : 'wall'; break;
          case 'W': key = `window_${(x * 7 + y * 3) % 3}`; break;
          case 'E': key = 'elevator'; break;
          case 'H': key = `board_${x % 3}`; break;
          case 'V': key = 'tv'; break;
          case 'A': key = 'assistant'; break;
          default:
            key = `floor_${f.style}`;
            if (ch !== '.') furn = `furn_${f.style}_${ch}`;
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

    // 監視カメラと、その視界。ヴェスパーが警戒するほど視界が赤く濃くなる
    for (const c of f.cams) {
      const x = c.x * TILE + TILE / 2;
      const y = c.y * TILE + 4;
      const cone = this.add.graphics({ x, y });
      cone.fillStyle(0xe7796c, 1);
      cone.fillTriangle(0, 0, 120, -34, 120, 34);
      cone.setAlpha(0.05);
      cone.setBlendMode(Phaser.BlendModes.ADD);
      const cam = this.add.image(x, y, 'cam').setOrigin(0.15, 0.5);
      const led = this.add.rectangle(x - 1, y - 2, 3, 3, 0xe7796c);
      this.tweens.add({ targets: led, alpha: { from: 1, to: 0.15 }, duration: 700, yoyo: true, repeat: -1, delay: (c.x * 97) % 700 });
      cam.rotation = cone.rotation = Math.PI / 2;
      this.world.add([cone, cam, led]);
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
    this.player.setTexture(`voss_${this.dir}_${frame}`);
  }

  tileAt(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return '#';
    return this.floor.rows[y][x];
  }

  npcAt(x, y) {
    return this.npcs.find(n => n.x === x && n.y === y) || null;
  }

  objectAt(x, y) {
    return this.floor.objects.find(o => x >= o.x && x < o.x + (o.w || 1) && y >= o.y && y < o.y + (o.h || 1)) || null;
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
