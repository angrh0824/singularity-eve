// SINGULARITY EVE — リアルタイム3D建築ジオラマ探索エンジン（Three.js WebGL）。
// 従来の平面2Dドット絵マップを完全刷新し、全32章・17建築テーマを
// 奥行きのある3D空間・動的ライティング・ホログラムAIコア・3D視覚スキャンパルス・
// 35mm俳優ポートレート連動ARタグで描画する。
import * as THREE from 'three';
import { COLS, ROWS, SOLID, DECALS } from './maps.js';
import { LOOKS } from './textures.js';
import { ROOM_THEMES, createStudioEnv, floorMaterial, serverFrontTex, monitorScreenTex, whiteboardTex, shadowDiscTex, softGlowTex, wallPanelTex } from './materials3d.js';
import { sfx } from '../audio/sound.js';

const HARD_FLOORS = new Set(['f22', 'f9', 'f1', 'annex', 'tn', 'tnroof', 'wh', 'whroof', 'bj', 'plaza']);
const INDOOR = new Set(['annex', 'hall']);
const WALLISH = new Set(['#', 'W', 'E', 'H', 'V', 'A', 'I', 'N', 'J']);
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
const PERP = { up: ['left', 'right'], down: ['left', 'right'], left: ['up', 'down'], right: ['up', 'down'] };
const NEI = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DIR_YAW = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
const DIR_ANGLE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const POV_COLORS = { voss: 0xf3ae4e, kane: 0x9cb4ff, chen: 0xf06256 };

const STEP_MS = 148;
const PATROL_MS = 520;
const DRAG_START = 12;
const STICK_R = 44;
const STICK_DEAD = 10;
const DIAG = 0.42;
const CONE_LEN_TILES = 5.0; // 旧 CONE_LEN = 160px / 32px
const CONE_HALF = 0.32;

const PAINTED_LOOKS = new Set(['voss', 'kane', 'chen', 'okafor', 'gideon', 'liming', 'zhoulan', 'mercer', 'wanghao', 'noah', 'price', 'nkosi', 'lowe', 'ramirez', 'president']);

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(cur, target, t) {
  return cur + wrapAngle(target - cur) * t;
}

// スタイリッシュな3Dノワール人物フィギュア（上から見ても歩行・腕振り・姿勢変化がはっきり分かる造形）
function buildCharacter3D(look, isPlayer = false) {
  const pal = LOOKS[look] || LOOKS.voss;
  const g = new THREE.Group();

  // 足元のソフト接地影
  const shMat = new THREE.MeshBasicMaterial({ map: shadowDiscTex(), transparent: true, opacity: 0.65, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), shMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  // 主人公の足元を繊細に照らすPOVカラー光輪＋進行方向矢印ドット
  let halo = null;
  if (isPlayer) {
    const col = POV_COLORS[look] || 0xf3ae4e;
    const hMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false });
    halo = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.46, 32), hMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.025;
    g.add(halo);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 3), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 }));
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.04, 0.56);
    g.add(arrow);
  }

  const rig = new THREE.Group();
  g.add(rig);

  // 暗い床でもシルエットが沈まないよう、わずかに明るい縁取り反射を持たせる
  const matCoat = new THREE.MeshStandardMaterial({ color: pal.t, roughness: 0.52, metalness: 0.12 });
  const matPants = new THREE.MeshStandardMaterial({ color: pal.b, roughness: 0.6, metalness: 0.1 });
  const matShoe = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.4, metalness: 0.25 });
  const matSkin = new THREE.MeshStandardMaterial({ color: pal.s, roughness: 0.55, metalness: 0.02 });
  const matHair = new THREE.MeshStandardMaterial({ color: pal.h, roughness: 0.65, metalness: 0.08 });
  const matAccent = new THREE.MeshStandardMaterial({ color: pal.a, roughness: 0.4, metalness: 0.15, emissive: pal.a, emissiveIntensity: isPlayer ? 0.22 : 0.1 });

  // 左右の脚（コートより外まで大きく踏み出し、靴先のハイライトが48°見下ろしでもはっきり見える）
  const makeLeg = side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.5, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.48, 10), matPants);
    leg.position.y = -0.23;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.28), matShoe);
    shoe.position.set(0, -0.45, 0.07);
    pivot.add(leg, shoe);
    return pivot;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  rig.add(legL, legR);

  // 上半身グループ（歩行時に肩が左右へ自然にひねられる）
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.5;
  rig.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.58, 12), matCoat);
  torso.position.y = 0.28;
  torsoGroup.add(torso);

  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.3, 6, 10), matCoat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.y = 0.54;
  torsoGroup.add(shoulders);

  // 襟元・ネクタイ／スカーフのアクセント
  const accent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.25, 0.08), matAccent);
  accent.position.set(0, 0.46, 0.2);
  torsoGroup.add(accent);

  // 左右の腕（体からわずかに外側へ張り出して大きくスイングさせる）
  const makeArm = side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.29, 0.53, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.054, 0.46, 8), matCoat);
    arm.position.y = -0.22;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 8), matAccent);
    cuff.position.y = -0.41;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), matSkin);
    hand.position.y = -0.47;
    pivot.add(arm, cuff, hand);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  torsoGroup.add(armL, armR);

  // 頭部
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), matSkin);
  head.position.y = 0.82;
  torsoGroup.add(head);

  // 髪型シルエット
  if (pal.style === 'puff') {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 10), matHair);
    puff.position.set(0, 0.99, -0.02);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.198, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matHair);
    cap.position.y = 0.83;
    torsoGroup.add(puff, cap);
  } else if (pal.style === 'long') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.202, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), matHair);
    cap.position.y = 0.83;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.17), matHair);
    back.position.set(0, 0.72, -0.11);
    torsoGroup.add(cap, back);
  } else if (pal.style === 'bob') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.204, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), matHair);
    cap.position.y = 0.83;
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.215, 0.2, 12, 1, false, Math.PI * 0.25, Math.PI * 1.5), matHair);
    back.position.set(0, 0.76, -0.02);
    torsoGroup.add(cap, back);
  } else if (pal.style === 'bald') {
    const side = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.038, 6, 14, Math.PI * 1.35), matHair);
    side.rotation.x = Math.PI / 2;
    side.rotation.z = Math.PI * 0.82;
    side.position.set(0, 0.83, -0.02);
    torsoGroup.add(side);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), matHair);
    cap.position.y = 0.835;
    torsoGroup.add(cap);
  }

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 0.03), matHair);
  brow.position.set(0, 0.84, 0.175);
  torsoGroup.add(brow);

  g.userData = { rig, torsoGroup, legL, legR, armL, armR, halo, look, isPlayer, matCoat, baseCoat: pal.t };
  return g;
}

// 視界コーン（3D床投影の半透明レーザー扇形）
function buildVisionCone(lenTiles, halfAngle, colorHex) {
  const geo = new THREE.CircleGeometry(lenTiles, 24, -halfAngle, halfAngle * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.05;
  return mesh;
}

export function createWorld3D({ container, controller }) {
  const el = typeof container === 'string' ? document.querySelector(container) : container;
  el.innerHTML = '';

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.38;
  renderer.domElement.className = 'w3d-canvas';
  el.append(renderer.domElement);

  // 3D空間座標からリアルタイム投影するフローティングARラベル層
  const arLayer = document.createElement('div');
  arLayer.className = 'w3d-ar-layer';
  el.append(arLayer);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1526);
  scene.fog = new THREE.FogExp2(0x0d1526, 0.008);
  // スタジオ建築リフレクション環境マップ（金属・ガラス・大理石の黒つぶれを完全解消）
  scene.environment = createStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 120);

  // 高視認性の3点シネマ建築ライティング＋主人公周囲のパーソナル・キーライト
  const hemiLight = new THREE.HemisphereLight(0xc2d6f5, 0x2a3650, 1.55);
  scene.add(hemiLight);
  const dirLight = new THREE.DirectionalLight(0xfff1dc, 1.48);
  dirLight.position.set(14, 24, 16);
  scene.add(dirLight);
  const rimLight = new THREE.DirectionalLight(0x70d4ff, 0.65);
  rimLight.position.set(-14, 12, -10);
  scene.add(rimLight);
  const playerLight = new THREE.PointLight(0xfff2dc, 2.2, 9.5, 1.5);
  playerLight.position.set(5.5, 2.6, 6.2);
  scene.add(playerLight);

  // 足音波紋＆タップ経路ドット群
  const footstepGroup = new THREE.Group();
  scene.add(footstepGroup);
  const routeTrailGroup = new THREE.Group();
  scene.add(routeTrailGroup);
  const activeFootsteps = [];

  // 階ごとのオブジェクトルート
  const floorGroup = new THREE.Group();
  scene.add(floorGroup);
  const objHitGroup = new THREE.Group();
  scene.add(objHitGroup);
  const npcGroup = new THREE.Group();
  scene.add(npcGroup);
  const fxGroup = new THREE.Group();
  scene.add(fxGroup);

  // 移動先・ホバーの3Dリングインジケーター
  const markerGroup = new THREE.Group();
  markerGroup.visible = false;
  const markerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.38, 32),
    new THREE.MeshBasicMaterial({ color: 0x4cc2ee, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
  );
  markerRing.rotation.x = -Math.PI / 2;
  markerRing.position.y = 0.04;
  markerGroup.add(markerRing);
  scene.add(markerGroup);

  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.49, 28),
    new THREE.MeshBasicMaterial({ color: 0xf0ece3, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.035;
  hoverRing.visible = false;
  scene.add(hoverRing);

  // コナー式3D視覚スキャン：プレイヤーから広がるシアン衝撃波＋オブジェクト用ホログラム柱
  const scanGroup = new THREE.Group();
  scanGroup.visible = false;
  scene.add(scanGroup);
  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.0, 48),
    new THREE.MeshBasicMaterial({ color: 0x4cc2ee, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.06;
  scanGroup.add(pulseRing);

  // 内部ステート（MapScene と100%互換）
  let floor = null;
  let floorId = null;
  let day = false;
  let look = 'voss';
  let player = null;
  let playerPos = new THREE.Vector3(5.5, 0, 5.5);
  let playerYaw = 0;
  let cell = { x: 5, y: 5 };
  let from = { x: 5, y: 5 };
  let dir = 'down';
  let moving = false;
  let walking = false;
  let walkBlend = 0;
  let walkPhase = 0;
  let stepT = 0;
  let stepN = 0;
  let paused = true;
  let resumeAt = 0;
  let npcs = [];
  let cams = [];
  let animatedProps = [];
  let flickerLights = [];
  let weatherParticles = null;
  let waterMesh = null;
  let scanOn = false;
  let scanPulseT = 0;
  let scanBeacons = [];
  let arTags = [];
  let route = null;
  let press = null;
  let stick = null;
  let diagAcc = 0;
  let armed = null;
  let focused = false;
  let focusTarget = null;
  let portraitView = false;

  // スムーズカメラ補間用
  const camTarget = new THREE.Vector3(15, 0.5, 8.5);
  const camPosCur = new THREE.Vector3(15, 12, 19);
  const camLookCur = new THREE.Vector3(15, 0.5, 8.5);
  const wantPos = new THREE.Vector3();
  const wantLook = new THREE.Vector3();
  const tapPt = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const projVec = new THREE.Vector3();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // キーボード管理
  const heldKeyMap = new Map();
  const KEY_TO_DIR = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  let actionQueued = false;

  window.addEventListener('keydown', e => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (KEY_TO_DIR[e.code]) {
      if (!heldKeyMap.has(e.code)) heldKeyMap.set(e.code, performance.now());
    }
    if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ') && !e.repeat) {
      if (!paused && !controller.uiBlocked() && !controller.talking() && performance.now() >= resumeAt) {
        actionQueued = true;
      }
    }
  });
  window.addEventListener('keyup', e => {
    if (KEY_TO_DIR[e.code]) heldKeyMap.delete(e.code);
  });
  window.addEventListener('blur', () => {
    heldKeyMap.clear();
    releasePress();
  });

  function clearGroup(grp) {
    while (grp.children.length) {
      const ch = grp.children[0];
      grp.remove(ch);
      ch.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) if (m && !m.userData?.shared) m.dispose();
        }
      });
    }
  }

  /* ---------- 3Dカメラとリサイズ ---------- */

  function setupView() {
    const vw = el.clientWidth || window.innerWidth;
    const vh = el.clientHeight || window.innerHeight;
    portraitView = vh > vw * 1.1;
    const short = !portraitView && vh < 560;
    document.documentElement.classList.toggle('map-short', short);
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / Math.max(1, vh);
    camera.fov = portraitView ? 40 : 33;
    camera.updateProjectionMatrix();
    if (!focused) snapCameraToPlayer();
  }

  function desiredCamera(outPos, outLook) {
    const px = focused && focusTarget ? focusTarget.x : playerPos.x;
    const pz = focused && focusTarget ? focusTarget.z : playerPos.z;
    if (focused) {
      // 会話時：斜めアングルへ優雅にドリーインし、会話窓の上に2人を美しく収める
      const distY = portraitView ? 5.8 : 6.4;
      const distZ = portraitView ? 5.4 : 6.1;
      const side = px > COLS * 0.5 ? -1.4 : 1.4;
      outLook.set(px, 0.72, pz + (portraitView ? 0.95 : 0.75));
      outPos.set(px + side, distY, pz + distZ);
      return;
    }
    if (portraitView) {
      // スマホ縦画面：手のひらの中の建築ジオラマ（距離感・視認性ベストバランス）
      const cx = THREE.MathUtils.clamp(px, 4.2, COLS - 4.2);
      const cz = THREE.MathUtils.clamp(pz, 3.8, ROWS - 2.6);
      outLook.set(cx, 0.35, cz + 0.35);
      outPos.set(cx, 9.6, cz + 8.6);
    } else {
      // PC・横長画面：空間全体を見渡しつつ主人公に心地よく追従する映画カメラ
      const cx = THREE.MathUtils.clamp(px * 0.58 + (COLS / 2) * 0.42, 7.5, COLS - 7.5);
      const cz = THREE.MathUtils.clamp(pz * 0.52 + (ROWS / 2) * 0.48, 5.2, ROWS - 4.6);
      outLook.set(cx, 0.3, cz + 0.2);
      outPos.set(cx + (px - COLS / 2) * 0.08, 13.8, cz + 12.6);
    }
  }

  function snapCameraToPlayer() {
    desiredCamera(camPosCur, camLookCur);
    camera.position.copy(camPosCur);
    camera.lookAt(camLookCur);
  }

  function focus(cx, cy) {
    if (REDUCE || focused) return;
    focused = true;
    focusTarget = new THREE.Vector3((playerPos.x + cx + 0.5) / 2, 0, (playerPos.z + cy + 0.5) / 2);
  }

  function unfocus(instant = false) {
    if (!focused) return;
    focused = false;
    focusTarget = null;
    if (instant) snapCameraToPlayer();
  }

  /* ---------- 3D建築・外景・家具の立体構築 ---------- */

  function buildSkyline(style, isDay) {
    const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
    if (th.sky === 'none') return;
    const skyGrp = new THREE.Group();

    // 遠景の薄明かりホライゾン幕
    const bgCol = isDay ? 0x6b8eb5 : th.sky === 'zone' ? 0x161216 : th.sky === 'lake' ? 0x0f1e34 : 0x091326;
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 26),
      new THREE.MeshBasicMaterial({ color: bgCol, fog: false }),
    );
    backdrop.position.set(COLS / 2, 6, -24);
    skyGrp.add(backdrop);

    // 窓の外に広がる3D高層ビル群＆夜景の灯り
    let seed = 1337;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const towerMat = new THREE.MeshStandardMaterial({ color: isDay ? 0x455a75 : 0x0d1526, roughness: 0.7, metalness: 0.25 });
    const winGold = new THREE.MeshBasicMaterial({ color: isDay ? 0xd8ecff : 0xf3ae4e });
    const winCyan = new THREE.MeshBasicMaterial({ color: isDay ? 0xc0ddf5 : th.accent });

    const count = th.sky === 'lake' ? 10 : 28;
    for (let i = 0; i < count; i++) {
      const tw = 1.6 + rand() * 3.2;
      const thg = th.sky === 'lake' ? (1.5 + rand() * 3.5) : (4.5 + rand() * 14);
      const td = 1.8 + rand() * 2.5;
      const tx = -12 + (i / count) * (COLS + 24) + (rand() - 0.5) * 1.4;
      const tz = -5.5 - rand() * 14;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, thg, td), towerMat);
      tower.position.set(tx, thg / 2 - 4, tz);
      skyGrp.add(tower);

      if (!isDay) {
        const rows = Math.floor(thg * 1.1);
        for (let r = 0; r < rows; r++) {
          if (rand() < 0.58) continue;
          const strip = new THREE.Mesh(
            new THREE.PlaneGeometry(tw * (0.35 + rand() * 0.45), 0.14),
            rand() > 0.35 ? winGold : winCyan,
          );
          strip.position.set(tx + (rand() - 0.5) * tw * 0.2, -2 + r * 0.72, tz + td / 2 + 0.03);
          skyGrp.add(strip);
        }
      }
    }
    floorGroup.add(skyGrp);
  }

  function buildWeather(style, isDay) {
    if (weatherParticles) { fxGroup.remove(weatherParticles); weatherParticles.geometry.dispose(); weatherParticles.material.dispose(); weatherParticles = null; }
    const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
    const weather = controller.weather();
    const isSnow = !isDay && weather === 'snow';
    const isRain = !isDay && weather !== 'clear' && !isSnow;

    const count = isSnow ? 240 : isRain ? 180 : 90;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = Math.random() * (COLS + 4) - 2;
      pos[i * 3 + 1] = Math.random() * 6 + 0.4;
      pos[i * 3 + 2] = th.outdoor ? (Math.random() * ROWS) : (isRain ? (-0.2 - Math.random() * 2.6) : (Math.random() * ROWS));
      vel[i] = isSnow ? (0.8 + Math.random() * 0.8) : isRain ? (5.5 + Math.random() * 4.5) : (0.18 + Math.random() * 0.25);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: isSnow ? 0xeef5ff : isRain ? 0x9cd8ff : (isDay ? 0xfff0d4 : th.accent),
      size: isSnow ? 0.14 : isRain ? 0.11 : 0.08,
      transparent: true,
      opacity: isSnow ? 0.78 : isRain ? 0.45 : 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    weatherParticles = new THREE.Points(geo, mat);
    weatherParticles.userData = { vel, mode: isSnow ? 'snow' : isRain ? 'rain' : 'dust', outdoor: !!th.outdoor };
    fxGroup.add(weatherParticles);
  }

  function loadFloor(id, arriveKey) {
    unfocus(true);
    clearGroup(floorGroup);
    clearGroup(objHitGroup);
    clearGroup(npcGroup);
    clearGroup(fxGroup);
    clearGroup(footstepGroup);
    activeFootsteps.length = 0;
    walkBlend = 0;
    clearScanVisuals();
    arLayer.innerHTML = '';
    arTags = [];
    npcs = [];
    cams = [];
    animatedProps = [];
    flickerLights = [];
    weatherParticles = null;
    waterMesh = null;
    moving = false;
    walking = false;
    armed = null;
    cancelRoute();
    hoverRing.visible = false;

    const f = controller.floors()[id];
    floor = f;
    floorId = id;
    day = controller.light() === 'day' && !INDOOR.has(f.style);
    look = controller.playerLook();

    const th = ROOM_THEMES[f.style] || ROOM_THEMES.f38;
    const bgHex = day ? 0x263854 : th.fog;
    scene.background.setHex(bgHex);
    scene.fog.color.setHex(bgHex);
    scene.fog.density = day ? 0.004 : 0.008;

    hemiLight.color.setHex(day ? 0xf2f7ff : th.amb);
    hemiLight.groundColor.setHex(day ? 0x5c6e8a : 0x2b364d);
    hemiLight.intensity = day ? 1.95 : th.ambI;
    dirLight.color.setHex(day ? 0xfff6e5 : th.dir);
    dirLight.intensity = day ? 1.65 : th.dirI;
    rimLight.color.setHex(th.accent);
    rimLight.intensity = day ? 0.38 : 0.65;

    buildSkyline(f.style, day);

    // ベース床（シームレスPBRテクスチャを繰り返す一枚大床）＋漆黒の建築ジオラマ台座＆金属トリム
    const flMat = floorMaterial(f.style);
    flMat.map.repeat.set(COLS / 2, ROWS / 2);
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, ROWS), flMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(COLS / 2, 0, ROWS / 2);
    floorGroup.add(floorMesh);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(COLS + 0.5, 0.9, ROWS + 0.5),
      new THREE.MeshStandardMaterial({ color: 0x070b14, roughness: 0.85, metalness: 0.25 }),
    );
    plinth.position.set(COLS / 2, -0.46, ROWS / 2);
    floorGroup.add(plinth);
    const rimEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(COLS + 0.52, 0.04, ROWS + 0.52)),
      new THREE.LineBasicMaterial({ color: th.accent, transparent: true, opacity: 0.32 }),
    );
    rimEdge.position.set(COLS / 2, -0.01, ROWS / 2);
    floorGroup.add(rimEdge);

    // 調べられる3Dオブジェクト用の精密レイキャスト当たり判定＆重要目標ダイヤマーカー
    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const S0 = controller.state();
    for (const o of (f.objects || [])) {
      if (o.when && !o.when(S0)) continue;
      const ow = o.w || 1, oh = o.h || 1;
      const box = new THREE.Mesh(new THREE.BoxGeometry(ow, 1.85, oh), hitMat);
      box.position.set(o.x + ow / 2, 0.92, o.y + oh / 2);
      box.userData = { obj: o };
      objHitGroup.add(box);
      if (controller.cost({ kind: 'object', id: o.id, obj: o })) {
        const dia = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.14, 0),
          new THREE.MeshBasicMaterial({ color: 0xf3ae4e, transparent: true, opacity: 0.88 }),
        );
        dia.position.set(o.x + ow / 2, 1.92, o.y + oh / 2);
        floorGroup.add(dia);
        animatedProps.push({ kind: 'beacon', mesh: dia, baseY: 1.92, phase: o.x * 1.3 + o.y });
      }
    }

    // 建築マテリアル群（一目で家具と用途が分かる明度差・質感コントラスト）
    const wallMat = new THREE.MeshStandardMaterial({ map: wallPanelTex(f.style), roughness: 0.68, metalness: 0.08 });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: th.cap, roughness: 0.8, metalness: 0.15 });
    const trimMat = new THREE.MeshStandardMaterial({ color: th.trim, roughness: 0.28, metalness: 0.72 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x9ce2ff, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.6 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x45546e, roughness: 0.36, metalness: 0.58 });
    const elevDoorMat = new THREE.MeshStandardMaterial({ color: 0xb89a64, roughness: 0.28, metalness: 0.74 });
    const woodMat = new THREE.MeshStandardMaterial({ color: f.style === 'bj' || f.style === 'ww' ? 0x7c4e36 : 0x6b4c3b, roughness: 0.42, metalness: 0.14 });
    const deskTopMat = new THREE.MeshStandardMaterial({ color: 0x87674d, roughness: 0.42, metalness: 0.12 });
    const srvMat = new THREE.MeshStandardMaterial({ map: serverFrontTex(), emissive: 0x3895cc, emissiveMap: serverFrontTex(), emissiveIntensity: 1.25, roughness: 0.35, metalness: 0.45 });
    const monAccentHex = f.style === 'md' || f.style === 'hall' ? '#63f09c' : f.style === 'tn' ? '#ff6b5e' : '#5ce1ff';
    const monMat = new THREE.MeshBasicMaterial({ map: monitorScreenTex(monAccentHex) });
    const wbMat = new THREE.MeshStandardMaterial({ map: whiteboardTex(), roughness: 0.28, metalness: 0.05 });
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x526b91, roughness: 0.82, metalness: 0.04 });
    const plantMat = new THREE.MeshStandardMaterial({ color: 0x3d945c, roughness: 0.7, metalness: 0.02 });
    const potMat = new THREE.MeshStandardMaterial({ color: 0x79879e, roughness: 0.55, metalness: 0.12 });
    const rugMat = new THREE.MeshStandardMaterial({ color: f.style === 'bj' || f.style === 'gv' ? 0x8a3a4a : 0x455f8f, roughness: 0.88, metalness: 0.02 });
    const cableMat = new THREE.MeshBasicMaterial({ color: th.accent, transparent: true, opacity: 0.82 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xcfa272, roughness: 0.82, metalness: 0.02 });
    const labGlassMat = new THREE.MeshStandardMaterial({ color: 0x9cecff, transparent: true, opacity: 0.65, roughness: 0.12, metalness: 0.2, emissive: 0x2e82ab, emissiveIntensity: 0.65 });

    const rows = f.rows;
    const at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '#' : rows[y][x]);
    let pointLightCount = 0;
    const addPoint = (x, y, z, color, intensity, dist, flicker = false) => {
      if (pointLightCount >= 9) return null;
      pointLightCount++;
      const l = new THREE.PointLight(color, intensity * (day ? 0.45 : 1), dist, 1.8);
      l.position.set(x, y, z);
      floorGroup.add(l);
      if (flicker) flickerLights.push({ l, base: l.intensity, phase: x * 3.1 });
      return l;
    };

    // 空間のフロアタイル＆家具を立体構築
    let hasWater = false;
    let waterMinZ = ROWS, waterMaxZ = 0;

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = at(x, y);
        const cx = x + 0.5;
        const cz = y + 0.5;
        const isFrontRim = y === ROWS - 1;

        if (ch === '#') {
          const wh = isFrontRim ? 0.34 : 1.72;
          const wall = new THREE.Mesh(new THREE.BoxGeometry(1, wh, 1), wallMat);
          wall.position.set(cx, wh / 2, cz);
          floorGroup.add(wall);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.01, 0.06, 1.01), wallCapMat);
          cap.position.set(cx, wh + 0.03, cz);
          floorGroup.add(cap);
          continue;
        }
        if (ch === 'W') {
          // ガラスカーテンウォール＋アルミマリオン柱＋床への夜景反射光
          const sill = new THREE.Mesh(new THREE.BoxGeometry(1, 0.28, 0.22), darkMetal);
          sill.position.set(cx, 0.14, cz);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.48, 0.06), glassMat);
          pane.position.set(cx, 1.02, cz);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.78, 0.16), darkMetal);
          post.position.set(cx - 0.48, 0.89, cz);
          floorGroup.add(sill, pane, post);
          if (!day && x % 7 === 3 && y <= 2) {
            const glow = new THREE.Mesh(
              new THREE.PlaneGeometry(3.2, 2.4),
              new THREE.MeshBasicMaterial({ map: softGlowTex(), color: 0x3d7ab5, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }),
            );
            glow.rotation.x = -Math.PI / 2;
            glow.position.set(cx, 0.012, cz + 1.4);
            floorGroup.add(glow);
          }
          continue;
        }
        if (ch === 'E') {
          // エレベーター：輝くシャンパンゴールド扉＋温色ダウンライト
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1, 1.76, 0.96), wallMat);
          frame.position.set(cx, 0.88, cz);
          const door = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.46, 0.08), elevDoorMat);
          door.position.set(cx, 0.73, cz + 0.47);
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.09), new THREE.MeshBasicMaterial({ color: 0xffcf7a }));
          bar.position.set(cx, 1.56, cz + 0.48);
          floorGroup.add(frame, door, bar);
          if (at(x - 1, y) !== 'E') addPoint(cx + 0.5, 1.7, cz + 1.2, 0xffcf7a, 2.8, 8);
          continue;
        }
        if (ch === 'H' || ch === 'V' || ch === 'I' || ch === 'N' || ch === 'J' || ch === 'A') {
          const wh = isFrontRim ? 0.34 : 1.72;
          const wall = new THREE.Mesh(new THREE.BoxGeometry(1, wh, 1), wallMat);
          wall.position.set(cx, wh / 2, cz);
          floorGroup.add(wall);
          if (!isFrontRim) {
            if (ch === 'H') {
              const board = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 0.06), wbMat);
              board.position.set(cx, 1.04, cz + 0.52);
              floorGroup.add(board);
            } else if (ch === 'V' || ch === 'I') {
              const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.72, 0.08), darkMetal);
              bezel.position.set(cx, 1.06, cz + 0.52);
              const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.6), monMat);
              scr.position.set(cx, 1.06, cz + 0.57);
              floorGroup.add(bezel, scr);
              if (at(x - 1, y) !== ch) addPoint(cx + 0.5, 1.2, cz + 1.3, 0x4cc2ee, 1.8, 6.5);
            } else if (ch === 'N') {
              const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.84, 0.06), trimMat);
              frame.position.set(cx, 1.05, cz + 0.52);
              const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.7), new THREE.MeshBasicMaterial({ color: 0x162944 }));
              inner.position.set(cx, 1.05, cz + 0.56);
              floorGroup.add(frame, inner);
            } else if (ch === 'J') {
              // 手動切断スイッチボックス＆赤いアナログレバー
              const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.2), darkMetal);
              box.position.set(cx, 0.96, cz + 0.56);
              const lever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.1), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, roughness: 0.4 }));
              lever.position.set(cx + 0.16, 0.92, cz + 0.68);
              lever.rotation.x = 0.45;
              floorGroup.add(box, lever);
            } else if (ch === 'A') {
              const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.45, 14), darkMetal);
              pod.position.set(cx, 0.92, cz + 0.56);
              const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 20), new THREE.MeshBasicMaterial({ color: 0x4cc2ee }));
              ring.rotation.x = Math.PI / 2;
              ring.position.set(cx, 1.15, cz + 0.56);
              floorGroup.add(pod, ring);
            }
          }
          continue;
        }

        // 床デカール
        if (ch === 'r') {
          const rug = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.02, 1.0), rugMat);
          rug.position.set(cx, 0.01, cz);
          floorGroup.add(rug);
          continue;
        }
        if (ch === 'k') {
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 1.0), cableMat);
          cab.position.set(cx, 0.014, cz);
          floorGroup.add(cab);
          continue;
        }
        if (ch === 'p') {
          for (let k = 0; k < 2; k++) {
            const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.9 }));
            sheet.rotation.x = -Math.PI / 2;
            sheet.rotation.z = k * 1.1 + x;
            sheet.position.set(cx + (k ? 0.14 : -0.14), 0.015, cz + (k ? -0.1 : 0.12));
            floorGroup.add(sheet);
          }
          continue;
        }
        if (ch === 'w') {
          const pud = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), new THREE.MeshStandardMaterial({ color: 0x264463, roughness: 0.08, metalness: 0.75, transparent: true, opacity: 0.72 }));
          pud.rotation.x = -Math.PI / 2;
          pud.position.set(cx, 0.014, cz);
          floorGroup.add(pud);
          continue;
        }
        if (ch === '~') {
          hasWater = true;
          waterMinZ = Math.min(waterMinZ, y);
          waterMaxZ = Math.max(waterMaxZ, y + 1);
          continue;
        }

        // 立体3D家具群
        if (ch === 'T') {
          // AIコア端末：漆黒台座＋浮遊回転する3Dホログラム・ジャイロリング＆結晶コア
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.76), darkMetal);
          base.position.set(cx, 0.44, cz);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.05, 0.78), new THREE.MeshBasicMaterial({ color: 0x4cc2ee }));
          trim.position.set(cx, 0.88, cz);
          floorGroup.add(base, trim);
          if (at(x - 1, y) !== 'T') {
            const span = at(x + 1, y) === 'T' ? 0.5 : 0;
            const holo = new THREE.Group();
            holo.position.set(cx + span, 1.48, cz);
            const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 10, 32), new THREE.MeshBasicMaterial({ color: 0x4cc2ee, transparent: true, opacity: 0.88 }));
            const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.016, 10, 28), new THREE.MeshBasicMaterial({ color: 0x9ce8ff, transparent: true, opacity: 0.72 }));
            r2.rotation.x = Math.PI / 3;
            const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xc2f5ff, wireframe: true }));
            holo.add(r1, r2, core);
            floorGroup.add(holo);
            const pl = addPoint(cx + span, 1.6, cz, 0x4cc2ee, 3.8, 9.5);
            animatedProps.push({ kind: 'holo', holo, r1, r2, core, pl });
          }
        } else if (ch === 'S') {
          const rack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.68, 0.84), [darkMetal, darkMetal, darkMetal, darkMetal, srvMat, darkMetal]);
          rack.position.set(cx, 0.84, cz);
          floorGroup.add(rack);
        } else if (ch === 'D') {
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.74), deskTopMat);
          top.position.set(cx, 0.68, cz);
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.66, 0.6), darkMetal);
          leg.position.set(cx, 0.33, cz);
          const mon = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.04), [darkMetal, darkMetal, darkMetal, darkMetal, monMat, darkMetal]);
          mon.position.set(cx, 0.94, cz - 0.14);
          mon.rotation.x = 0.08;
          floorGroup.add(top, leg, mon);
        } else if (ch === 'G') {
          const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 1.0), woodMat);
          tbl.position.set(cx, 0.68, cz);
          const ped = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.64, 0.74), darkMetal);
          ped.position.set(cx, 0.32, cz);
          floorGroup.add(tbl, ped);
          if (at(x - 1, y) === 'G' && at(x + 1, y) === 'G' && at(x, y - 1) === 'G' && at(x, y + 1) === 'G') {
            const inlay = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ color: th.accent, transparent: true, opacity: 0.28 }));
            inlay.rotation.x = -Math.PI / 2;
            inlay.position.set(cx, 0.74, cz);
            floorGroup.add(inlay);
          }
        } else if (ch === 'B') {
          const bench = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.76, 0.8), darkMetal);
          bench.position.set(cx, 0.38, cz);
          const top = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.82), new THREE.MeshStandardMaterial({ color: 0xc5d2e3, roughness: 0.25, metalness: 0.3 }));
          top.position.set(cx, 0.79, cz);
          const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 10), labGlassMat);
          vial.position.set(cx + 0.15, 0.98, cz);
          floorGroup.add(bench, top, vial);
        } else if (ch === 'P') {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), potMat);
          pot.position.set(cx, 0.21, cz);
          const bush1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), plantMat);
          bush1.position.set(cx, 0.68, cz);
          const bush2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), plantMat);
          bush2.position.set(cx + 0.1, 0.92, cz - 0.06);
          floorGroup.add(pot, bush1, bush2);
        } else if (ch === '=') {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 0.76), sofaMat);
          seat.position.set(cx, 0.19, cz + 0.06);
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 0.2), sofaMat);
          back.position.set(cx, 0.56, cz - 0.24);
          floorGroup.add(seat, back);
        } else if (ch === 'C') {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.48), sofaMat);
          seat.position.set(cx, 0.44, cz);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.42, 8), darkMetal);
          stem.position.set(cx, 0.21, cz);
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.08), sofaMat);
          back.position.set(cx, 0.68, cz - 0.2);
          floorGroup.add(seat, stem, back);
        } else if (ch === 'R') {
          const cnt = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.96, 0.8), woodMat);
          cnt.position.set(cx, 0.48, cz);
          const lip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.84), trimMat);
          lip.position.set(cx, 0.97, cz);
          floorGroup.add(cnt, lip);
        } else if (ch === 'K') {
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.72, 0.74), darkMetal);
          cab.position.set(cx, 0.36, cz);
          const mach = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.38), new THREE.MeshStandardMaterial({ color: 0x3b4556, roughness: 0.3, metalness: 0.6 }));
          mach.position.set(cx, 0.91, cz);
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.05), new THREE.MeshBasicMaterial({ color: 0xf3ae4e }));
          led.position.set(cx, 0.96, cz + 0.19);
          floorGroup.add(cab, mach, led);
        } else if (ch === 'F') {
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.46), new THREE.MeshStandardMaterial({ color: 0xd0d8e6, roughness: 0.4 }));
          body.position.set(cx, 0.41, cz);
          const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 12), labGlassMat);
          jug.position.set(cx, 1.04, cz);
          floorGroup.add(body, jug);
        } else if (ch === 'M') {
          const pr = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.74, 0.66), new THREE.MeshStandardMaterial({ color: 0x2e3748, roughness: 0.45 }));
          pr.position.set(cx, 0.37, cz);
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0x59db8e }));
          led.position.set(cx + 0.2, 0.64, cz + 0.34);
          floorGroup.add(pr, led);
        } else if (ch === 'L') {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.56, 0.66), woodMat);
          shelf.position.set(cx, 0.78, cz);
          floorGroup.add(shelf);
        } else if (ch === 'Q') {
          const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.56), boxMat);
          b1.position.set(cx - 0.1, 0.23, cz + 0.08);
          const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.38, 0.44), boxMat);
          b2.position.set(cx + 0.14, 0.64, cz - 0.06);
          b2.rotation.y = 0.28;
          floorGroup.add(b1, b2);
        } else if (ch === 'U') {
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.52, 10), darkMetal);
          st.position.set(cx, 0.26, cz);
          floorGroup.add(st);
        } else if (ch === 'X') {
          const portal = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.92), new THREE.MeshBasicMaterial({ color: th.accent, transparent: true, opacity: 0.42 }));
          portal.position.set(cx, 0.04, cz);
          floorGroup.add(portal);
        } else if (ch === 'Y') {
          for (let s = 0; s < 4; s++) {
            const step = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18 + s * 0.16, 0.24), darkMetal);
            step.position.set(cx, (0.18 + s * 0.16) / 2, cz - 0.36 + s * 0.24);
            floorGroup.add(step);
          }
        } else if (ch === 'O') {
          const deck = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.42, 1.0), darkMetal);
          deck.position.set(cx, 0.21, cz);
          const edge = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: 0x59db8e }));
          edge.position.set(cx, 0.43, cz + 0.48);
          floorGroup.add(deck, edge);
        }
      }
    }

    // ジュネーブ湖のゆらめく水面
    if (hasWater) {
      const wDepth = Math.max(1, waterMaxZ - waterMinZ);
      const wMat = new THREE.MeshStandardMaterial({ color: 0x16446b, roughness: 0.12, metalness: 0.82, emissive: 0x0a223a, emissiveIntensity: 0.5 });
      waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, wDepth, 24, 6), wMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(COLS / 2, 0.04, waterMinZ + wDepth / 2);
      floorGroup.add(waterMesh);
    }

    // 部屋全体のムード・ダウンライト（旧館地下は裸電球が微かにちらつく）
    const midY = 3.2;
    addPoint(COLS * 0.25, midY, ROWS * 0.45, th.accent, th.flicker ? 2.6 : 1.6, 15, !!th.flicker);
    addPoint(COLS * 0.75, midY, ROWS * 0.45, th.accent, th.flicker ? 2.4 : 1.5, 15, !!th.flicker);
    if (f.style === 'hall') addPoint(COLS * 0.5, 4.2, 3.2, 0x7ef5b5, 3.8, 16);

    // 監視カメラと3D回転レーザー視界コーン
    const S = controller.state();
    for (const c of (S && S.f && S.f.noCams ? [] : (f.cams || []))) {
      const cx = c.x + 0.5;
      const cz = c.y + 0.22;
      const mount = new THREE.Group();
      mount.position.set(cx, 1.55, cz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.18), darkMetal);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0x080c14, metalness: 0.9, roughness: 0.1 }));
      lens.rotation.z = Math.PI / 2;
      lens.position.x = 0.16;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf06256 }));
      led.position.set(0.08, 0.08, 0);
      mount.add(body, lens, led);
      floorGroup.add(mount);

      const cone = buildVisionCone(CONE_LEN_TILES, CONE_HALF, 0xf06256);
      cone.position.set(cx, 0.05, cz);
      fxGroup.add(cone);
      cams.push({ x: cx, z: cz, rot: Math.PI / 2, mount, led, cone, seeing: false });
    }

    // プレイヤー3Dフィギュアを生成・配置
    if (player) { scene.remove(player); }
    player = buildCharacter3D(look, true);
    scene.add(player);

    const a = f.arrive[arriveKey] || f.arrive.elevator || Object.values(f.arrive)[0];
    cell = { x: a.x, y: a.y };
    from = { x: a.x, y: a.y };
    dir = a.dir || 'down';
    playerPos.set(cell.x + 0.5, 0, cell.y + 0.5);
    playerYaw = DIR_YAW[dir] ?? 0;
    player.position.copy(playerPos);
    player.rotation.y = playerYaw;
    player.visible = true;

    refreshNpcs();
    buildWeather(f.style, day);
    updateNight();
    snapCameraToPlayer();
    refreshPrompt();
  }

  function updateNight() {
    const S = controller.state();
    if (!S || !floor) return;
    const th = ROOM_THEMES[floor.style] || ROOM_THEMES.f38;
    if (day) { renderer.toneMappingExposure = 1.46; return; }
    const t = THREE.MathUtils.clamp((S.clock - 21 * 60) / (5 * 60), 0, 1);
    renderer.toneMappingExposure = 1.4 - 0.14 * t;
    hemiLight.intensity = th.ambI * (1 - 0.16 * t);
  }

  function refreshNpcs() {
    clearGroup(npcGroup);
    npcs = [];
    if (!floor) return;
    const S = controller.state();
    for (const n of (floor.npcs || [])) {
      if (n.when && !n.when(S)) continue;
      const mesh = buildCharacter3D(n.look, false);
      mesh.position.set(n.x + 0.5, 0, n.y + 0.5);
      mesh.rotation.y = DIR_YAW[n.dir] ?? 0;
      npcGroup.add(mesh);
      const npc = {
        ...n,
        mesh,
        pos: mesh.position,
        yaw: mesh.rotation.y,
        phase: (n.x * 1.7 + n.y * 2.3),
        cone: null,
        coneRot: DIR_ANGLE[n.dir] ?? Math.PI / 2,
      };
      if (n.patrol) Object.assign(npc, { pi: 1, wait: 0, moving: false, moveT: 0, fromX: n.x, fromY: n.y, step: 0 });
      if (n.eyes) {
        npc.cone = buildVisionCone((n.eyes.len || 128) / 32, n.eyes.half || 0.32, 0xf3ae4e);
        npc.cone.position.set(n.x + 0.5, 0.05, n.y + 0.5);
        fxGroup.add(npc.cone);
      }
      npcs.push(npc);
    }
    rebuildArTags();
  }

  /* ---------- デトロイト式3D視覚スキャン＆フローティングARポートレートタグ ---------- */

  function clearScanVisuals() {
    for (const b of scanBeacons) {
      scanGroup.remove(b);
      b.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
    }
    scanBeacons = [];
    scanGroup.visible = false;
  }

  function makeArEl(html, cls) {
    const d = document.createElement('div');
    d.className = 'w3d-tag ' + cls;
    d.innerHTML = html;
    arLayer.append(d);
    return d;
  }

  function rebuildArTags() {
    arLayer.innerHTML = '';
    arTags = [];
    if (!floor) return;
    const S = controller.state();

    // 常時：重要NPCの近くに立つかスキャン中に浮き上がる35mm顔写真付きARネームプレート
    for (const n of npcs) {
      if (!controller.interactive({ kind: 'npc', id: n.id, npc: n })) continue;
      const tr = controller.traceTag ? controller.traceTag(n.id) : null;
      const cost = controller.cost({ kind: 'npc', id: n.id, npc: n });
      const nm = (controller.labelOf && controller.labelOf(n.id)) || n.label || '';
      const faceHtml = PAINTED_LOOKS.has(n.look)
        ? `<img class="w3d-av" src="./art/face-${n.look}.webp" alt="">`
        : '';
      const badge = tr === 'ready' ? '<span class="w3d-pill is-gold">★ 照合反応</span>'
        : tr === 'trace' ? '<span class="w3d-pill is-cyan">◈ 痕跡反応</span>'
        : cost ? `<span class="w3d-pill is-amber">${cost}分</span>` : '';
      const elTag = makeArEl(`${faceHtml}<span class="w3d-tag-txt"><b>${esc(nm)}</b>${badge}</span>`, 'is-npc' + (tr ? ` is-${tr}` : ''));
      arTags.push({ kind: 'npc', ref: n, el: elTag, tr, cost, offsetY: 1.78, alwaysNear: true });
    }

    // 近距離で浮き上がる調べられる3Dオブジェクトの案内ラベル（何が置いてあるか一目で分かる）
    for (const o of (floor.objects || [])) {
      if (o.when && !o.when(S)) continue;
      if (!controller.interactive({ kind: 'object', id: o.id, obj: o })) continue;
      const tr = controller.traceTag ? controller.traceTag(o.id) : null;
      const cost = controller.cost({ kind: 'object', id: o.id, obj: o });
      const nm = (controller.labelOf && controller.labelOf(o.id)) || '';
      if (!nm && !tr && !cost) continue;
      const cx = o.x + (o.w || 1) / 2;
      const cz = o.y + (o.h || 1) / 2;
      const pill = tr === 'ready' ? '<span class="w3d-pill is-gold">★ 照合</span>'
        : tr === 'trace' ? '<span class="w3d-pill is-cyan">◈ 痕跡</span>'
        : cost ? `<span class="w3d-pill is-amber">${cost}分</span>` : '';
      const elTag = makeArEl(`<span class="w3d-tag-txt"><b>${esc(nm)}</b>${pill}</span>`, 'is-obj' + (tr ? ` is-${tr}` : ''));
      arTags.push({ kind: 'obj', x: cx, z: cz, el: elTag, offsetY: 1.55, alwaysNear: true, nearDist: cost ? 7.0 : 4.2 });
    }

    // スキャン時：オブジェクト側の3Dホログラム柱
    clearScanVisuals();
    if (!scanOn) return;
    scanGroup.visible = true;
    scanPulseT = 0;

    const addBeacon = (cx, cz, bw, bd, colHex) => {
      const grp = new THREE.Group();
      grp.position.set(cx, 0, cz);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(bw, bd) * 0.42, Math.max(bw, bd) * 0.5, 24),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.24, 2.2, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
      );
      pillar.position.y = 1.1;
      grp.add(ring, pillar);
      scanGroup.add(grp);
      scanBeacons.push(grp);
    };

    for (const o of (floor.objects || [])) {
      if (o.when && !o.when(S)) continue;
      if (!controller.interactive({ kind: 'object', id: o.id, obj: o })) continue;
      const tr = controller.traceTag ? controller.traceTag(o.id) : null;
      const cost = controller.cost({ kind: 'object', id: o.id, obj: o });
      const cx = o.x + (o.w || 1) / 2;
      const cz = o.y + (o.h || 1) / 2;
      const colHex = tr === 'ready' ? 0xffd37a : tr === 'trace' ? 0x4cc2ee : cost ? 0xf3ae4e : 0x7bc2dd;
      addBeacon(cx, cz, o.w || 1, o.h || 1, colHex);
    }
    for (const n of npcs) {
      if (!controller.interactive({ kind: 'npc', id: n.id, npc: n })) continue;
      const tr = controller.traceTag ? controller.traceTag(n.id) : null;
      const cost = controller.cost({ kind: 'npc', id: n.id, npc: n });
      const colHex = tr === 'ready' ? 0xffd37a : tr === 'trace' ? 0x4cc2ee : cost ? 0xf3ae4e : 0x7bc2dd;
      addBeacon(n.pos.x, n.pos.z, 1, 1, colHex);
    }
  }

  function setScan(on, silent = false) {
    const next = !!on && !paused && !!floor;
    if (scanOn === next && !next) return false;
    scanOn = next;
    document.body.classList.toggle('is-scanning', next);
    if (floor) {
      const th = ROOM_THEMES[floor.style] || ROOM_THEMES.f38;
      scene.fog.color.setHex(next ? 0x051a2e : (day ? 0x1e2c42 : th.fog));
      hemiLight.color.setHex(next ? 0x58ccf2 : (day ? 0xe8f3ff : th.amb));
    }
    if (!next) {
      clearScanVisuals();
      rebuildArTags();
      return false;
    }
    if (!silent) sfx('scan');
    rebuildArTags();
    return true;
  }

  /* ---------- グリッド・BFS・操作（MapScene 完全互換） ---------- */

  const tileAt = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS || !floor ? '#' : floor.rows[y][x]);
  const npcAt = (x, y) => npcs.find(n => n.x === x && n.y === y) || null;
  const objectAt = (x, y) => {
    if (!floor) return null;
    const S = controller.state();
    return floor.objects.find(o => (!o.when || o.when(S)) && x >= o.x && x < o.x + (o.w || 1) && y >= o.y && y < o.y + (o.h || 1)) || null;
  };
  const blocked = (x, y) => SOLID.has(tileAt(x, y)) || !!npcAt(x, y);

  function lookAt(d) {
    const [dx, dy] = DIRS[d];
    const x = cell.x + dx, y = cell.y + dy;
    const npc = npcAt(x, y);
    if (npc) return { kind: 'npc', id: npc.id, npc };
    const obj = objectAt(x, y);
    if (obj) return { kind: 'object', id: obj.id, obj };
    return null;
  }

  function target(frontOnly = false) {
    const t = lookAt(dir);
    if (t || frontOnly) return t;
    for (const kind of ['npc', 'object']) {
      for (const d of ['down', 'left', 'right', 'up']) {
        if (d === dir) continue;
        const s = lookAt(d);
        if (s && s.kind === kind && controller.interactive(s)) return { ...s, turn: d };
      }
    }
    return null;
  }

  function refreshPrompt() {
    if (paused) return;
    controller.prompt(target());
  }

  function tryInteract() {
    const t = target();
    if (!t) return false;
    if (t.turn) { dir = t.turn; playerYaw = DIR_YAW[dir]; }
    interactWith(t);
    return true;
  }

  function interactWith(t) {
    cancelRoute();
    armed = null;
    if (t.npc) {
      t.npc.dir = OPPOSITE[dir];
      t.npc.yaw = DIR_YAW[t.npc.dir];
    }
    controller.interact(t);
  }

  function targetAtCell(x, y) {
    const npc = npcAt(x, y) || npcAt(x, y + 1);
    if (npc) return { kind: 'npc', id: npc.id, npc };
    const obj = objectAt(x, y);
    if (obj) return { kind: 'object', id: obj.id, obj };
    return null;
  }

  function footprint(goal) {
    if (goal.npc) return [[goal.npc.x, goal.npc.y]];
    const o = goal.obj, out = [];
    for (let y = o.y; y < o.y + (o.h || 1); y++) for (let x = o.x; x < o.x + (o.w || 1); x++) out.push([x, y]);
    return out;
  }

  function adjacentDir(goal) {
    for (const [x, y] of footprint(goal)) {
      const dx = x - cell.x, dy = y - cell.y;
      if (Math.abs(dx) + Math.abs(dy) !== 1) continue;
      return dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
    }
    return null;
  }

  function standCells(goal) {
    const fp = footprint(goal);
    const inFp = (x, y) => fp.some(([a, b]) => a === x && b === y);
    const out = [];
    for (const [x, y] of fp) for (const [dx, dy] of NEI) {
      const nx = x + dx, ny = y + dy;
      if (!inFp(nx, ny) && !out.some(([a, b]) => a === nx && b === ny)) out.push([nx, ny]);
    }
    return out;
  }

  function bfs() {
    const N = COLS * ROWS;
    const dist = new Int16Array(N).fill(-1), prev = new Int16Array(N).fill(-1);
    const s = cell.y * COLS + cell.x;
    dist[s] = 0;
    const q = [s];
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % COLS, y = (c / COLS) | 0;
      for (const [dx, dy] of NEI) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const n = ny * COLS + nx;
        if (dist[n] >= 0 || blocked(nx, ny)) continue;
        dist[n] = dist[c] + 1;
        prev[n] = c;
        q.push(n);
      }
    }
    return { dist, prev };
  }

  function trace({ prev }, end) {
    const s = cell.y * COLS + cell.x, out = [];
    for (let c = end; c !== s && c >= 0; c = prev[c]) out.push([c % COLS, (c / COLS) | 0]);
    return out.reverse();
  }

  function pathTo(cells) {
    const g = bfs();
    let best = -1;
    for (const [x, y] of cells) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const n = y * COLS + x;
      if (g.dist[n] >= 0 && (best < 0 || g.dist[n] < g.dist[best])) best = n;
    }
    return best < 0 ? null : trace(g, best);
  }

  function pathNear(tx, ty) {
    const g = bfs();
    let best = -1, bestScore = Infinity;
    for (let n = 0; n < COLS * ROWS; n++) {
      if (g.dist[n] < 0) continue;
      const m = Math.abs((n % COLS) - tx) + Math.abs(((n / COLS) | 0) - ty);
      if (m > 3) continue;
      const score = m * 1000 + g.dist[n];
      if (score < bestScore) { bestScore = score; best = n; }
    }
    return best < 0 ? null : trace(g, best);
  }

  function showMarker(goal, targetCell) {
    if (goal) {
      const cx = goal.npc ? goal.npc.x + 0.5 : goal.obj.x + (goal.obj.w || 1) / 2;
      const cz = goal.npc ? goal.npc.y + 0.5 : goal.obj.y + (goal.obj.h || 1) / 2;
      markerGroup.position.set(cx, 0, cz);
      markerRing.material.color.setHex(0xf3ae4e);
      markerGroup.scale.setScalar(goal.npc ? 1.3 : Math.max(goal.obj.w || 1, goal.obj.h || 1) * 0.9);
    } else if (targetCell) {
      markerGroup.position.set(targetCell[0] + 0.5, 0, targetCell[1] + 0.5);
      markerRing.material.color.setHex(0x4cc2ee);
      markerGroup.scale.setScalar(1);
    }
    markerGroup.visible = true;
  }

  function rebuildRouteTrail() {
    clearGroup(routeTrailGroup);
    if (!route || !route.cells.length) return;
    const col = route.goal ? 0xf3ae4e : 0x5ce1ff;
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, depthWrite: false });
    const geo = new THREE.CircleGeometry(0.1, 12);
    geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < route.cells.length; i++) {
      const [rx, ry] = route.cells[i];
      const dot = new THREE.Mesh(geo, mat);
      dot.position.set(rx + 0.5, 0.032, ry + 0.5);
      routeTrailGroup.add(dot);
    }
  }

  function spawnFootstep(x, z, side) {
    if (REDUCE) return;
    const col = POV_COLORS[look] || 0xf3ae4e;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.14, 18),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    const off = side * 0.14;
    ring.position.set(x + Math.cos(playerYaw) * off, 0.022, z - Math.sin(playerYaw) * off);
    footstepGroup.add(ring);
    activeFootsteps.push({ mesh: ring, age: 0 });
  }

  function cancelRoute() {
    route = null;
    markerGroup.visible = false;
    clearGroup(routeTrailGroup);
  }

  function screenToCell(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    // まずNPCの3D胴体、次に調べられる3D家具・壁面プロップへの精密レイキャスト判定
    if (npcGroup.children.length) {
      const hits = raycaster.intersectObjects(npcGroup.children, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj.parent && obj.parent !== npcGroup) obj = obj.parent;
        const npc = npcs.find(n => n.mesh === obj);
        if (npc) return { tx: npc.x, ty: npc.y, directNpc: npc, directObj: null };
      }
    }
    if (objHitGroup.children.length) {
      const ohits = raycaster.intersectObjects(objHitGroup.children, false);
      if (ohits.length && ohits[0].object.userData && ohits[0].object.userData.obj) {
        const o = ohits[0].object.userData.obj;
        return { tx: o.x, ty: o.y, directNpc: null, directObj: o };
      }
    }
    if (!raycaster.ray.intersectPlane(floorPlane, tapPt)) return null;
    return { tx: Math.floor(tapPt.x), ty: Math.floor(tapPt.z), directNpc: null, directObj: null };
  }

  function tapAt(clientX, clientY) {
    const hit = screenToCell(clientX, clientY);
    if (!hit) return;
    const { tx, ty, directNpc, directObj } = hit;
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return;
    const t = directNpc
      ? { kind: 'npc', id: directNpc.id, npc: directNpc }
      : directObj
        ? { kind: 'object', id: directObj.id, obj: directObj }
        : targetAtCell(tx, ty);
    if (t && controller.interactive(t)) {
      const path = pathTo(standCells(t));
      if (path) {
        route = { cells: path, goal: t, tries: 0 };
        if (path.length) showMarker(t, null);
        rebuildRouteTrail();
        return;
      }
    }
    if (tx === cell.x && ty === cell.y) return;
    const path = pathNear(tx, ty);
    if (path && path.length) {
      route = { cells: path, goal: null, tries: 0 };
      showMarker(null, path[path.length - 1]);
      rebuildRouteTrail();
    }
  }

  // ポインター／タッチ操作（タップ移動＆ドラッグスティック）
  function releasePress() {
    press = null;
    stick = null;
    if (controller.stick) controller.stick.hide();
  }

  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', e => {
    if (press || e.button === 2) return;
    if (controller.uiBlocked()) return;
    if (controller.talking()) { controller.tapDialogue(); return; }
    if (paused || performance.now() - resumeAt < 150) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
    try { dom.setPointerCapture(e.pointerId); } catch (_) {}
  });
  dom.addEventListener('pointermove', e => {
    if (!press) {
      if (e.pointerType === 'touch' || paused || controller.uiBlocked() || controller.talking() || !floor) {
        hoverRing.visible = false;
        dom.style.cursor = 'default';
        return;
      }
      const hit = screenToCell(e.clientX, e.clientY);
      const t = hit ? (hit.directNpc ? { kind: 'npc', id: hit.directNpc.id, npc: hit.directNpc } : hit.directObj ? { kind: 'object', id: hit.directObj.id, obj: hit.directObj } : targetAtCell(hit.tx, hit.ty)) : null;
      if (t && controller.interactive(t)) {
        const cx = t.npc ? t.npc.pos.x : t.obj.x + (t.obj.w || 1) / 2;
        const cz = t.npc ? t.npc.pos.z : t.obj.y + (t.obj.h || 1) / 2;
        hoverRing.position.set(cx, 0.04, cz);
        hoverRing.visible = true;
        dom.style.cursor = 'pointer';
      } else {
        hoverRing.visible = false;
        dom.style.cursor = 'default';
      }
      return;
    }
    if (e.pointerId !== press.id) return;
    const dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (!press.drag) {
      if (Math.hypot(dx, dy) < DRAG_START) return;
      press.drag = true;
      cancelRoute();
      hoverRing.visible = false;
      controller.stick.show(press.x, press.y);
    }
    const m = Math.hypot(dx, dy), k = m > STICK_R ? STICK_R / m : 1;
    stick = { x: dx, y: dy };
    controller.stick.move(dx * k, dy * k);
  });
  const onPointerUp = (e, outside = false) => {
    if (!press || e.pointerId !== press.id) return;
    const pr = press;
    releasePress();
    if (pr.drag || outside) return;
    if (paused || controller.uiBlocked() || controller.talking()) return;
    tapAt(e.clientX, e.clientY);
  };
  dom.addEventListener('pointerup', e => onPointerUp(e, false));
  dom.addEventListener('pointercancel', e => onPointerUp(e, true));

  function heldDirs() {
    const out = [];
    if (controller.touch.dir) out.push({ d: controller.touch.dir, t: Infinity });
    for (const [code, t] of heldKeyMap.entries()) {
      if (t >= resumeAt) out.push({ d: KEY_TO_DIR[code], t });
    }
    out.sort((a, b) => b.t - a.t);
    return [...new Set(out.map(o => o.d))];
  }

  function steer(major, minor, ratio) {
    let order = [major];
    if (minor && ratio >= DIAG) {
      diagAcc += ratio / (1 + ratio);
      if (diagAcc >= 1) { diagAcc -= 1; order = [minor, major]; } else order = [major, minor];
    } else {
      diagAcc = 0;
      if (minor && ratio >= 0.2) order = [major, minor];
    }
    for (const d of order) {
      const [dx, dy] = DIRS[d];
      if (!blocked(cell.x + dx, cell.y + dy)) return { move: d, face: major };
    }
    return { move: null, face: major };
  }

  function decide() {
    if (stick) {
      const { x, y } = stick;
      if (Math.hypot(x, y) < STICK_DEAD) return null;
      if (route) cancelRoute();
      const ax = Math.abs(x), ay = Math.abs(y);
      const horiz = ax >= ay;
      const major = horiz ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
      const mv = horiz ? ay : ax;
      const minor = mv < 1 ? null : horiz ? (y > 0 ? 'down' : 'up') : (x > 0 ? 'right' : 'left');
      return steer(major, minor, mv / Math.max(ax, ay));
    }
    const held = heldDirs();
    if (held.length) {
      if (route) cancelRoute();
      const major = held[0];
      const minor = held.find(d => PERP[major].includes(d)) || null;
      return steer(major, minor, minor ? 1 : 0);
    }
    if (route) {
      if (!route.cells.length) return null;
      const [nx, ny] = route.cells[0];
      if (blocked(nx, ny)) {
        const again = route.tries++ < 4 && (route.goal ? pathTo(standCells(route.goal)) : pathNear(...route.cells[route.cells.length - 1]));
        if (again && again.length) { route.cells = again; return decide(); }
        cancelRoute();
        return null;
      }
      route.cells.shift();
      const d = nx > cell.x ? 'right' : nx < cell.x ? 'left' : ny > cell.y ? 'down' : 'up';
      return { move: d, face: d };
    }
    diagAcc = 0;
    return null;
  }

  function arrive() {
    const r = route;
    cancelRoute();
    if (!r || !r.goal) return;
    const d = adjacentDir(r.goal);
    if (!d) {
      const again = r.tries < 4 && pathTo(standCells(r.goal));
      if (again) { route = { cells: again, goal: r.goal, tries: r.tries + 1 }; }
      return;
    }
    dir = d;
    playerYaw = DIR_YAW[d];
    const t = target(true);
    if (!t || t.id !== r.goal.id) return;
    if (controller.cost(t) && armed !== t.id) {
      armed = t.id;
      walking = false;
      refreshPrompt();
      showMarker(t, null);
      sfx('open');
      return;
    }
    interactWith(t);
  }

  function startStep(move, face, carry) {
    armed = null;
    if (!route) markerGroup.visible = false;
    if (face) { dir = face; playerYaw = DIR_YAW[face]; }
    const [dx, dy] = DIRS[move];
    from = { x: cell.x, y: cell.y };
    cell = { x: cell.x + dx, y: cell.y + dy };
    moving = true;
    walking = true;
    stepT = carry;
    stepN++;
    spawnFootstep(from.x + 0.5, from.y + 0.5, stepN % 2 ? 1 : -1);
    if (route) rebuildRouteTrail();
    controller.prompt(null);
    sfx(HARD_FLOORS.has(floor.style) ? 'stepHard' : 'step');
  }

  /* ---------- パトロール＆監視カメラ視界判定 ---------- */

  function inSight(ox, oz, rot, px, pz, len = CONE_LEN_TILES, half = CONE_HALF) {
    const dx = px - ox, dz = pz - oz;
    const d = Math.hypot(dx, dz);
    if (d > len) return false;
    if (Math.abs(wrapAngle(Math.atan2(dz, dx) - rot)) > half) return false;
    for (let s = 0.35; s < d; s += 0.25) {
      const tx = Math.floor(ox + dx * s / d);
      const ty = Math.floor(oz + dz * s / d);
      if (WALLISH.has(tileAt(tx, ty))) return false;
    }
    return true;
  }

  function updatePatrols(now, dt) {
    for (const n of npcs) {
      if (!n.patrol) continue;
      if (n.moving) {
        n.moveT += dt / (PATROL_MS / 1000);
        const t = Math.min(1, n.moveT);
        n.pos.set(n.fromX + 0.5 + (n.x - n.fromX) * t, 0, n.fromY + 0.5 + (n.y - n.fromY) * t);
        if (t >= 1) n.moving = false;
        continue;
      }
      if (now < n.wait) continue;
      const [tx, ty] = n.patrol[n.pi];
      if (n.x === tx && n.y === ty) {
        n.pi = (n.pi + 1) % n.patrol.length;
        n.wait = now + 1400;
        const [ax, ay] = n.patrol[n.pi];
        n.dir = ax > n.x ? 'right' : ax < n.x ? 'left' : ay > n.y ? 'down' : 'up';
        n.yaw = DIR_YAW[n.dir];
        continue;
      }
      const dx = Math.sign(tx - n.x), dy = dx ? 0 : Math.sign(ty - n.y);
      const nx = n.x + dx, ny = n.y + dy;
      n.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
      n.yaw = DIR_YAW[n.dir];
      if ((cell.x === nx && cell.y === ny) || npcs.some(o => o !== n && o.x === nx && o.y === ny)) {
        n.wait = now + 300;
        continue;
      }
      n.fromX = n.x; n.fromY = n.y;
      n.x = nx; n.y = ny;
      n.moving = true; n.moveT = 0; n.step++;
    }
  }

  function updateCams(now, dt) {
    const S = controller.state();
    if (!S || !(cams.length || npcs.some(n => n.cone))) return;
    const tracking = S.aware >= 2;
    const watch = controller.watching();
    const live = watch && !paused && !controller.uiBlocked() && !controller.talking() && player && player.visible;
    let seen = false;

    for (const c of cams) {
      const goal = tracking
        ? Math.atan2(playerPos.z - c.z, playerPos.x - c.x)
        : Math.PI / 2 + Math.sin(now / 1500 + c.x * 1.3) * 0.72;
      c.rot = lerpAngle(c.rot, goal, 0.045);
      c.mount.rotation.y = -c.rot;
      c.cone.rotation.y = -c.rot;
      c.led.visible = Math.floor(now / 520 + c.x) % 2 === 0;
      c.seeing = live && inSight(c.x, c.z, c.rot, playerPos.x, playerPos.z);
      if (c.seeing) seen = true;
      const want = watch ? (c.seeing ? 0.36 : tracking ? 0.18 : 0.11) : (tracking ? 0.14 : 0.06);
      c.cone.material.opacity += (want - c.cone.material.opacity) * (c.seeing ? 0.25 : 0.06);
    }

    for (const n of npcs) {
      if (!n.cone) continue;
      const sway = n.moving ? 0.08 : (n.eyes.sweep ?? 0.35);
      const targetRot = (DIR_ANGLE[n.dir] ?? Math.PI / 2) + Math.sin(now / 1100 + n.id.length) * sway;
      n.coneRot = lerpAngle(n.coneRot, targetRot, 0.18);
      n.cone.position.set(n.pos.x, 0.05, n.pos.z);
      n.cone.rotation.y = -n.coneRot;
      n.seeing = live && inSight(n.pos.x, n.pos.z, n.coneRot, playerPos.x, playerPos.z, (n.eyes.len || 128) / 32, n.eyes.half || 0.32);
      if (n.seeing) seen = true;
      const want = watch ? (n.seeing ? 0.34 : 0.13) : 0.06;
      n.cone.material.opacity += (want - n.cone.material.opacity) * (n.seeing ? 0.25 : 0.06);
    }

    if (watch && live) controller.seen(Math.min(dt, 0.1), seen);
  }

  /* ---------- 毎フレーム60fpsアニメーション＆AR投影 ---------- */

  let lastFrame = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.08, (now - lastFrame) / 1000);
    lastFrame = now;
    const tSec = now * 0.001;

    if (floor) {
      updateCams(now, dt);
      if (!paused && !controller.uiBlocked() && !controller.talking()) updatePatrols(now, dt);

      // プレイヤー移動ロジック
      if (!paused && !controller.uiBlocked()) {
        let carry = 0;
        let finishedStep = false;
        if (moving) {
          stepT += (dt * 1000) / STEP_MS;
          if (stepT < 1) {
            playerPos.set(from.x + 0.5 + (cell.x - from.x) * stepT, 0, from.y + 0.5 + (cell.y - from.y) * stepT);
          } else {
            carry = Math.min(stepT - 1, 0.6);
            moving = false;
            finishedStep = true;
            playerPos.set(cell.x + 0.5, 0, cell.y + 0.5);
          }
        }
        if (!moving) {
          const touchAct = controller.touch.action;
          controller.touch.action = false;
          const doAct = actionQueued || touchAct;
          actionQueued = false;
          if (doAct && tryInteract()) {
            // handled
          } else {
            if (route && !route.cells.length) arrive();
            if (!paused) {
              const step = decide();
              if (step && step.move) {
                startStep(step.move, step.face, carry);
              } else {
                const turned = !!(step && step.face && step.face !== dir);
                if (turned) { dir = step.face; playerYaw = DIR_YAW[dir]; }
                if (walking || turned || finishedStep) {
                  walking = false;
                  refreshPrompt();
                }
              }
            }
          }
        }
      }

      // 3D人物アニメーション（はっきり視認できる大股ストライド・腕振り・前傾・肩のひねり・着地波紋）
      if (player) {
        player.position.copy(playerPos);
        playerLight.position.set(playerPos.x, 2.5, playerPos.z + 0.8);
        player.rotation.y = lerpAngle(player.rotation.y, playerYaw, 0.28);
        const u = player.userData;
        const isMovingNow = moving || walking;
        walkBlend += ((isMovingNow ? 1 : 0) - walkBlend) * Math.min(1, dt * 14);
        if (walkBlend > 0.02 && !REDUCE) {
          walkPhase += dt * 15.5;
          const sw = Math.sin(walkPhase);
          const cw = Math.cos(walkPhase);
          u.legL.rotation.x = sw * 0.88 * walkBlend;
          u.legR.rotation.x = -sw * 0.88 * walkBlend;
          u.armL.rotation.x = -sw * 0.78 * walkBlend;
          u.armR.rotation.x = sw * 0.78 * walkBlend;
          u.torsoGroup.rotation.y = sw * 0.2 * walkBlend;
          u.rig.rotation.x = 0.16 * walkBlend;
          u.rig.rotation.z = cw * 0.075 * walkBlend;
          u.rig.position.y = Math.abs(sw) * 0.13 * walkBlend;
        } else {
          u.legL.rotation.x *= 0.75; u.legR.rotation.x *= 0.75;
          u.armL.rotation.x *= 0.75; u.armR.rotation.x *= 0.75;
          u.torsoGroup.rotation.y *= 0.8;
          u.rig.rotation.x *= 0.8;
          u.rig.rotation.z *= 0.8;
          u.rig.position.y = REDUCE ? 0 : Math.sin(tSec * 2.2) * 0.018;
        }
        if (u.halo && !REDUCE) {
          const s = 1 + Math.sin(tSec * 3.1) * 0.08;
          u.halo.scale.set(s, s, 1);
        }
      }
      // 足音波紋リングの拡散＆フェード
      for (let i = activeFootsteps.length - 1; i >= 0; i--) {
        const fs = activeFootsteps[i];
        fs.age += dt;
        const p = fs.age / 0.42;
        if (p >= 1) {
          footstepGroup.remove(fs.mesh);
          fs.mesh.geometry.dispose();
          fs.mesh.material.dispose();
          activeFootsteps.splice(i, 1);
        } else {
          const sc = 1 + p * 2.8;
          fs.mesh.scale.set(sc, sc, 1);
          fs.mesh.material.opacity = (1 - p) * 0.62;
        }
      }
      for (const n of npcs) {
        n.mesh.rotation.y = lerpAngle(n.mesh.rotation.y, n.yaw, 0.2);
        const u = n.mesh.userData;
        if (n.moving && !REDUCE) {
          const sw = Math.sin(tSec * 10.5 + n.phase);
          u.legL.rotation.x = sw * 0.72; u.legR.rotation.x = -sw * 0.72;
          u.armL.rotation.x = -sw * 0.65; u.armR.rotation.x = sw * 0.65;
          u.torsoGroup.rotation.y = sw * 0.14;
          u.rig.rotation.x = 0.1;
          u.rig.position.y = Math.abs(sw) * 0.08;
        } else {
          u.legL.rotation.x *= 0.8; u.legR.rotation.x *= 0.8;
          u.armL.rotation.x *= 0.8; u.armR.rotation.x *= 0.8;
          u.torsoGroup.rotation.y *= 0.82;
          u.rig.rotation.x *= 0.82;
          u.rig.position.y = REDUCE ? 0 : Math.sin(tSec * 2.0 + n.phase) * 0.016;
        }
      }

      // AIコアホログラム・地下電球フリッカー・天気粒子・水面
      for (const p of animatedProps) {
        if (p.kind === 'holo' && !REDUCE) {
          p.r1.rotation.y = tSec * 0.9;
          p.r1.rotation.x = Math.sin(tSec * 0.6) * 0.35;
          p.r2.rotation.y = -tSec * 1.4;
          p.r2.rotation.z = tSec * 0.7;
          p.core.rotation.y = tSec * 1.1;
          p.holo.position.y = 1.48 + Math.sin(tSec * 2.1) * 0.06;
          if (p.pl) p.pl.intensity = (day ? 1.6 : 3.6) + Math.sin(tSec * 2.8) * 0.55;
        } else if (p.kind === 'beacon' && !REDUCE) {
          p.mesh.rotation.y = tSec * 2.0 + p.phase;
          p.mesh.position.y = p.baseY + Math.sin(tSec * 2.8 + p.phase) * 0.1;
        }
      }
      for (const fl of flickerLights) {
        if (!REDUCE) fl.l.intensity = fl.base * (Math.sin(tSec * 27 + fl.phase) > 0.96 ? 0.62 : 1.0);
      }
      if (waterMesh && !REDUCE) {
        waterMesh.position.y = 0.04 + Math.sin(tSec * 1.8) * 0.014;
      }
      if (weatherParticles && !REDUCE) {
        const attr = weatherParticles.geometry.attributes.position;
        const { vel, mode, outdoor } = weatherParticles.userData;
        for (let i = 0; i < vel.length; i++) {
          let y = attr.getY(i) - vel[i] * dt;
          let x = attr.getX(i) + (mode === 'snow' ? Math.sin(tSec + i) * 0.35 * dt : mode === 'dust' ? Math.sin(tSec * 0.6 + i) * 0.08 * dt : -0.35 * dt);
          if (y < 0.05) { y = 5.8 + Math.random() * 1.5; x = Math.random() * (COLS + 4) - 2; }
          attr.setXY(i, x, y);
        }
        attr.needsUpdate = true;
      }

      // 移動先マーカー＆3D視覚スキャン衝撃波パルス
      if (markerGroup.visible && !REDUCE) {
        const s = 1 + Math.sin(tSec * 6.5) * 0.14;
        markerRing.scale.set(s, s, 1);
      }
      if (scanOn && !REDUCE) {
        scanPulseT = (scanPulseT + dt * 0.72) % 1;
        pulseRing.position.set(playerPos.x, 0.06, playerPos.z);
        const sc = 0.5 + scanPulseT * 14;
        pulseRing.scale.set(sc, sc, 1);
        pulseRing.material.opacity = (1 - scanPulseT) * 0.72;
        for (const b of scanBeacons) b.rotation.y = tSec * 1.2;
      }

      // スムーズな3Dカメラ追従＆会話フォーカス補間
      desiredCamera(wantPos, wantLook);
      const damp = REDUCE ? 1 : 1 - Math.exp(-dt * (focused ? 6.5 : 5.2));
      camPosCur.lerp(wantPos, damp);
      camLookCur.lerp(wantLook, damp);
      camera.position.copy(camPosCur);
      camera.lookAt(camLookCur);

      // フローティングARポートレートタグの3D→2D投影更新
      const vw = el.clientWidth || 1, vh = el.clientHeight || 1;
      const showAr = !paused && !controller.uiBlocked() && !controller.talking();
      arLayer.style.opacity = showAr ? '1' : '0';
      if (showAr) {
        for (const tag of arTags) {
          const wx = tag.kind === 'npc' ? tag.ref.pos.x : tag.x;
          const wz = tag.kind === 'npc' ? tag.ref.pos.z : tag.z;
          const dist = Math.hypot(wx - playerPos.x, wz - playerPos.z);
          const vis = scanOn || (tag.alwaysNear && dist < (tag.nearDist || 6.2));
          tag.el.hidden = !vis;
          if (!vis) continue;
          projVec.set(wx, tag.offsetY, wz).project(camera);
          if (projVec.z > 1) { tag.el.hidden = true; continue; }
          const sx = (projVec.x * 0.5 + 0.5) * vw;
          const sy = (-projVec.y * 0.5 + 0.5) * vh;
          tag.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        }
      }
    }

    renderer.render(scene, camera);
  }

  let rz = null;
  const onResize = () => { clearTimeout(rz); rz = setTimeout(() => setupView(), 120); };
  window.addEventListener('resize', onResize);
  window.addEventListener('hud-resize', onResize);
  setupView();
  requestAnimationFrame(animate);

  const api = {
    get paused() { return paused; },
    get scanOn() { return scanOn; },
    setupView,
    loadFloor,
    refreshNpcs,
    updateNight,
    focus,
    unfocus,
    setScan,
    pause() {
      paused = true;
      releasePress();
      hoverRing.visible = false;
      controller.prompt(null);
      controller.mapActive(false);
      if (scanOn) setScan(false, true);
    },
    resume() {
      paused = false;
      resumeAt = performance.now();
      heldKeyMap.clear();
      actionQueued = false;
      controller.touch.action = false;
      controller.mapActive(true);
      refreshPrompt();
    },
  };

  controller.attachMap(api);
  return api;
}
