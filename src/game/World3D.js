// SINGULARITY EVE — リアルタイム3D建築ジオラマ＆360°フリー移動・視点回転探索エンジン（Three.js WebGL）。
// リアル7頭身リグ付き3D人物（.glb + スムース法線 + AnimationMixer）・512px PBR床壁・
// 常時視認性の高いスチール枠クリアガラス間仕切り（壁の不自然な伸縮ゼロ）・
// ボタン／2本指ドラッグ対応の360°カメラ視点回転＆カメラ基準360°アナログ移動を備える。
import * as THREE from 'three';
import { COLS, ROWS, SOLID } from './maps.js';
import { ROOM_THEMES, createStudioEnv, floorMaterial, wallMaterial, dadoMaterial, woodMaterial, serverFrontTex, monitorScreenTex, whiteboardTex, emblemTex, cardboardTex, softGlowTex } from './materials3d.js';
import { createAvatar3D, updateAvatar3D, disposeAvatar3D, preloadCoreAvatars } from './avatars3d.js';
import { sfx } from '../audio/sound.js';

const HARD_FLOORS = new Set(['f22', 'f9', 'f1', 'annex', 'tn', 'tnroof', 'wh', 'whroof', 'bj', 'plaza']);
const INDOOR = new Set(['annex', 'hall']);
const WALLISH = new Set(['#', 'W', 'E', 'H', 'V', 'A', 'I', 'N', 'J']);
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

const NEI = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DIR_YAW = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
const DIR_ANGLE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const POV_COLORS = { voss: 0xf3ae4e, kane: 0x9cb4ff, chen: 0xf06256 };

// 360°アナログ連続移動・当たり判定パラメータ（1タイル = 1.0m）
const PLAYER_RADIUS = 0.27;
const NPC_RADIUS = 0.30;
const WALK_SPEED = 4.15;
const SPRINT_SPEED = 4.95;
const PATROL_SPEED = 1.85;
const ACCEL = 24.0;
const DECEL = 20.0;
const DRAG_START = 10;
const STICK_R = 46;
const STICK_DEAD = 8;
const CONE_LEN_TILES = 5.0;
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

// 共有プロシージャル幾何キャッシュ
const sharedGeoCache = new Map();
function sharedGeo(key, build) {
  if (!sharedGeoCache.has(key)) {
    const g = build();
    g.userData = g.userData || {};
    g.userData.shared = true;
    sharedGeoCache.set(key, g);
  }
  return sharedGeoCache.get(key);
}

// 角丸＆面取り（ベベル）付き建築天板・クッション・テーブル用ジオメトリ
function roundedSlabGeo(w, h, d, r = 0.06, bevel = 0.014) {
  const key = `rslab_${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}_${r.toFixed(3)}_${bevel.toFixed(3)}`;
  return sharedGeo(key, () => {
    const hw = Math.max(0.01, w / 2 - bevel);
    const hd = Math.max(0.01, d / 2 - bevel);
    const cr = Math.min(r, hw * 0.85, hd * 0.85);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + cr, -hd);
    shape.lineTo(hw - cr, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
    shape.lineTo(hw, hd - cr);
    shape.quadraticCurveTo(hw, hd, hw - cr, hd);
    shape.lineTo(-hw + cr, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
    shape.lineTo(-hw, -hd + cr);
    shape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
    const depth = Math.max(0.008, h - bevel * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 6,
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();
    return geo;
  });
}

function planterPotGeo() {
  return sharedGeo('planter_pot', () => {
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.15, 0),
      new THREE.Vector2(0.20, 0.14),
      new THREE.Vector2(0.23, 0.32),
      new THREE.Vector2(0.24, 0.38),
      new THREE.Vector2(0.20, 0.39),
      new THREE.Vector2(0.19, 0.32),
    ];
    return new THREE.LatheGeometry(pts, 20);
  });
}

// リアルな観葉植物のアーチ葉ブレード（球体のブロッコリー感を完全排除）
function leafBladeGeo() {
  return sharedGeo('leaf_blade_v4', () => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(0.09, 0.06, 0.11, 0.22, 0, 0.36);
    sh.bezierCurveTo(-0.11, 0.22, -0.09, 0.06, 0, 0);
    const geo = new THREE.ShapeGeometry(sh, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const x = pos.getX(i);
      const t = y / 0.36;
      const arch = Math.sin(t * Math.PI) * 0.055 - t * t * 0.085;
      const cup = Math.abs(x) * 0.14;
      pos.setZ(i, arch + cup);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

function buildVisionCone(lenTiles, halfAngle, colorHex) {
  const geo = new THREE.CircleGeometry(lenTiles, 28, -halfAngle, halfAngle * 2);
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
  preloadCoreAvatars();

  const el = typeof container === 'string' ? document.querySelector(container) : container;
  el.innerHTML = '';

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  const isCoarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'w3d-canvas';
  el.append(renderer.domElement);

  const arLayer = document.createElement('div');
  arLayer.className = 'w3d-ar-layer';
  el.append(arLayer);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1526);
  scene.fog = new THREE.FogExp2(0x0d1526, 0.007);
  scene.environment = createStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 130);

  // 高視認性の3点シネマ建築ライティング＋リアルタイムソフト影＋主人公パーソナル照明
  const hemiLight = new THREE.HemisphereLight(0xc8dcf8, 0x33415c, 1.65);
  scene.add(hemiLight);
  const dirLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
  dirLight.position.set(16, 22, 16);
  dirLight.target.position.set(COLS / 2, 0, ROWS / 2);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.left = -18;
  dirLight.shadow.camera.right = 18;
  dirLight.shadow.camera.top = 14;
  dirLight.shadow.camera.bottom = -14;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 52;
  dirLight.shadow.bias = -0.0008;
  scene.add(dirLight, dirLight.target);
  const rimLight = new THREE.DirectionalLight(0x70d4ff, 0.72);
  rimLight.position.set(-14, 12, -10);
  scene.add(rimLight);
  const playerLight = new THREE.PointLight(0xfff3de, 2.35, 10.5, 1.5);
  playerLight.position.set(5.5, 2.8, 6.2);
  scene.add(playerLight);

  // 足音波紋＆スムーズ移動リボン経路
  const footstepGroup = new THREE.Group();
  scene.add(footstepGroup);
  const activeFootsteps = [];

  const MAX_ROUTE_PTS = 48;
  const routePositions = new Float32Array(MAX_ROUTE_PTS * 3);
  const routeLineGeo = new THREE.BufferGeometry();
  routeLineGeo.setAttribute('position', new THREE.BufferAttribute(routePositions, 3));
  routeLineGeo.setDrawRange(0, 0);
  const routeLineMat = new THREE.LineBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.78, depthWrite: false });
  const routeLine = new THREE.Line(routeLineGeo, routeLineMat);
  routeLine.visible = false;
  routeLine.frustumCulled = false;
  scene.add(routeLine);

  const floorGroup = new THREE.Group();
  scene.add(floorGroup);
  const objHitGroup = new THREE.Group();
  scene.add(objHitGroup);
  const npcGroup = new THREE.Group();
  scene.add(npcGroup);
  const fxGroup = new THREE.Group();
  scene.add(fxGroup);

  const markerGroup = new THREE.Group();
  markerGroup.visible = false;
  const markerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.25, 0.35, 36),
    new THREE.MeshBasicMaterial({ color: 0x4cc2ee, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
  );
  markerRing.rotation.x = -Math.PI / 2;
  markerRing.position.y = 0.04;
  markerGroup.add(markerRing);
  scene.add(markerGroup);

  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.49, 32),
    new THREE.MeshBasicMaterial({ color: 0xf0ece3, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.035;
  hoverRing.visible = false;
  scene.add(hoverRing);

  const scanGroup = new THREE.Group();
  scanGroup.visible = false;
  scene.add(scanGroup);
  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.0, 56),
    new THREE.MeshBasicMaterial({ color: 0x4cc2ee, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.06;
  scanGroup.add(pulseRing);

  // 内部ステート（360°連続移動＋360°カメラオービット）
  let floor = null;
  let day = false;
  let look = 'voss';
  let player = null;
  const playerPos = new THREE.Vector3(5.5, 0, 5.5);
  const playerVel = new THREE.Vector2(0, 0);
  let playerYaw = 0;
  let camYawGoal = 0;  // ユーザー任意の3Dカメラ水平回転角（ラジアン、0=正面南側から北を望む）
  let camYawCur = 0;
  let camYawVel = 0;   // スワイプ離脱後の滑らかな慣性回転速度（rad/s）
  let footstepDist = 0;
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
  let press = null;      // 画面のどこでもドラッグで移動・短タップで移動/調べる（従来の直感移動を完全維持！）
  let camSlide = null;   // 右下の固定3D視点コントローラー専用ポインタ（移動と同時マルチタッチ可）
  let rightOrbit = null; // PC右ドラッグ補助
  let stick = null;
  const activeTouches = new Map();
  let twoFingerX = null;
  let armed = null;
  let lastPromptKey = '__init__';
  let focused = false;
  let focusTarget = null;
  let portraitView = false;
  let smoothDt = 1 / 60;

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

  const heldKeys = new Set();
  const KEY_TO_DIR = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  let actionQueued = false;

  const camCtlEl = document.getElementById('cam-ctl');
  const camTrackEl = document.getElementById('cam-track');
  const camKnobEl = document.getElementById('cam-knob');
  const camDegEl = document.getElementById('cam-deg');
  const camNeedleEl = document.getElementById('cam-needle');
  let lastHudDeg = 999;
  function syncCamHud(yawRad = camYawCur) {
    const deg = Math.round(THREE.MathUtils.radToDeg(wrapAngle(yawRad)));
    if (camNeedleEl) camNeedleEl.style.transform = `rotate(${(-THREE.MathUtils.radToDeg(yawRad)).toFixed(1)}deg)`;
    if (deg !== lastHudDeg) {
      lastHudDeg = deg;
      if (camDegEl) camDegEl.textContent = `${deg}°`;
      if (camCtlEl) {
        camCtlEl.classList.toggle('is-turned', Math.abs(deg) > 1);
        camCtlEl.setAttribute('aria-valuenow', String(deg));
      }
    }
  }

  function rotateCamera(deltaRad) {
    camYawVel = 0;
    camYawGoal = wrapAngle(camYawGoal + deltaRad);
    syncCamHud(camYawGoal);
  }

  function resetCamera() {
    camYawVel = 0;
    camYawGoal = 0;
    syncCamHud(0);
  }

  window.addEventListener('keydown', e => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (KEY_TO_DIR[e.code]) heldKeys.add(e.code);
    if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ') && !e.repeat) {
      if (!paused && !controller.uiBlocked() && !controller.talking() && performance.now() >= resumeAt) {
        actionQueued = true;
      }
    }
  });
  window.addEventListener('keyup', e => {
    if (KEY_TO_DIR[e.code]) heldKeys.delete(e.code);
  });
  window.addEventListener('blur', () => {
    heldKeys.clear();
    releaseAllPointers();
  });

  function clearGroup(grp) {
    while (grp.children.length) {
      const ch = grp.children[0];
      grp.remove(ch);
      ch.traverse(o => {
        if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) if (m && !m.userData?.shared) m.dispose();
        }
      });
    }
  }

  function clearNpcs() {
    for (const n of npcs) {
      npcGroup.remove(n.mesh);
      disposeAvatar3D(n.mesh);
      if (n.cone) {
        fxGroup.remove(n.cone);
        n.cone.geometry.dispose();
        n.cone.material.dispose();
      }
    }
    clearGroup(npcGroup);
    npcs = [];
  }

  /* ---------- 3Dカメラ（360°回転対応）とリサイズ ---------- */

  function setupView() {
    const vw = el.clientWidth || window.innerWidth;
    const vh = el.clientHeight || window.innerHeight;
    portraitView = vh > vw * 1.1;
    const short = !portraitView && vh < 560;
    document.documentElement.classList.toggle('map-short', short);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (portraitView || isCoarse) ? 1.75 : 2));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / Math.max(1, vh);
    camera.fov = portraitView ? 48 : 33;
    camera.updateProjectionMatrix();
    if (!focused) snapCameraToPlayer();
  }

  function desiredCamera(outPos, outLook) {
    const leadX = focused ? 0 : playerVel.x * 0.14;
    const leadZ = focused ? 0 : playerVel.y * 0.14;
    const px = focused && focusTarget ? focusTarget.x : playerPos.x + leadX;
    const pz = focused && focusTarget ? focusTarget.z : playerPos.z + leadZ;
    const sinY = Math.sin(camYawCur);
    const cosY = Math.cos(camYawCur);

    if (focused) {
      const distY = portraitView ? 3.8 : 4.0;
      const distR = portraitView ? 5.1 : 5.3;
      const side = px > COLS * 0.5 ? -1.2 : 1.2;
      // 現在の視点角度を保ったまま映画的に斜めクローズアップ
      outLook.set(px, 1.0, pz);
      outPos.set(px + sinY * distR + cosY * side, distY, pz + cosY * distR - sinY * side);
      return;
    }
    if (portraitView) {
      const cx = THREE.MathUtils.clamp(px, 1.8, COLS - 1.8);
      const cz = THREE.MathUtils.clamp(pz, 2.0, ROWS - 2.0);
      // 4方向すべてをフル高さの外壁で囲っても室内が見やすい45°建築俯瞰アングル
      const distR = 8.45;
      outLook.set(cx, 0.72, cz);
      outPos.set(cx + sinY * distR, 8.35, cz + cosY * distR);
    } else {
      const cx = THREE.MathUtils.clamp(px * 0.78 + (COLS / 2) * 0.22, 4.5, COLS - 4.5);
      const cz = THREE.MathUtils.clamp(pz * 0.76 + (ROWS / 2) * 0.24, 3.2, ROWS - 3.2);
      const distR = 10.4;
      outLook.set(cx, 0.80, cz);
      outPos.set(cx + sinY * distR, 9.0, cz + cosY * distR);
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

  /* ---------- 360°夜景スカイライン＆常時クリアガラス間仕切り建築 ---------- */

  function buildSkyline(style, isDay) {
    const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
    if (th.sky === 'none') return;
    const skyGrp = new THREE.Group();

    let seed = 1337;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const towerMat = new THREE.MeshStandardMaterial({ color: isDay ? 0x536b8c : 0x0d1526, roughness: 0.7, metalness: 0.22 });
    const winGold = new THREE.MeshBasicMaterial({ color: isDay ? 0xe6f2ff : 0xf3ae4e });
    const winCyan = new THREE.MeshBasicMaterial({ color: isDay ? 0xfff0d4 : th.accent });

    // 360°どの角度へカメラを回しても都市のビル群が取り囲むパノラマ配置
    const count = th.sky === 'lake' ? 16 : 46;
    const centerX = COLS / 2, centerZ = ROWS / 2;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.08;
      const radX = COLS * 0.56 + 7 + rand() * 11;
      const radZ = ROWS * 0.56 + 7 + rand() * 11;
      const tx = centerX + Math.cos(ang) * radX;
      const tz = centerZ + Math.sin(ang) * radZ;
      const tw = 1.8 + rand() * 3.0;
      const thg = th.sky === 'lake' ? (1.8 + rand() * 3.8) : (5.0 + rand() * 14.0);
      const td = 1.8 + rand() * 2.6;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, thg, td), towerMat);
      tower.position.set(tx, thg / 2 - 4.5, tz);
      tower.lookAt(centerX, thg / 2 - 4.5, centerZ);
      skyGrp.add(tower);

      if (!isDay) {
        const rowsN = Math.floor(thg * 0.9);
        for (let r = 0; r < rowsN; r++) {
          if (rand() < 0.62) continue;
          const strip = new THREE.Mesh(
            new THREE.PlaneGeometry(tw * (0.35 + rand() * 0.45), 0.14),
            rand() > 0.35 ? winGold : winCyan,
          );
          strip.position.set((rand() - 0.5) * tw * 0.2, -thg * 0.4 + r * 0.85, td / 2 + 0.04);
          tower.add(strip);
        }
      } else {
        const rowsN = Math.floor(thg * 0.65);
        for (let r = 0; r < rowsN; r++) {
          if (rand() < 0.45) continue;
          const strip = new THREE.Mesh(
            new THREE.PlaneGeometry(tw * 0.68, 0.24),
            rand() > 0.5 ? winGold : winCyan,
          );
          strip.position.set(0, -thg * 0.38 + r * 1.1, td / 2 + 0.04);
          tower.add(strip);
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

    const count = isSnow ? 200 : isRain ? 150 : 80;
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
    clearNpcs();
    clearGroup(floorGroup);
    clearGroup(objHitGroup);
    clearGroup(fxGroup);
    clearGroup(footstepGroup);
    activeFootsteps.length = 0;
    clearScanVisuals();
    arLayer.innerHTML = '';
    arTags = [];
    cams = [];
    animatedProps = [];
    flickerLights = [];
    weatherParticles = null;
    waterMesh = null;
    playerVel.set(0, 0);
    camYawGoal = 0;
    camYawCur = 0;
    camYawVel = 0;
    lastHudDeg = 999;
    syncCamHud(0);
    footstepDist = 0;
    armed = null;
    lastPromptKey = '__init__';
    cancelRoute();
    hoverRing.visible = false;

    const f = controller.floors()[id];
    floor = f;
    day = controller.light() === 'day' && !INDOOR.has(f.style);
    look = controller.playerLook();

    const th = ROOM_THEMES[f.style] || ROOM_THEMES.f38;
    const bgHex = day ? 0x263854 : th.fog;
    scene.background.setHex(bgHex);
    scene.fog.color.setHex(bgHex);
    scene.fog.density = day ? 0.0035 : 0.007;

    hemiLight.color.setHex(day ? 0xf2f7ff : th.amb);
    hemiLight.groundColor.setHex(day ? 0x5c6e8a : 0x2b364d);
    hemiLight.intensity = day ? 1.95 : th.ambI;
    dirLight.color.setHex(day ? 0xfff6e5 : th.dir);
    dirLight.intensity = day ? 1.65 : th.dirI;
    rimLight.color.setHex(th.accent);
    rimLight.intensity = day ? 0.38 : 0.65;

    buildSkyline(f.style, day);

    const rows = f.rows;
    const at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '#' : rows[y][x]);
    // 2D時代の余白外周行(row 0 / row 16)を自動検出し、実建築の外壁(row 1 / row 15)に床・基礎をピッタリ合わせる
    const northWallY = !/[^#WEHVAINJX]/.test(rows[1]) ? 1 : 0;
    const southWallY = !/[^#X]/.test(rows[ROWS - 2]) ? ROWS - 2 : ROWS - 1;
    const floorDepth = southWallY - northWallY + 1;
    const floorMidZ = (northWallY + southWallY + 1) / 2;

    const flMat = floorMaterial(f.style);
    flMat.map.repeat.set(COLS / 2, floorDepth / 2);
    if (flMat.bumpMap) flMat.bumpMap.repeat.set(COLS / 2, floorDepth / 2);
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, floorDepth), flMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(COLS / 2, 0, floorMidZ);
    floorMesh.receiveShadow = true;
    floorGroup.add(floorMesh);

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(COLS + 0.5, 0.9, floorDepth + 0.5),
      new THREE.MeshStandardMaterial({ color: 0x070b14, roughness: 0.85, metalness: 0.25 }),
    );
    plinth.position.set(COLS / 2, -0.46, floorMidZ);
    floorGroup.add(plinth);
    const rimEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(COLS + 0.52, 0.04, floorDepth + 0.52)),
      new THREE.LineBasicMaterial({ color: th.accent, transparent: true, opacity: 0.34 }),
    );
    rimEdge.position.set(COLS / 2, -0.01, floorMidZ);
    floorGroup.add(rimEdge);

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

    // 高精細建築マテリアル群
    const wallMat = wallMaterial(f.style);
    const dadoMat = dadoMaterial(f.style);
    const wallCapMat = new THREE.MeshStandardMaterial({ color: th.cap, roughness: 0.72, metalness: 0.16 });
    const trimMat = new THREE.MeshStandardMaterial({ color: th.trim, roughness: 0.24, metalness: 0.76 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xa4e6ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.45, depthWrite: false });
    const partGlassMat = new THREE.MeshStandardMaterial({ color: 0xc2eeff, transparent: true, opacity: 0.17, roughness: 0.05, metalness: 0.32, depthWrite: false });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x354359, roughness: 0.34, metalness: 0.64 });
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x18202e, roughness: 0.42, metalness: 0.55 });
    const frameIron = new THREE.MeshStandardMaterial({ color: f.style === 'wh' ? 0x242830 : 0x324056, roughness: 0.3, metalness: 0.74 });
    const brushedSteel = new THREE.MeshStandardMaterial({ color: 0x9aa8bd, roughness: 0.24, metalness: 0.82 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d9e6, roughness: 0.16, metalness: 0.92 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a462, roughness: 0.28, metalness: 0.8 });
    const elevDoorMat = new THREE.MeshStandardMaterial({ color: 0xb89a64, roughness: 0.24, metalness: 0.78 });
    const woodMat = woodMaterial(f.style === 'bj' || f.style === 'ww' ? '#7b4d35' : '#6c4d3b');
    const deskTopMat = woodMaterial('#926f52');
    const darkLeatherMat = new THREE.MeshStandardMaterial({ color: 0x232a36, roughness: 0.62, metalness: 0.08 });
    const srvMat = new THREE.MeshStandardMaterial({ map: serverFrontTex(), emissive: 0x3895cc, emissiveMap: serverFrontTex(), emissiveIntensity: 1.15, roughness: 0.32, metalness: 0.45 });
    const monAccentHex = f.style === 'md' || f.style === 'hall' ? '#63f09c' : f.style === 'tn' ? '#ff6b5e' : '#5ce1ff';
    const monMats = [0, 1, 2, 3].map(v => new THREE.MeshBasicMaterial({ map: monitorScreenTex(monAccentHex, v) }));
    const wbMat = new THREE.MeshStandardMaterial({ map: whiteboardTex(), roughness: 0.22, metalness: 0.04 });
    const embMat = new THREE.MeshStandardMaterial({ map: emblemTex(f.style), roughness: 0.28, metalness: 0.35 });
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x455c7e, roughness: 0.78, metalness: 0.04 });
    const sofaCushionMat = new THREE.MeshStandardMaterial({ color: 0x567096, roughness: 0.8, metalness: 0.03 });
    const pillowWarmMat = new THREE.MeshStandardMaterial({ color: 0xb85e47, roughness: 0.85, metalness: 0.02 });
    const pillowTealMat = new THREE.MeshStandardMaterial({ color: 0x3b7c87, roughness: 0.85, metalness: 0.02 });
    const plantMat = new THREE.MeshStandardMaterial({ color: 0x2f7d4b, roughness: 0.52, metalness: 0.05, side: THREE.DoubleSide });
    const plantLightMat = new THREE.MeshStandardMaterial({ color: 0x4aa365, roughness: 0.48, metalness: 0.05, side: THREE.DoubleSide });
    const potMat = new THREE.MeshStandardMaterial({ color: 0xe3e7ee, roughness: 0.28, metalness: 0.08 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x36261a, roughness: 0.96 });
    const rugMat = new THREE.MeshStandardMaterial({ color: f.style === 'bj' || f.style === 'gv' ? 0x8a3a4a : 0x3f5885, roughness: 0.88, metalness: 0.02 });
    const cableMat = new THREE.MeshBasicMaterial({ color: th.accent, transparent: true, opacity: 0.82 });
    const boxMat = new THREE.MeshStandardMaterial({ map: cardboardTex(), roughness: 0.84, metalness: 0.02 });
    const labGlassMat = new THREE.MeshStandardMaterial({ color: 0x9cecff, transparent: true, opacity: 0.62, roughness: 0.08, metalness: 0.2, emissive: 0x2a7da6, emissiveIntensity: 0.55 });
    const labGreenMat = new THREE.MeshStandardMaterial({ color: 0x6ef0ad, transparent: true, opacity: 0.72, roughness: 0.1, emissive: 0x1d8a55, emissiveIntensity: 0.65 });
    const labAmberMat = new THREE.MeshStandardMaterial({ color: 0xffc66e, transparent: true, opacity: 0.72, roughness: 0.1, emissive: 0x995812, emissiveIntensity: 0.6 });
    const whiteTopMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.14 });
    const keybMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.42, metalness: 0.32 });
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.22, metalness: 0.05 });
    const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x26150b, roughness: 0.12, metalness: 0.1 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xf0ece3, roughness: 0.86 });
    const pageEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd1, roughness: 0.9 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe4ad });
    const ledCyanMat = new THREE.MeshBasicMaterial({ color: 0x5ce1ff });
    const ledAmberMat = new THREE.MeshBasicMaterial({ color: 0xf3ae4e });
    const ledGreenMat = new THREE.MeshBasicMaterial({ color: 0x5ee89c });
    const ledRedMat = new THREE.MeshBasicMaterial({ color: 0xf05c51 });
    const bookMats = [0x35628f, 0x9c3d35, 0x326f50, 0xb88639, 0x524270, 0x2f435c, 0x7c4a38].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 }));

    // 共有ジオメトリ（高精細ディテール＋GPUバッファ共有でスマホ60fps維持）
    const deskTopGeo = roundedSlabGeo(0.96, 0.048, 0.76, 0.04, 0.01);
    const deskApronGeo = sharedGeo('desk_apron', () => new THREE.BoxGeometry(0.86, 0.045, 0.62));
    const deskLegGeo = sharedGeo('desk_leg_v4', () => new THREE.CylinderGeometry(0.02, 0.015, 0.66, 10));
    const deskFootGeo = sharedGeo('desk_foot_v4', () => new THREE.CylinderGeometry(0.026, 0.028, 0.018, 10));
    const deskDrawerGeo = roundedSlabGeo(0.32, 0.56, 0.62, 0.025, 0.008);
    const drawerPullGeo = sharedGeo('drawer_pull', () => new THREE.BoxGeometry(0.14, 0.014, 0.022));
    const deskMatGeo = roundedSlabGeo(0.56, 0.008, 0.30, 0.025, 0.003);
    const monBodyGeo = roundedSlabGeo(0.64, 0.36, 0.032, 0.02, 0.007);
    const monScrGeo = sharedGeo('mon_scr_v4', () => new THREE.PlaneGeometry(0.60, 0.32));
    const monStandGeo = sharedGeo('mon_stand_v4', () => new THREE.BoxGeometry(0.045, 0.16, 0.025));
    const monFootGeo = roundedSlabGeo(0.24, 0.014, 0.15, 0.025, 0.003);
    const keybGeo = roundedSlabGeo(0.35, 0.014, 0.125, 0.012, 0.003);
    const keybKeysGeo = sharedGeo('keyb_keys', () => new THREE.BoxGeometry(0.31, 0.008, 0.095));
    const mouseGeo = sharedGeo('mouse_v4', () => new THREE.SphereGeometry(0.034, 10, 8));
    const mugGeo = sharedGeo('mug_v4', () => new THREE.CylinderGeometry(0.036, 0.031, 0.082, 14));
    const mugHandleGeo = sharedGeo('mug_handle', () => new THREE.TorusGeometry(0.022, 0.006, 8, 12, Math.PI));
    const mugCoffeeGeo = sharedGeo('mug_coffee', () => new THREE.CircleGeometry(0.031, 12));
    const coasterGeo = sharedGeo('coaster', () => new THREE.CylinderGeometry(0.048, 0.048, 0.006, 14));
    const chairSeatGeo = roundedSlabGeo(0.46, 0.068, 0.44, 0.07, 0.016);
    const chairBackGeo = roundedSlabGeo(0.43, 0.42, 0.055, 0.07, 0.014);
    const chairHeadGeo = roundedSlabGeo(0.24, 0.11, 0.05, 0.04, 0.012);
    const chairArmGeo = roundedSlabGeo(0.045, 0.026, 0.24, 0.015, 0.006);
    const chairArmPostGeo = sharedGeo('ch_arm_p', () => new THREE.BoxGeometry(0.024, 0.17, 0.028));
    const chairStemGeo = sharedGeo('chair_stem_v4', () => new THREE.CylinderGeometry(0.026, 0.03, 0.34, 10));
    const chairLegGeo = sharedGeo('chair_leg_v4', () => new THREE.BoxGeometry(0.026, 0.024, 0.24));
    const chairWheelGeo = sharedGeo('chair_wheel', () => new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10));
    const sofaSeatGeo = roundedSlabGeo(0.47, 0.18, 0.68, 0.06, 0.02);
    const sofaPlinthGeo = roundedSlabGeo(0.96, 0.10, 0.74, 0.03, 0.01);
    const sofaBackGeo = roundedSlabGeo(0.47, 0.42, 0.18, 0.06, 0.02);
    const sofaArmGeo = roundedSlabGeo(0.14, 0.40, 0.76, 0.05, 0.018);
    const pillowGeo = roundedSlabGeo(0.24, 0.22, 0.09, 0.06, 0.024);
    // 外壁キャップはぴったり1.0（旧1.01によるタイル境界のZファイティングを完全根絶！）
    const wallBoxGeo = sharedGeo('wall_box', () => new THREE.BoxGeometry(1, 1, 1));
    const wallCapGeo = sharedGeo('wall_cap_v4', () => new THREE.BoxGeometry(1.0, 0.055, 1.0));
    const leafGeo = leafBladeGeo();
    const benchTopGeo = roundedSlabGeo(0.96, 0.055, 0.8, 0.04, 0.012);
    const srvRackGeo = roundedSlabGeo(0.88, 1.66, 0.84, 0.035, 0.014);
    const srvFaceGeo = sharedGeo('srv_face_v4', () => new THREE.PlaneGeometry(0.76, 1.50));
    const srvBladeGeo = sharedGeo('srv_blade', () => new THREE.BoxGeometry(0.74, 0.16, 0.045));
    const srvHandleGeo = sharedGeo('srv_handle', () => new THREE.BoxGeometry(0.016, 0.08, 0.025));

    // スチール枠クリアガラス間仕切り用ジオメトリ（一切の面重複なし＝Zファイティング完全ゼロ設計）
    // 直線1.0m一体型
    const pBaseX1 = sharedGeo('pb_x1', () => new THREE.BoxGeometry(1.0, 0.44, 0.24));
    const pSillX1 = sharedGeo('ps_x1', () => new THREE.BoxGeometry(1.0, 0.044, 0.28));
    const pTopX1 = sharedGeo('pt_x1', () => new THREE.BoxGeometry(1.0, 0.048, 0.084));
    const pGlassX1 = sharedGeo('pg_x1', () => new THREE.BoxGeometry(1.0, 0.996, 0.036));
    const pBaseZ1 = sharedGeo('pb_z1', () => new THREE.BoxGeometry(0.24, 0.44, 1.0));
    const pSillZ1 = sharedGeo('ps_z1', () => new THREE.BoxGeometry(0.28, 0.044, 1.0));
    const pTopZ1 = sharedGeo('pt_z1', () => new THREE.BoxGeometry(0.084, 0.048, 1.0));
    const pGlassZ1 = sharedGeo('pg_z1', () => new THREE.BoxGeometry(0.036, 0.996, 1.0));
    // 扉口終端0.84m一体型＋端部ドア枠柱（重なりゼロ）
    const pBaseXE = sharedGeo('pb_xe', () => new THREE.BoxGeometry(0.84, 0.44, 0.24));
    const pSillXE = sharedGeo('ps_xe', () => new THREE.BoxGeometry(0.84, 0.044, 0.28));
    const pTopXE = sharedGeo('pt_xe', () => new THREE.BoxGeometry(0.84, 0.048, 0.084));
    const pGlassXE = sharedGeo('pg_xe', () => new THREE.BoxGeometry(0.84, 0.996, 0.036));
    const pJambX = sharedGeo('p_jamb_x', () => new THREE.BoxGeometry(0.10, 1.55, 0.28));
    const pBaseZE = sharedGeo('pb_ze', () => new THREE.BoxGeometry(0.24, 0.44, 0.84));
    const pSillZE = sharedGeo('ps_ze', () => new THREE.BoxGeometry(0.28, 0.044, 0.84));
    const pTopZE = sharedGeo('pt_ze', () => new THREE.BoxGeometry(0.084, 0.048, 0.84));
    const pGlassZE = sharedGeo('pg_ze', () => new THREE.BoxGeometry(0.036, 0.996, 0.84));
    const pJambZ = sharedGeo('p_jamb_z', () => new THREE.BoxGeometry(0.28, 1.55, 0.10));
    // L字・T字・十字接合部（中央ハブ＋ハブ外側から伸びるアームで面重なりゼロ）
    const pBaseHub = sharedGeo('pb_hub', () => new THREE.BoxGeometry(0.24, 0.44, 0.24));
    const pSillHub = sharedGeo('ps_hub', () => new THREE.BoxGeometry(0.28, 0.044, 0.28));
    const pBaseXA = sharedGeo('pb_xa', () => new THREE.BoxGeometry(0.38, 0.44, 0.24));
    const pSillXA = sharedGeo('ps_xa', () => new THREE.BoxGeometry(0.36, 0.044, 0.28));
    const pTopXA = sharedGeo('pt_xa', () => new THREE.BoxGeometry(0.45, 0.048, 0.084));
    const pGlassXA = sharedGeo('pg_xa', () => new THREE.BoxGeometry(0.45, 0.996, 0.036));
    const pBaseZA = sharedGeo('pb_za', () => new THREE.BoxGeometry(0.24, 0.44, 0.38));
    const pSillZA = sharedGeo('ps_za', () => new THREE.BoxGeometry(0.28, 0.044, 0.36));
    const pTopZA = sharedGeo('pt_za', () => new THREE.BoxGeometry(0.084, 0.048, 0.45));
    const pGlassZA = sharedGeo('pg_za', () => new THREE.BoxGeometry(0.036, 0.996, 0.45));
    // シルの真上に立つ垂直スチール支柱（腰壁と交差しないためZファイティング完全ゼロ）
    const pPostUpper = sharedGeo('p_post_up', () => new THREE.BoxGeometry(0.10, 1.07, 0.10));
    const pPillarBase = sharedGeo('p_pillar_base', () => new THREE.BoxGeometry(0.52, 1.55, 0.52));
    const pPillarCap = sharedGeo('p_pillar_cap', () => new THREE.BoxGeometry(0.56, 0.06, 0.56));

    const isWallTile = (x, y) => x >= 0 && y >= northWallY && x < COLS && y <= southWallY && WALLISH.has(rows[y][x]);

    // 室内のスチール枠クリアガラス間仕切り（直線一体・扉枠・ハブ分離アームでZファイティング＆隙間ゼロ）
    function addGlassPartition(x, y, cx, cz) {
      const nL = isWallTile(x - 1, y), nR = isWallTile(x + 1, y);
      const nU = isWallTile(x, y - 1), nD = isWallTile(x, y + 1);
      const hasX = nL || nR;
      const hasZ = nU || nD;

      if (!hasX && !hasZ) {
        const pil = new THREE.Mesh(pPillarBase, dadoMat); pil.position.set(cx, 0.775, cz); pil.castShadow = true; pil.receiveShadow = true;
        const cap = new THREE.Mesh(pPillarCap, frameIron); cap.position.set(cx, 1.58, cz);
        floorGroup.add(pil, cap);
        return;
      }

      // 1. 純粋な東西直線（1.0m一体パネル・中央継ぎ目ゼロ）
      if (nL && nR && !hasZ) {
        const b = new THREE.Mesh(pBaseX1, dadoMat); b.position.set(cx, 0.22, cz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillX1, frameIron); s.position.set(cx, 0.462, cz);
        const t = new THREE.Mesh(pTopX1, frameIron); t.position.set(cx, 1.506, cz);
        const g = new THREE.Mesh(pGlassX1, partGlassMat); g.position.set(cx, 0.982, cz);
        floorGroup.add(b, s, t, g);
        if ((x + y) % 2 === 0) {
          const post = new THREE.Mesh(pPostUpper, frameIron); post.position.set(cx, 1.019, cz); post.castShadow = true;
          floorGroup.add(post);
        }
        return;
      }
      // 2. 純粋な南北直線（1.0m一体パネル・中央継ぎ目ゼロ）
      if (nU && nD && !hasX) {
        const b = new THREE.Mesh(pBaseZ1, dadoMat); b.position.set(cx, 0.22, cz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillZ1, frameIron); s.position.set(cx, 0.462, cz);
        const t = new THREE.Mesh(pTopZ1, frameIron); t.position.set(cx, 1.506, cz);
        const g = new THREE.Mesh(pGlassZ1, partGlassMat); g.position.set(cx, 0.982, cz);
        floorGroup.add(b, s, t, g);
        if ((x + y) % 2 === 0) {
          const post = new THREE.Mesh(pPostUpper, frameIron); post.position.set(cx, 1.019, cz); post.castShadow = true;
          floorGroup.add(post);
        }
        return;
      }
      // 3. 東西の扉口終端（0.84m一体パネル＋重なりゼロのドア枠柱）
      if (hasX && !hasZ) {
        const openDir = nL ? 1 : -1;
        const ox = cx - openDir * 0.08;
        const b = new THREE.Mesh(pBaseXE, dadoMat); b.position.set(ox, 0.22, cz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillXE, frameIron); s.position.set(ox, 0.462, cz);
        const t = new THREE.Mesh(pTopXE, frameIron); t.position.set(ox, 1.506, cz);
        const g = new THREE.Mesh(pGlassXE, partGlassMat); g.position.set(ox, 0.982, cz);
        const jamb = new THREE.Mesh(pJambX, frameIron); jamb.position.set(cx + openDir * 0.39, 0.775, cz); jamb.castShadow = true;
        floorGroup.add(b, s, t, g, jamb);
        return;
      }
      // 4. 南北の扉口終端（0.84m一体パネル＋重なりゼロのドア枠柱）
      if (hasZ && !hasX) {
        const openDir = nU ? 1 : -1;
        const oz = cz - openDir * 0.08;
        const b = new THREE.Mesh(pBaseZE, dadoMat); b.position.set(cx, 0.22, oz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillZE, frameIron); s.position.set(cx, 0.462, oz);
        const t = new THREE.Mesh(pTopZE, frameIron); t.position.set(cx, 1.506, oz);
        const g = new THREE.Mesh(pGlassZE, partGlassMat); g.position.set(cx, 0.982, oz);
        const jamb = new THREE.Mesh(pJambZ, frameIron); jamb.position.set(cx, 0.775, cz + openDir * 0.39); jamb.castShadow = true;
        floorGroup.add(b, s, t, g, jamb);
        return;
      }

      // 5. L字・T字・十字接合部（ハブとアームを数学的に完全分離しZファイティングゼロ）
      const bh = new THREE.Mesh(pBaseHub, dadoMat); bh.position.set(cx, 0.22, cz); bh.castShadow = true; bh.receiveShadow = true;
      const sh = new THREE.Mesh(pSillHub, frameIron); sh.position.set(cx, 0.462, cz);
      const post = new THREE.Mesh(pPostUpper, frameIron); post.position.set(cx, 1.019, cz); post.castShadow = true;
      floorGroup.add(bh, sh, post);

      const addHubArmX = dir => {
        const b = new THREE.Mesh(pBaseXA, dadoMat); b.position.set(cx + dir * 0.31, 0.22, cz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillXA, frameIron); s.position.set(cx + dir * 0.32, 0.462, cz);
        const t = new THREE.Mesh(pTopXA, frameIron); t.position.set(cx + dir * 0.275, 1.506, cz);
        const g = new THREE.Mesh(pGlassXA, partGlassMat); g.position.set(cx + dir * 0.275, 0.982, cz);
        floorGroup.add(b, s, t, g);
      };
      const addHubArmZ = dir => {
        const b = new THREE.Mesh(pBaseZA, dadoMat); b.position.set(cx, 0.22, cz + dir * 0.31); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillZA, frameIron); s.position.set(cx, 0.462, cz + dir * 0.32);
        const t = new THREE.Mesh(pTopZA, frameIron); t.position.set(cx, 1.506, cz + dir * 0.275);
        const g = new THREE.Mesh(pGlassZA, partGlassMat); g.position.set(cx, 0.982, cz + dir * 0.275);
        floorGroup.add(b, s, t, g);
      };
      if (nL) addHubArmX(-1);
      if (nR) addHubArmX(1);
      if (nU) addHubArmZ(-1);
      if (nD) addHubArmZ(1);
    }

    const isOpenCell = (tx, ty) => tx >= 0 && ty >= northWallY && tx < COLS && ty <= southWallY && !SOLID.has(at(tx, ty));
    const rayOpen = (tx, ty, dx, dy) => {
      let n = 0;
      while (n < 10 && isOpenCell(tx + dx * (n + 1), ty + dy * (n + 1))) n++;
      return n;
    };
    const isOuterWallAt = (tx, ty) => tx === 0 || tx === COLS - 1 || ty === northWallY || ty === southWallY;
    const CARDINALS = [
      { dx: 0, dy: 1, yaw: 0 },
      { dx: 0, dy: -1, yaw: Math.PI },
      { dx: 1, dy: 0, yaw: Math.PI / 2 },
      { dx: -1, dy: 0, yaw: -Math.PI / 2 },
    ];

    // 360°どの視点から見ても不自然さゼロになる建築家具の自動向き判定（+Z正面基準のY回転角を返す）
    function propYaw(x, y, ch) {
      if (ch === 'C') {
        for (const d of CARDINALS) {
          const nb = at(x + d.dx, y + d.dy);
          if (nb === 'D' || nb === 'G') return d.yaw;
        }
      }
      if (ch === 'D') {
        // ペア机(DD)の前後左右に椅子(C)があればその椅子へ向ける
        let x0 = x, x1 = x;
        while (x0 > 0 && at(x0 - 1, y) === 'D') x0--;
        while (x1 < COLS - 1 && at(x1 + 1, y) === 'D') x1++;
        for (let kx = x0; kx <= x1; kx++) {
          if (at(kx, y + 1) === 'C') return 0;
          if (at(kx, y - 1) === 'C') return Math.PI;
        }
        if (at(x + 1, y) === 'C') return Math.PI / 2;
        if (at(x - 1, y) === 'C') return -Math.PI / 2;
        if (WALLISH.has(at(x, y + 1)) && isOpenCell(x, y - 1)) return Math.PI;
        return 0;
      }
      if (ch === '=') {
        const horiz = at(x - 1, y) === '=' || at(x + 1, y) === '=';
        const vert = !horiz && (at(x, y - 1) === '=' || at(x, y + 1) === '=');
        if (vert) {
          let y0 = y, y1 = y, wE = 0, wW = 0, oE = 0, oW = 0;
          while (y0 > northWallY && at(x, y0 - 1) === '=') y0--;
          while (y1 < southWallY && at(x, y1 + 1) === '=') y1++;
          for (let ky = y0; ky <= y1; ky++) {
            if (WALLISH.has(at(x + 1, ky))) wE++;
            if (WALLISH.has(at(x - 1, ky))) wW++;
            oE += rayOpen(x, ky, 1, 0);
            oW += rayOpen(x, ky, -1, 0);
          }
          if (wW > wE) return Math.PI / 2;
          if (wE > wW) return -Math.PI / 2;
          return oE >= oW ? Math.PI / 2 : -Math.PI / 2;
        }
        let x0 = x, x1 = x, wN = 0, wS = 0, fN = 0, fS = 0, oN = 0, oS = 0;
        while (x0 > 0 && at(x0 - 1, y) === '=') x0--;
        while (x1 < COLS - 1 && at(x1 + 1, y) === '=') x1++;
        for (let kx = x0; kx <= x1; kx++) {
          const nCh = at(kx, y - 1), sCh = at(kx, y + 1);
          if (WALLISH.has(nCh)) wN++;
          if (WALLISH.has(sCh)) wS++;
          if (nCh === 'r' || nCh === 'G') fN++;
          if (sCh === 'r' || sCh === 'G') fS++;
          oN += rayOpen(kx, y, 0, -1);
          oS += rayOpen(kx, y, 0, 1);
        }
        if (wS > wN) return Math.PI;
        if (wN > wS) return 0;
        if (fS > fN) return 0;
        if (fN > fS) return Math.PI;
        return oN > oS ? Math.PI : 0;
      }
      if (ch === 'S') {
        let x0 = x, x1 = x, backN = 0, backS = 0, sN = 0, sS = 0, oN = 0, oS = 0;
        while (x0 > 0 && at(x0 - 1, y) === 'S') x0--;
        while (x1 < COLS - 1 && at(x1 + 1, y) === 'S') x1++;
        for (let kx = x0; kx <= x1; kx++) {
          if (WALLISH.has(at(kx, y - 1))) backN++;
          if (WALLISH.has(at(kx, y + 1))) backS++;
          if (at(kx, y - 1) === 'S') sN++;
          if (at(kx, y + 1) === 'S') sS++;
          oN += rayOpen(kx, y, 0, -1);
          oS += rayOpen(kx, y, 0, 1);
        }
        // 背中合わせサーバー島（コールドアイル配置）
        if (sS > 0 && sN === 0 && oN > 0) return Math.PI;
        if (sN > 0 && sS === 0 && oS > 0) return 0;
        if (backS > backN && oN > 0) return Math.PI;
        if (backN > backS && oS > 0) return 0;
        return oN > oS ? Math.PI : 0;
      }
      if (ch === 'R') {
        let x0 = x, x1 = x, wN = 0, wS = 0;
        while (x0 > 0 && at(x0 - 1, y) === 'R') x0--;
        while (x1 < COLS - 1 && at(x1 + 1, y) === 'R') x1++;
        for (let kx = x0; kx <= x1; kx++) {
          if (WALLISH.has(at(kx, y - 1))) wN++;
          if (WALLISH.has(at(kx, y + 1))) wS++;
        }
        if (wS > wN) return Math.PI;
        return 0;
      }
      // 本棚(L)・コーヒー(K)・ウォーターサーバー(F)・複合機(M)・実験台(B)：壁を背にして開けた部屋側を向く
      const rowH = at(x - 1, y) === ch || at(x + 1, y) === ch;
      const rowV = at(x, y - 1) === ch || at(x, y + 1) === ch;
      let bestYaw = 0, bestScore = -1e9;
      for (const d of CARDINALS) {
        const fx = x + d.dx, fy = y + d.dy;
        const bx = x - d.dx, by = y - d.dy;
        const fCh = at(fx, fy), bCh = at(bx, by);
        let sc = 0;
        if (WALLISH.has(fCh)) sc -= 100;
        else if (isOpenCell(fx, fy)) sc += 14 + Math.min(6, rayOpen(x, y, d.dx, d.dy));
        if (WALLISH.has(bCh)) sc += isOuterWallAt(bx, by) ? 23 : 20;
        if (rowH && !rowV && d.dx === 0) sc += 14;
        if (rowV && !rowH && d.dy === 0) sc += 14;
        if (d.yaw === 0) sc += 0.25;
        if (sc > bestScore) { bestScore = sc; bestYaw = d.yaw; }
      }
      return bestYaw;
    }

    function makePropGroup(cx, cz, yaw) {
      const grp = new THREE.Group();
      grp.position.set(cx, 0, cz);
      grp.rotation.y = yaw;
      floorGroup.add(grp);
      return grp;
    }

    const maxLights = portraitView || isCoarse ? 4 : 7;
    let pointLightCount = 0;
    const addPoint = (x, y, z, color, intensity, dist, flicker = false) => {
      if (pointLightCount >= maxLights) return null;
      pointLightCount++;
      const l = new THREE.PointLight(color, intensity * (day ? 0.45 : 1), dist, 1.8);
      l.position.set(x, y, z);
      floorGroup.add(l);
      if (flicker) flickerLights.push({ l, base: l.intensity, phase: x * 3.1 });
      return l;
    };

    const outerH = th.outdoor ? 1.08 : 1.52;
    let hasWater = false;
    let waterMinZ = ROWS, waterMaxZ = 0;

    for (let y = northWallY; y <= southWallY; y++) {
      for (let x = 0; x < COLS; x++) {
        const ch = at(x, y);
        const cx = x + 0.5;
        const cz = y + 0.5;
        const isFrontRim = y === southWallY;
        const isNorthRim = y === northWallY;
        const isSideRim = x === 0 || x === COLS - 1;
        const isPerimeter = isFrontRim || isNorthRim || isSideRim;

        if (ch === '#') {
          if (isPerimeter) {
            // 四方（北・南・東・西）すべてを均一フル高さの建築外壁で完全に囲う（360°回転しても破綻ゼロ！）
            const wall = new THREE.Mesh(wallBoxGeo, wallMat);
            wall.scale.set(1, outerH, 1);
            wall.position.set(cx, outerH / 2, cz);
            wall.castShadow = true;
            wall.receiveShadow = true;
            const cap = new THREE.Mesh(wallCapGeo, wallCapMat);
            cap.position.set(cx, outerH + 0.0275, cz);
            floorGroup.add(wall, cap);
          } else {
            // 室内の間仕切り壁：常時クリア強化ガラス＆スチール枠
            addGlassPartition(x, y, cx, cz);
          }
          continue;
        }
        if (ch === 'W') {
          // 隙間ゼロの建築パノラマ窓（四方外壁と同じ1.52m高さ・外の街並みへダイレクトに開放）
          const curb = new THREE.Mesh(sharedGeo('win_curb_v4', () => new THREE.BoxGeometry(1.0, 0.30, 0.34)), dadoMat);
          curb.position.set(cx, 0.15, cz);
          curb.receiveShadow = true;
          const sill = new THREE.Mesh(sharedGeo('win_sill_v4', () => new THREE.BoxGeometry(1.0, 0.044, 0.40)), frameIron);
          sill.position.set(cx, 0.322, cz);
          const pane = new THREE.Mesh(sharedGeo('win_pane_v5', () => new THREE.BoxGeometry(1.0, 1.10, 0.04)), glassMat);
          pane.position.set(cx, 0.894, cz);
          const header = new THREE.Mesh(sharedGeo('win_head_v4', () => new THREE.BoxGeometry(1.0, 0.09, 0.34)), frameIron);
          header.position.set(cx, 1.475, cz);
          const cap = new THREE.Mesh(sharedGeo('win_cap_v4', () => new THREE.BoxGeometry(1.0, 0.055, 0.36)), wallCapMat);
          cap.position.set(cx, 1.5475, cz);
          floorGroup.add(curb, sill, pane, header, cap);
          if (at(x - 1, y) === 'W') {
            const mul = new THREE.Mesh(sharedGeo('win_mul_v5', () => new THREE.BoxGeometry(0.055, 1.10, 0.11)), frameIron);
            mul.position.set(cx - 0.5, 0.894, cz);
            floorGroup.add(mul);
          } else {
            const jambL = new THREE.Mesh(sharedGeo('win_jamb_v5', () => new THREE.BoxGeometry(0.06, 1.10, 0.36)), frameIron);
            jambL.position.set(cx - 0.47, 0.894, cz);
            floorGroup.add(jambL);
          }
          if (at(x + 1, y) !== 'W') {
            const jambR = new THREE.Mesh(sharedGeo('win_jamb_v5', () => new THREE.BoxGeometry(0.06, 1.10, 0.36)), frameIron);
            jambR.position.set(cx + 0.47, 0.894, cz);
            floorGroup.add(jambR);
          }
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
          // 高級エレベーターホール（両開きブラス扉＋中央合わせ目＋LED階数表示＋呼び出しパネル）
          const frame = new THREE.Mesh(wallBoxGeo, wallMat);
          frame.scale.set(1, outerH, 0.96);
          frame.position.set(cx, outerH / 2, cz);
          const cap = new THREE.Mesh(wallCapGeo, wallCapMat);
          cap.position.set(cx, outerH + 0.0275, cz);
          const jamb = new THREE.Mesh(roundedSlabGeo(0.92, 1.38, 0.08, 0.02, 0.008), frameIron);
          jamb.position.set(cx, 0.69, cz + 0.46);
          const doorL = new THREE.Mesh(roundedSlabGeo(0.41, 1.28, 0.04, 0.01, 0.005), elevDoorMat);
          doorL.position.set(cx - 0.215, 0.64, cz + 0.485);
          const doorR = new THREE.Mesh(roundedSlabGeo(0.41, 1.28, 0.04, 0.01, 0.005), elevDoorMat);
          doorR.position.set(cx + 0.215, 0.64, cz + 0.485);
          const indBox = new THREE.Mesh(sharedGeo('el_ind', () => new THREE.BoxGeometry(0.46, 0.11, 0.04)), obsidianMat);
          indBox.position.set(cx, 1.43, cz + 0.49);
          const indLed = new THREE.Mesh(sharedGeo('el_led', () => new THREE.BoxGeometry(0.32, 0.035, 0.02)), ledAmberMat);
          indLed.position.set(cx, 1.43, cz + 0.51);
          floorGroup.add(frame, cap, jamb, doorL, doorR, indBox, indLed);
          if (at(x - 1, y) !== 'E') {
            const callPlate = new THREE.Mesh(sharedGeo('el_call', () => new THREE.BoxGeometry(0.08, 0.20, 0.03)), chromeMat);
            callPlate.position.set(cx - 0.44, 0.90, cz + 0.50);
            const callDot = new THREE.Mesh(sharedGeo('el_dot', () => new THREE.CircleGeometry(0.016, 10)), ledCyanMat);
            callDot.position.set(cx - 0.44, 0.93, cz + 0.517);
            floorGroup.add(callPlate, callDot);
            addPoint(cx + 0.5, 1.7, cz + 1.2, 0xffcf7a, 2.8, 8);
          }
          continue;
        }
        if (ch === 'H' || ch === 'V' || ch === 'I' || ch === 'N' || ch === 'J' || ch === 'A') {
          const zOff = isPerimeter ? 0.52 : 0.165;
          const zDir = isFrontRim ? -1 : 1;
          if (isPerimeter) {
            const wall = new THREE.Mesh(wallBoxGeo, wallMat);
            wall.scale.set(1, outerH, 1);
            wall.position.set(cx, outerH / 2, cz);
            wall.castShadow = true; wall.receiveShadow = true;
            const cap = new THREE.Mesh(wallCapGeo, wallCapMat);
            cap.position.set(cx, outerH + 0.0275, cz);
            floorGroup.add(wall, cap);
          } else {
            addGlassPartition(x, y, cx, cz);
          }
          const wg = makePropGroup(cx, cz, zDir < 0 ? Math.PI : 0);
          if (ch === 'H') {
            const frameB = new THREE.Mesh(roundedSlabGeo(0.94, 0.74, 0.036, 0.02, 0.006), brushedSteel);
            frameB.position.set(0, 1.00, zOff);
            const board = new THREE.Mesh(sharedGeo('wb_face_v5', () => new THREE.PlaneGeometry(0.88, 0.68)), wbMat);
            board.position.set(0, 1.00, zOff + 0.02);
            const tray = new THREE.Mesh(sharedGeo('wb_tray', () => new THREE.BoxGeometry(0.82, 0.025, 0.065)), brushedSteel);
            tray.position.set(0, 0.63, zOff + 0.035);
            const mk1 = new THREE.Mesh(sharedGeo('wb_mk', () => new THREE.CylinderGeometry(0.009, 0.009, 0.11, 8)), ledRedMat);
            mk1.rotation.z = Math.PI / 2; mk1.position.set(-0.18, 0.65, zOff + 0.045);
            const mk2 = new THREE.Mesh(sharedGeo('wb_mk', () => new THREE.CylinderGeometry(0.009, 0.009, 0.11, 8)), ledCyanMat);
            mk2.rotation.z = Math.PI / 2; mk2.position.set(-0.02, 0.65, zOff + 0.045);
            const er = new THREE.Mesh(sharedGeo('wb_er', () => new THREE.BoxGeometry(0.11, 0.032, 0.042)), obsidianMat);
            er.position.set(0.22, 0.66, zOff + 0.042);
            wg.add(frameB, board, tray, mk1, mk2, er);
          } else if (ch === 'V' || ch === 'I') {
            const bezel = new THREE.Mesh(roundedSlabGeo(0.94, 0.66, 0.055, 0.025, 0.008), obsidianMat);
            bezel.position.set(0, 1.00, zOff);
            const scr = new THREE.Mesh(sharedGeo('wmon_scr_v5', () => new THREE.PlaneGeometry(0.86, 0.56)), monMats[(x + y) % 4]);
            scr.position.set(0, 1.00, zOff + 0.032);
            const led = new THREE.Mesh(sharedGeo('wmon_led', () => new THREE.BoxGeometry(0.05, 0.012, 0.01)), ledCyanMat);
            led.position.set(0.36, 0.69, zOff + 0.032);
            wg.add(bezel, scr, led);
            if (at(x - 1, y) !== ch) addPoint(cx + 0.5, 1.2, cz + 1.3 * zDir, 0x4cc2ee, 1.8, 6.5);
          } else if (ch === 'N') {
            const frameN = new THREE.Mesh(roundedSlabGeo(0.68, 0.72, 0.04, 0.025, 0.007), brassMat);
            frameN.position.set(0, 1.02, zOff);
            const faceN = new THREE.Mesh(sharedGeo('emb_face', () => new THREE.PlaneGeometry(0.60, 0.64)), embMat);
            faceN.position.set(0, 1.02, zOff + 0.023);
            const pinG = sharedGeo('emb_pin', () => new THREE.CylinderGeometry(0.014, 0.014, 0.05, 8));
            for (const [px, py] of [[-0.25, 0.27], [0.25, 0.27], [-0.25, -0.27], [0.25, -0.27]]) {
              const pin = new THREE.Mesh(pinG, chromeMat);
              pin.rotation.x = Math.PI / 2;
              pin.position.set(px, 1.02 + py, zOff - 0.015);
              wg.add(pin);
            }
            wg.add(frameN, faceN);
          } else if (ch === 'J') {
            const box = new THREE.Mesh(roundedSlabGeo(0.48, 0.64, 0.16, 0.03, 0.01), darkMetal);
            box.position.set(0, 0.94, zOff + 0.04);
            const stripe = new THREE.Mesh(sharedGeo('j_str', () => new THREE.BoxGeometry(0.42, 0.05, 0.015)), ledAmberMat);
            stripe.position.set(0, 1.18, zOff + 0.125);
            const gauge = new THREE.Mesh(sharedGeo('j_g', () => new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14)), whiteTopMat);
            gauge.rotation.x = Math.PI / 2; gauge.position.set(-0.08, 1.00, zOff + 0.125);
            const lever = new THREE.Mesh(sharedGeo('j_lev', () => new THREE.CapsuleGeometry(0.036, 0.24, 6, 10)), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, roughness: 0.32 }));
            lever.position.set(0.14, 0.90, zOff + 0.15);
            lever.rotation.x = 0.45;
            wg.add(box, stripe, gauge, lever);
          } else if (ch === 'A') {
            const pod = new THREE.Mesh(sharedGeo('a_pod', () => new THREE.CylinderGeometry(0.14, 0.16, 0.46, 18)), darkMetal);
            pod.position.set(0, 0.92, zOff + 0.05);
            const lens = new THREE.Mesh(sharedGeo('a_lens', () => new THREE.SphereGeometry(0.11, 14, 10)), glassMat);
            lens.position.set(0, 1.14, zOff + 0.05);
            const ring = new THREE.Mesh(sharedGeo('a_ring', () => new THREE.TorusGeometry(0.145, 0.018, 10, 24)), ledCyanMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.set(0, 1.14, zOff + 0.05);
            wg.add(pod, lens, ring);
          }
          continue;
        }

        // 床デカール
        if (ch === 'r') {
          const rug = new THREE.Mesh(sharedGeo('rug_tile', () => new THREE.BoxGeometry(1.0, 0.018, 1.0)), rugMat);
          rug.position.set(cx, 0.009, cz);
          rug.receiveShadow = true;
          floorGroup.add(rug);
          continue;
        }
        if (ch === 'k') {
          const cab = new THREE.Mesh(sharedGeo('cab_cyl', () => new THREE.CylinderGeometry(0.04, 0.04, 1.0, 8)), cableMat);
          cab.rotation.x = Math.PI / 2;
          cab.position.set(cx, 0.02, cz);
          floorGroup.add(cab);
          continue;
        }
        if (ch === 'p') {
          const sheetG = sharedGeo('fl_sheet', () => new THREE.PlaneGeometry(0.24, 0.31));
          for (let k = 0; k < 2; k++) {
            const sheet = new THREE.Mesh(sheetG, paperMat);
            sheet.rotation.x = -Math.PI / 2;
            sheet.rotation.z = k * 1.1 + x;
            sheet.position.set(cx + (k ? 0.14 : -0.14), 0.015, cz + (k ? -0.1 : 0.12));
            floorGroup.add(sheet);
          }
          continue;
        }
        if (ch === 'w') {
          const pud = new THREE.Mesh(sharedGeo('puddle', () => new THREE.CircleGeometry(0.36, 20)), new THREE.MeshStandardMaterial({ color: 0x264463, roughness: 0.06, metalness: 0.78, transparent: true, opacity: 0.72 }));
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

        // ========== 超高精細3D建築家具・プロップ群（全家具が部屋・壁・机に合わせて自動整列！） ==========
        const vHash = (x * 7 + y * 13) >>> 0;
        if (ch === 'T') {
          const plinthT = new THREE.Mesh(roundedSlabGeo(0.94, 0.12, 0.78, 0.06, 0.014), obsidianMat);
          plinthT.position.set(cx, 0.06, cz);
          const base = new THREE.Mesh(roundedSlabGeo(0.86, 0.76, 0.68, 0.05, 0.016), darkMetal);
          base.position.set(cx, 0.46, cz); base.castShadow = true;
          const deck = new THREE.Mesh(roundedSlabGeo(0.94, 0.055, 0.78, 0.05, 0.01), obsidianMat);
          deck.position.set(cx, 0.87, cz);
          const trim = new THREE.Mesh(roundedSlabGeo(0.96, 0.022, 0.80, 0.05, 0.005), ledCyanMat);
          trim.position.set(cx, 0.84, cz);
          const pad = new THREE.Mesh(sharedGeo('t_pad', () => new THREE.PlaneGeometry(0.76, 0.24)), monMats[0]);
          pad.rotation.x = -Math.PI / 2 + 0.14; pad.position.set(cx, 0.905, cz + 0.18);
          floorGroup.add(plinthT, base, deck, trim, pad);
          if (at(x - 1, y) !== 'T') {
            const span = at(x + 1, y) === 'T' ? 0.5 : 0;
            const emitter = new THREE.Mesh(sharedGeo('t_emit', () => new THREE.CylinderGeometry(0.18, 0.24, 0.06, 20)), chromeMat);
            emitter.position.set(cx + span, 0.92, cz - 0.04);
            const lens = new THREE.Mesh(sharedGeo('t_lens', () => new THREE.CircleGeometry(0.15, 20)), ledCyanMat);
            lens.rotation.x = -Math.PI / 2; lens.position.set(cx + span, 0.952, cz - 0.04);
            floorGroup.add(emitter, lens);
            const holo = new THREE.Group();
            holo.position.set(cx + span, 1.50, cz - 0.04);
            const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.018, 12, 36), new THREE.MeshBasicMaterial({ color: 0x4cc2ee, transparent: true, opacity: 0.9 }));
            const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.014, 12, 32), new THREE.MeshBasicMaterial({ color: 0x9ce8ff, transparent: true, opacity: 0.75 }));
            r2.rotation.x = Math.PI / 3;
            const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xd4f7ff, wireframe: true }));
            holo.add(r1, r2, core);
            floorGroup.add(holo);
            const pl = addPoint(cx + span, 1.65, cz, 0x4cc2ee, 3.6, 9.5);
            animatedProps.push({ kind: 'holo', holo, r1, r2, core, pl });
          }
        } else if (ch === 'S') {
          // 液冷AI GPUコンピュートラック（コールドアイル通路側へ自動整列！）
          const g = makePropGroup(cx, cz, propYaw(x, y, 'S'));
          const rack = new THREE.Mesh(srvRackGeo, obsidianMat);
          rack.position.set(0, 0.83, 0); rack.castShadow = true; rack.receiveShadow = true;
          const face = new THREE.Mesh(srvFaceGeo, srvMat);
          face.position.set(0, 0.84, 0.422);
          const railL = new THREE.Mesh(sharedGeo('srv_rail', () => new THREE.BoxGeometry(0.032, 1.54, 0.04)), brushedSteel);
          railL.position.set(-0.39, 0.84, 0.425);
          const railR = new THREE.Mesh(sharedGeo('srv_rail', () => new THREE.BoxGeometry(0.032, 1.54, 0.04)), brushedSteel);
          railR.position.set(0.39, 0.84, 0.425);
          const pipeG = sharedGeo('srv_pipe', () => new THREE.CylinderGeometry(0.028, 0.028, 0.76, 10));
          const pipe1 = new THREE.Mesh(pipeG, chromeMat); pipe1.rotation.z = Math.PI / 2; pipe1.position.set(0, 1.69, -0.14);
          const pipe2 = new THREE.Mesh(pipeG, brassMat); pipe2.rotation.z = Math.PI / 2; pipe2.position.set(0, 1.69, 0.10);
          g.add(rack, face, railL, railR, pipe1, pipe2);
          for (let b = 0; b < 5; b++) {
            const by = 0.28 + b * 0.28;
            const blade = new THREE.Mesh(srvBladeGeo, darkMetal); blade.position.set(0, by, 0.43);
            const hL = new THREE.Mesh(srvHandleGeo, brushedSteel); hL.position.set(-0.34, by, 0.455);
            const hR = new THREE.Mesh(srvHandleGeo, brushedSteel); hR.position.set(0.34, by, 0.455);
            const led = new THREE.Mesh(sharedGeo('srv_led', () => new THREE.BoxGeometry(0.07, 0.016, 0.01)), (b + vHash) % 4 === 0 ? ledAmberMat : ledCyanMat);
            led.position.set(0.24, by + 0.03, 0.456);
            g.add(blade, hL, hR, led);
          }
        } else if (ch === 'D') {
          // ワークステーション机（ペア椅子・壁配置に合わせて自動整列）
          const g = makePropGroup(cx, cz, propYaw(x, y, 'D'));
          const top = new THREE.Mesh(deskTopGeo, deskTopMat);
          top.position.set(0, 0.69, 0); top.castShadow = true; top.receiveShadow = true;
          const apron = new THREE.Mesh(deskApronGeo, frameIron);
          apron.position.set(0, 0.645, 0);
          const legL1 = new THREE.Mesh(deskLegGeo, brushedSteel); legL1.position.set(-0.41, 0.33, -0.30);
          const legL2 = new THREE.Mesh(deskLegGeo, brushedSteel); legL2.position.set(-0.41, 0.33, 0.30);
          const foot1 = new THREE.Mesh(deskFootGeo, chromeMat); foot1.position.set(-0.41, 0.009, -0.30);
          const foot2 = new THREE.Mesh(deskFootGeo, chromeMat); foot2.position.set(-0.41, 0.009, 0.30);
          const drawer = new THREE.Mesh(deskDrawerGeo, obsidianMat); drawer.position.set(0.28, 0.34, 0); drawer.castShadow = true;
          g.add(top, apron, legL1, legL2, foot1, foot2, drawer);
          for (let dr = 0; dr < 3; dr++) {
            const pull = new THREE.Mesh(drawerPullGeo, chromeMat);
            pull.position.set(0.28, 0.19 + dr * 0.16, 0.318);
            g.add(pull);
          }
          const dMat = new THREE.Mesh(deskMatGeo, darkLeatherMat); dMat.position.set(-0.06, 0.718, 0.12);
          const mFoot = new THREE.Mesh(monFootGeo, brushedSteel); mFoot.position.set(-0.06, 0.722, -0.18);
          const mStand = new THREE.Mesh(monStandGeo, brushedSteel); mStand.position.set(-0.06, 0.805, -0.20); mStand.rotation.x = -0.14;
          const mBody = new THREE.Mesh(monBodyGeo, obsidianMat); mBody.position.set(-0.06, 0.96, -0.16); mBody.rotation.x = 0.06; mBody.castShadow = true;
          const mScr = new THREE.Mesh(monScrGeo, monMats[vHash % 4]); mScr.position.set(-0.06, 0.96, -0.140); mScr.rotation.x = 0.06;
          const mLed = new THREE.Mesh(sharedGeo('m_led', () => new THREE.BoxGeometry(0.024, 0.007, 0.006)), ledCyanMat);
          mLed.position.set(0.20, 0.795, -0.135);
          const kb = new THREE.Mesh(keybGeo, keybMat); kb.position.set(-0.10, 0.728, 0.12);
          const kbKeys = new THREE.Mesh(keybKeysGeo, darkMetal); kbKeys.position.set(-0.10, 0.737, 0.12);
          const ms = new THREE.Mesh(mouseGeo, keybMat); ms.scale.set(0.85, 0.45, 1.35); ms.position.set(0.14, 0.73, 0.13);
          g.add(dMat, mFoot, mStand, mBody, mScr, mLed, kb, kbKeys, ms);
          const varId = vHash % 4;
          if (varId === 0) {
            const cst = new THREE.Mesh(coasterGeo, woodMat); cst.position.set(0.30, 0.718, 0.18);
            const mug = new THREE.Mesh(mugGeo, mugMat); mug.position.set(0.30, 0.762, 0.18);
            const hnd = new THREE.Mesh(mugHandleGeo, mugMat); hnd.rotation.z = -Math.PI / 2; hnd.position.set(0.336, 0.762, 0.18);
            const cof = new THREE.Mesh(mugCoffeeGeo, coffeeMat); cof.rotation.x = -Math.PI / 2; cof.position.set(0.30, 0.798, 0.18);
            g.add(cst, mug, hnd, cof);
          } else if (varId === 1) {
            const st1 = new THREE.Mesh(sharedGeo('d_paper', () => new THREE.BoxGeometry(0.18, 0.022, 0.24)), paperMat);
            st1.position.set(0.30, 0.726, 0.08); st1.rotation.y = 0.16;
            const nb = new THREE.Mesh(sharedGeo('d_nb', () => new THREE.BoxGeometry(0.13, 0.016, 0.18)), bookMats[0]);
            nb.position.set(0.28, 0.745, 0.09); nb.rotation.y = -0.12;
            const pen = new THREE.Mesh(sharedGeo('d_pen', () => new THREE.CylinderGeometry(0.005, 0.004, 0.14, 8)), chromeMat);
            pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.35; pen.position.set(0.27, 0.758, 0.09);
            g.add(st1, nb, pen);
          } else if (varId === 2) {
            const lBase = new THREE.Mesh(sharedGeo('dl_base', () => new THREE.CylinderGeometry(0.062, 0.072, 0.02, 14)), obsidianMat);
            lBase.position.set(0.33, 0.724, -0.19);
            const lArm1 = new THREE.Mesh(sharedGeo('dl_a1', () => new THREE.CylinderGeometry(0.01, 0.01, 0.22, 8)), brassMat);
            lArm1.position.set(0.35, 0.82, -0.20); lArm1.rotation.z = -0.22;
            const lJoint = new THREE.Mesh(sharedGeo('dl_j', () => new THREE.SphereGeometry(0.018, 10, 8)), obsidianMat);
            lJoint.position.set(0.37, 0.92, -0.20);
            const lArm2 = new THREE.Mesh(sharedGeo('dl_a2', () => new THREE.CylinderGeometry(0.009, 0.009, 0.20, 8)), brassMat);
            lArm2.position.set(0.31, 0.99, -0.17); lArm2.rotation.z = 0.58; lArm2.rotation.x = 0.22;
            const lShade = new THREE.Mesh(sharedGeo('dl_sh', () => new THREE.ConeGeometry(0.078, 0.095, 16)), obsidianMat);
            lShade.position.set(0.24, 1.03, -0.14); lShade.rotation.z = 0.42;
            const lBulb = new THREE.Mesh(sharedGeo('dl_b', () => new THREE.SphereGeometry(0.036, 10, 8)), lampGlowMat);
            lBulb.position.set(0.22, 1.00, -0.14);
            g.add(lBase, lArm1, lJoint, lArm2, lShade, lBulb);
          } else {
            const lpGrp = new THREE.Group();
            lpGrp.position.set(0.31, 0.722, 0.08);
            lpGrp.rotation.y = -0.35;
            const lpBase = new THREE.Mesh(sharedGeo('lp_b', () => new THREE.BoxGeometry(0.24, 0.012, 0.17)), chromeMat);
            const lpLidGrp = new THREE.Group();
            lpLidGrp.position.set(0, 0.075, -0.085);
            lpLidGrp.rotation.x = -0.24;
            const lpLid = new THREE.Mesh(sharedGeo('lp_l', () => new THREE.BoxGeometry(0.24, 0.155, 0.01)), chromeMat);
            const lpScr = new THREE.Mesh(sharedGeo('lp_s', () => new THREE.PlaneGeometry(0.21, 0.128)), monMats[(vHash + 2) % 4]);
            lpScr.position.z = 0.007;
            lpLidGrp.add(lpLid, lpScr);
            lpGrp.add(lpBase, lpLidGrp);
            g.add(lpGrp);
          }
        } else if (ch === 'G') {
          const gL = at(x - 1, y) === 'G', gR = at(x + 1, y) === 'G';
          const gU = at(x, y - 1) === 'G', gD = at(x, y + 1) === 'G';
          const tbl = new THREE.Mesh(sharedGeo('g_top_v5', () => new THREE.BoxGeometry(1.0, 0.064, 1.0)), woodMat);
          tbl.position.set(cx, 0.70, cz); tbl.castShadow = true; tbl.receiveShadow = true;
          floorGroup.add(tbl);
          if (!gU) { const e = new THREE.Mesh(sharedGeo('g_ex', () => new THREE.BoxGeometry(1.0, 0.068, 0.024)), frameIron); e.position.set(cx, 0.70, cz - 0.50); floorGroup.add(e); }
          if (!gD) { const e = new THREE.Mesh(sharedGeo('g_ex', () => new THREE.BoxGeometry(1.0, 0.068, 0.024)), frameIron); e.position.set(cx, 0.70, cz + 0.50); floorGroup.add(e); }
          if (!gL) { const e = new THREE.Mesh(sharedGeo('g_ez', () => new THREE.BoxGeometry(0.024, 0.068, 1.0)), frameIron); e.position.set(cx - 0.50, 0.70, cz); floorGroup.add(e); }
          if (!gR) { const e = new THREE.Mesh(sharedGeo('g_ez', () => new THREE.BoxGeometry(0.024, 0.068, 1.0)), frameIron); e.position.set(cx + 0.50, 0.70, cz); floorGroup.add(e); }
          const isCornerLeg = (!gL && !gU) || (!gR && !gU) || (!gL && !gD) || (!gR && !gD);
          if (isCornerLeg) {
            const lx = cx + (!gL ? -0.34 : 0.34);
            const lz = cz + (!gU ? -0.34 : 0.34);
            const leg = new THREE.Mesh(sharedGeo('g_leg', () => new THREE.CylinderGeometry(0.036, 0.026, 0.67, 12)), frameIron);
            leg.position.set(lx, 0.335, lz); leg.castShadow = true;
            const foot = new THREE.Mesh(sharedGeo('g_foot', () => new THREE.CylinderGeometry(0.045, 0.048, 0.02, 12)), brassMat);
            foot.position.set(lx, 0.01, lz);
            floorGroup.add(leg, foot);
          }
          if (gL && gR) {
            const chn = new THREE.Mesh(sharedGeo('g_chn', () => new THREE.BoxGeometry(0.96, 0.014, 0.14)), frameIron);
            chn.position.set(cx, 0.738, cz + (gD ? 0.43 : gU ? -0.43 : 0));
            floorGroup.add(chn);
          }
          if ((x + y) % 3 === 0) {
            const fld = new THREE.Mesh(sharedGeo('g_fld', () => new THREE.BoxGeometry(0.24, 0.014, 0.30)), bookMats[(x + y) % bookMats.length]);
            fld.position.set(cx + 0.14, 0.742, cz + (gU ? 0.18 : -0.18)); fld.rotation.y = 0.12;
            floorGroup.add(fld);
          } else if ((x + y) % 3 === 1) {
            const car = new THREE.Mesh(sharedGeo('g_car', () => new THREE.CylinderGeometry(0.036, 0.055, 0.19, 14)), labGlassMat);
            car.position.set(cx, 0.83, cz);
            const cup = new THREE.Mesh(sharedGeo('g_cup', () => new THREE.CylinderGeometry(0.026, 0.022, 0.075, 12)), labGlassMat);
            cup.position.set(cx + 0.12, 0.775, cz + 0.08);
            floorGroup.add(car, cup);
          } else if (!gL || !gR) {
            const spk = new THREE.Mesh(sharedGeo('g_spk', () => new THREE.CylinderGeometry(0.11, 0.12, 0.035, 6)), obsidianMat);
            spk.position.set(cx, 0.752, cz);
            const sLed = new THREE.Mesh(sharedGeo('g_sled', () => new THREE.RingGeometry(0.04, 0.055, 16)), ledCyanMat);
            sLed.rotation.x = -Math.PI / 2; sLed.position.set(cx, 0.771, cz);
            floorGroup.add(spk, sLed);
          }
        } else if (ch === 'B') {
          const g = makePropGroup(cx, cz, propYaw(x, y, 'B'));
          const top = new THREE.Mesh(benchTopGeo, whiteTopMat);
          top.position.set(0, 0.77, 0); top.castShadow = true; top.receiveShadow = true;
          const legL = new THREE.Mesh(sharedGeo('b_leg', () => new THREE.BoxGeometry(0.05, 0.74, 0.72)), frameIron); legL.position.set(-0.43, 0.37, 0);
          const legR = new THREE.Mesh(sharedGeo('b_leg', () => new THREE.BoxGeometry(0.05, 0.74, 0.72)), frameIron); legR.position.set(0.43, 0.37, 0);
          const shelf = new THREE.Mesh(sharedGeo('b_sh', () => new THREE.BoxGeometry(0.84, 0.035, 0.64)), darkMetal); shelf.position.set(0, 0.22, 0);
          const mBase = new THREE.Mesh(sharedGeo('mic_b', () => new THREE.BoxGeometry(0.14, 0.025, 0.18)), obsidianMat); mBase.position.set(-0.22, 0.81, -0.04);
          const mArm = new THREE.Mesh(sharedGeo('mic_a', () => new THREE.BoxGeometry(0.032, 0.22, 0.04)), chromeMat); mArm.position.set(-0.22, 0.92, -0.10); mArm.rotation.x = 0.18;
          const mStg = new THREE.Mesh(sharedGeo('mic_s', () => new THREE.BoxGeometry(0.10, 0.012, 0.10)), obsidianMat); mStg.position.set(-0.22, 0.89, -0.03);
          const mTube = new THREE.Mesh(sharedGeo('mic_t', () => new THREE.CylinderGeometry(0.018, 0.022, 0.16, 10)), whiteTopMat); mTube.position.set(-0.22, 1.03, -0.04); mTube.rotation.x = -0.35;
          const rackB = new THREE.Mesh(sharedGeo('tt_r', () => new THREE.BoxGeometry(0.22, 0.09, 0.08)), brushedSteel); rackB.position.set(0.16, 0.84, -0.10);
          const tubeG = sharedGeo('tt_g', () => new THREE.CylinderGeometry(0.013, 0.013, 0.14, 10));
          const tt1 = new THREE.Mesh(tubeG, labGlassMat); tt1.position.set(0.10, 0.89, -0.10);
          const tt2 = new THREE.Mesh(tubeG, labGreenMat); tt2.position.set(0.16, 0.89, -0.10);
          const tt3 = new THREE.Mesh(tubeG, labAmberMat); tt3.position.set(0.22, 0.89, -0.10);
          const flask = new THREE.Mesh(sharedGeo('fl_k', () => new THREE.ConeGeometry(0.075, 0.17, 14)), labGlassMat); flask.position.set(0.24, 0.885, 0.14);
          const neck = new THREE.Mesh(sharedGeo('fl_n', () => new THREE.CylinderGeometry(0.022, 0.026, 0.07, 10)), labGlassMat); neck.position.set(0.24, 0.99, 0.14);
          g.add(top, legL, legR, shelf, mBase, mArm, mStg, mTube, rackB, tt1, tt2, tt3, flask, neck);
        } else if (ch === 'P') {
          const standLegG = sharedGeo('ps_leg', () => new THREE.CylinderGeometry(0.016, 0.013, 0.26, 8));
          for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2 + Math.PI / 4;
            const sl = new THREE.Mesh(standLegG, woodMat);
            sl.position.set(cx + Math.cos(ang) * 0.18, 0.13, cz + Math.sin(ang) * 0.18);
            floorGroup.add(sl);
          }
          const pot = new THREE.Mesh(planterPotGeo(), potMat);
          pot.position.set(cx, 0.08, cz); pot.castShadow = true;
          const soil = new THREE.Mesh(sharedGeo('soil_d', () => new THREE.CircleGeometry(0.19, 16)), soilMat);
          soil.rotation.x = -Math.PI / 2; soil.position.set(cx, 0.42, cz);
          floorGroup.add(pot, soil);
          const stemG = sharedGeo('p_stem', () => new THREE.CylinderGeometry(0.012, 0.02, 0.42, 8));
          for (let s = 0; s < 3; s++) {
            const a = (s * Math.PI * 2) / 3 + (vHash % 5) * 0.3;
            const st = new THREE.Mesh(stemG, soilMat);
            st.position.set(cx + Math.cos(a) * 0.05, 0.60, cz + Math.sin(a) * 0.05);
            st.rotation.z = -Math.cos(a) * 0.18;
            st.rotation.x = Math.sin(a) * 0.18;
            floorGroup.add(st);
          }
          for (let i = 0; i < 14; i++) {
            const tier = i < 7 ? 0 : 1;
            const ang = (i * 2.39996) + (vHash % 7) * 0.4;
            const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? plantMat : plantLightMat);
            const hBase = tier === 0 ? 0.64 : 0.80;
            const sc = tier === 0 ? 1.05 : 0.82;
            leaf.scale.set(sc, sc, sc);
            leaf.position.set(cx + Math.cos(ang) * 0.04, hBase + (i % 3) * 0.03, cz + Math.sin(ang) * 0.04);
            leaf.rotation.order = 'YXZ';
            leaf.rotation.y = ang;
            leaf.rotation.x = tier === 0 ? 0.78 : 0.48;
            leaf.castShadow = true;
            floorGroup.add(leaf);
          }
        } else if (ch === '=') {
          // ミッドセンチュリー・ラウンジソファ（部屋の中央・ラグ側へ自動整列＋回転後も両端に肘掛け＆クッション正確配置）
          const yaw = propYaw(x, y, '=');
          const g = makePropGroup(cx, cz, yaw);
          const plinthS = new THREE.Mesh(sofaPlinthGeo, woodMat); plinthS.position.set(0, 0.16, 0.02); plinthS.castShadow = true;
          const sL = new THREE.Mesh(sofaSeatGeo, sofaCushionMat); sL.position.set(-0.24, 0.29, 0.05); sL.castShadow = true;
          const sR = new THREE.Mesh(sofaSeatGeo, sofaCushionMat); sR.position.set(0.24, 0.29, 0.05); sR.castShadow = true;
          const bL = new THREE.Mesh(sofaBackGeo, sofaMat); bL.position.set(-0.24, 0.56, -0.26); bL.rotation.x = -0.12; bL.castShadow = true;
          const bR = new THREE.Mesh(sofaBackGeo, sofaMat); bR.position.set(0.24, 0.56, -0.26); bR.rotation.x = -0.12; bR.castShadow = true;
          const legG = sharedGeo('sf_leg', () => new THREE.CylinderGeometry(0.022, 0.014, 0.13, 8));
          const l1 = new THREE.Mesh(legG, brassMat); l1.position.set(-0.40, 0.065, 0.28); l1.rotation.z = 0.12;
          const l2 = new THREE.Mesh(legG, brassMat); l2.position.set(0.40, 0.065, 0.28); l2.rotation.z = -0.12;
          const l3 = new THREE.Mesh(legG, brassMat); l3.position.set(-0.40, 0.065, -0.28);
          const l4 = new THREE.Mesh(legG, brassMat); l4.position.set(0.40, 0.065, -0.28);
          g.add(plinthS, sL, sR, bL, bR, l1, l2, l3, l4);
          const rdx = Math.round(Math.cos(yaw)), rdz = -Math.round(Math.sin(yaw));
          if (at(x - rdx, y - rdz) !== '=') {
            const armL = new THREE.Mesh(sofaArmGeo, sofaMat); armL.position.set(-0.44, 0.39, 0); armL.castShadow = true;
            const pil = new THREE.Mesh(pillowGeo, pillowWarmMat); pil.position.set(-0.26, 0.46, -0.08); pil.rotation.set(-0.2, 0.42, 0.18);
            g.add(armL, pil);
          }
          if (at(x + rdx, y + rdz) !== '=') {
            const armR = new THREE.Mesh(sofaArmGeo, sofaMat); armR.position.set(0.44, 0.39, 0); armR.castShadow = true;
            const pil = new THREE.Mesh(pillowGeo, pillowTealMat); pil.position.set(0.26, 0.46, -0.08); pil.rotation.set(-0.2, -0.42, -0.18);
            g.add(armR, pil);
          }
        } else if (ch === 'C') {
          // 5本脚キャスター付きエルゴノミクスチェア（隣接する机・会議テーブルの方を自然に向く！）
          const g = makePropGroup(cx, cz, propYaw(x, y, 'C'));
          const hub = new THREE.Mesh(sharedGeo('ch_hub', () => new THREE.CylinderGeometry(0.042, 0.048, 0.05, 12)), chromeMat);
          hub.position.set(0, 0.065, 0);
          const stem = new THREE.Mesh(chairStemGeo, obsidianMat); stem.position.set(0, 0.24, 0);
          const seat = new THREE.Mesh(chairSeatGeo, darkLeatherMat); seat.position.set(0, 0.44, 0); seat.castShadow = true;
          const spine = new THREE.Mesh(sharedGeo('ch_sp', () => new THREE.BoxGeometry(0.06, 0.30, 0.035)), brushedSteel);
          spine.position.set(0, 0.56, -0.23); spine.rotation.x = -0.12;
          const back = new THREE.Mesh(chairBackGeo, sofaMat); back.position.set(0, 0.70, -0.20); back.rotation.x = -0.09; back.castShadow = true;
          const head = new THREE.Mesh(chairHeadGeo, darkLeatherMat); head.position.set(0, 0.96, -0.22); head.rotation.x = 0.06;
          const apL = new THREE.Mesh(chairArmPostGeo, brushedSteel); apL.position.set(-0.235, 0.52, -0.02);
          const apR = new THREE.Mesh(chairArmPostGeo, brushedSteel); apR.position.set(0.235, 0.52, -0.02);
          const aL = new THREE.Mesh(chairArmGeo, darkLeatherMat); aL.position.set(-0.235, 0.615, 0.01);
          const aR = new THREE.Mesh(chairArmGeo, darkLeatherMat); aR.position.set(0.235, 0.615, 0.01);
          g.add(hub, stem, seat, spine, back, head, apL, apR, aL, aR);
          for (let i = 0; i < 5; i++) {
            const ang = (i * Math.PI * 2) / 5 + 0.3;
            const leg = new THREE.Mesh(chairLegGeo, chromeMat);
            leg.position.set(Math.sin(ang) * 0.12, 0.055, Math.cos(ang) * 0.12);
            leg.rotation.y = ang;
            const wh = new THREE.Mesh(chairWheelGeo, obsidianMat);
            wh.rotation.z = Math.PI / 2;
            wh.position.set(Math.sin(ang) * 0.22, 0.022, Math.cos(ang) * 0.22);
            g.add(leg, wh);
          }
        } else if (ch === 'R') {
          // 縦ルーバー木目レセプションカウンター（来訪者側へ自動整列＋継ぎ目ゼロ大理石一枚天板）
          const yaw = propYaw(x, y, 'R');
          const g = makePropGroup(cx, cz, yaw);
          const cnt = new THREE.Mesh(sharedGeo('r_cnt_v5', () => new THREE.BoxGeometry(1.0, 0.90, 0.72)), woodMat);
          cnt.position.set(0, 0.45, 0); cnt.castShadow = true; cnt.receiveShadow = true;
          const lip = new THREE.Mesh(sharedGeo('r_lip_v5', () => new THREE.BoxGeometry(1.0, 0.055, 0.84)), whiteTopMat);
          lip.position.set(0, 0.955, 0.02); lip.castShadow = true;
          const cove = new THREE.Mesh(sharedGeo('r_cove', () => new THREE.BoxGeometry(1.0, 0.024, 0.04)), ledAmberMat);
          cove.position.set(0, 0.915, 0.37);
          g.add(cnt, lip, cove);
          const slatG = sharedGeo('r_slat', () => new THREE.BoxGeometry(0.045, 0.84, 0.03));
          for (let s = 0; s < 7; s++) {
            const sl = new THREE.Mesh(slatG, deskTopMat);
            sl.position.set(-0.42 + s * 0.14, 0.45, 0.37);
            g.add(sl);
          }
          if (at(x - 1, y) !== 'R') {
            const tab = new THREE.Mesh(sharedGeo('r_tab', () => new THREE.BoxGeometry(0.20, 0.14, 0.016)), obsidianMat);
            tab.position.set(0.18, 1.04, 0.14); tab.rotation.x = -0.35;
            const tScr = new THREE.Mesh(sharedGeo('r_tscr', () => new THREE.PlaneGeometry(0.17, 0.11)), monMats[1]);
            tScr.position.set(0.18, 1.045, 0.15); tScr.rotation.x = -0.35;
            g.add(tab, tScr);
          }
        } else if (ch === 'K') {
          // バリスタ・エスプレッソステーション（壁を背にして部屋側へ自動整列！）
          const g = makePropGroup(cx, cz, propYaw(x, y, 'K'));
          const cab = new THREE.Mesh(roundedSlabGeo(0.92, 0.74, 0.74, 0.03, 0.01), obsidianMat);
          cab.position.set(0, 0.37, 0); cab.castShadow = true;
          const cTop = new THREE.Mesh(roundedSlabGeo(0.96, 0.045, 0.78, 0.03, 0.008), whiteTopMat);
          cTop.position.set(0, 0.76, 0);
          const h1 = new THREE.Mesh(drawerPullGeo, chromeMat); h1.rotation.z = Math.PI / 2; h1.position.set(-0.05, 0.48, 0.38);
          const h2 = new THREE.Mesh(drawerPullGeo, chromeMat); h2.rotation.z = Math.PI / 2; h2.position.set(0.05, 0.48, 0.38);
          const espBody = new THREE.Mesh(roundedSlabGeo(0.42, 0.36, 0.34, 0.03, 0.01), chromeMat); espBody.position.set(-0.10, 0.96, -0.04); espBody.castShadow = true;
          const espTray = new THREE.Mesh(sharedGeo('k_tr', () => new THREE.BoxGeometry(0.40, 0.03, 0.16)), obsidianMat); espTray.position.set(-0.10, 0.795, 0.14);
          const espHead = new THREE.Mesh(sharedGeo('k_hd', () => new THREE.CylinderGeometry(0.042, 0.036, 0.08, 12)), darkMetal); espHead.position.set(-0.10, 0.98, 0.14);
          const espLed = new THREE.Mesh(sharedGeo('k_led', () => new THREE.BoxGeometry(0.14, 0.025, 0.015)), ledAmberMat); espLed.position.set(-0.10, 1.08, 0.135);
          const cup1 = new THREE.Mesh(mugGeo, mugMat); cup1.position.set(0.28, 0.825, 0.08);
          const cup2 = new THREE.Mesh(mugGeo, mugMat); cup2.position.set(0.28, 0.905, 0.08);
          const grnd = new THREE.Mesh(sharedGeo('k_gr', () => new THREE.CylinderGeometry(0.065, 0.08, 0.24, 12)), obsidianMat); grnd.position.set(0.26, 0.90, -0.14);
          g.add(cab, cTop, h1, h2, espBody, espTray, espHead, espLed, cup1, cup2, grnd);
        } else if (ch === 'F') {
          // ウォーターサーバー（壁を背にして給水口が通路側を向く！）
          const g = makePropGroup(cx, cz, propYaw(x, y, 'F'));
          const body = new THREE.Mesh(roundedSlabGeo(0.42, 0.86, 0.42, 0.04, 0.012), whiteTopMat);
          body.position.set(0, 0.43, 0); body.castShadow = true;
          const niche = new THREE.Mesh(sharedGeo('f_ni', () => new THREE.BoxGeometry(0.28, 0.22, 0.08)), obsidianMat); niche.position.set(0, 0.66, 0.18);
          const tapR = new THREE.Mesh(sharedGeo('f_tap', () => new THREE.BoxGeometry(0.035, 0.045, 0.03)), ledRedMat); tapR.position.set(-0.06, 0.74, 0.21);
          const tapB = new THREE.Mesh(sharedGeo('f_tap', () => new THREE.BoxGeometry(0.035, 0.045, 0.03)), ledCyanMat); tapB.position.set(0.06, 0.74, 0.21);
          const collar = new THREE.Mesh(sharedGeo('f_col', () => new THREE.CylinderGeometry(0.14, 0.16, 0.06, 16)), darkMetal); collar.position.set(0, 0.88, 0);
          const jug = new THREE.Mesh(sharedGeo('f_jug', () => new THREE.CylinderGeometry(0.165, 0.165, 0.40, 18)), labGlassMat); jug.position.set(0, 1.11, 0);
          const cupTube = new THREE.Mesh(sharedGeo('f_ct', () => new THREE.CylinderGeometry(0.04, 0.04, 0.34, 12)), chromeMat); cupTube.position.set(0.24, 0.68, 0);
          g.add(body, niche, tapR, tapB, collar, jug, cupTube);
        } else if (ch === 'M') {
          // 業務用複合コピー機（壁を背にして操作パネル・トレイが部屋側を向く！）
          const g = makePropGroup(cx, cz, propYaw(x, y, 'M'));
          const pr = new THREE.Mesh(roundedSlabGeo(0.76, 0.78, 0.66, 0.04, 0.012), whiteTopMat);
          pr.position.set(0, 0.39, 0); pr.castShadow = true;
          const lid = new THREE.Mesh(roundedSlabGeo(0.74, 0.06, 0.62, 0.03, 0.008), obsidianMat); lid.position.set(0, 0.81, -0.01);
          const outPaper = new THREE.Mesh(sharedGeo('m_op', () => new THREE.BoxGeometry(0.32, 0.028, 0.24)), paperMat); outPaper.position.set(-0.10, 0.66, 0.18);
          const panel = new THREE.Mesh(sharedGeo('m_pan', () => new THREE.BoxGeometry(0.24, 0.12, 0.03)), obsidianMat); panel.position.set(0.22, 0.83, 0.30); panel.rotation.x = -0.55;
          const pScr = new THREE.Mesh(sharedGeo('m_scr', () => new THREE.PlaneGeometry(0.19, 0.085)), ledCyanMat); pScr.position.set(0.22, 0.84, 0.314); pScr.rotation.x = -0.55;
          g.add(pr, lid, outPaper, panel, pScr);
          for (let d = 0; d < 3; d++) {
            const tr = new THREE.Mesh(sharedGeo('m_tr', () => new THREE.BoxGeometry(0.62, 0.016, 0.02)), darkMetal);
            tr.position.set(0, 0.14 + d * 0.15, 0.335);
            g.add(tr);
          }
        } else if (ch === 'L') {
          // 建築造作本棚（背板が必ず壁側・本の正面が必ず開けた室内側を向く自動整列！）
          const g = makePropGroup(cx, cz, propYaw(x, y, 'L'));
          const back = new THREE.Mesh(sharedGeo('l_bk', () => new THREE.BoxGeometry(0.88, 1.50, 0.045)), woodMat); back.position.set(0, 0.75, -0.24);
          const sideL = new THREE.Mesh(sharedGeo('l_sd', () => new THREE.BoxGeometry(0.045, 1.50, 0.52)), woodMat); sideL.position.set(-0.42, 0.75, 0); sideL.castShadow = true;
          const sideR = new THREE.Mesh(sharedGeo('l_sd', () => new THREE.BoxGeometry(0.045, 1.50, 0.52)), woodMat); sideR.position.set(0.42, 0.75, 0); sideR.castShadow = true;
          const kick = new THREE.Mesh(sharedGeo('l_kk', () => new THREE.BoxGeometry(0.86, 0.10, 0.46)), obsidianMat); kick.position.set(0, 0.05, -0.01);
          const topP = new THREE.Mesh(roundedSlabGeo(0.94, 0.055, 0.56, 0.02, 0.008), woodMat); topP.position.set(0, 1.51, 0); topP.castShadow = true;
          g.add(back, sideL, sideR, kick, topP);
          const shelfG = sharedGeo('l_sh', () => new THREE.BoxGeometry(0.82, 0.036, 0.48));
          const bookUnitG = sharedGeo('l_bk1', () => new THREE.BoxGeometry(1, 1, 1));
          for (let s = 0; s < 3; s++) {
            const sy = 0.22 + s * 0.43;
            const sh = new THREE.Mesh(shelfG, woodMat); sh.position.set(0, sy, 0);
            g.add(sh);
            if (s === 0) {
              let bx = -0.34;
              for (let b = 0; b < 5; b++) {
                const bw = 0.048 + ((vHash + b) % 3) * 0.012;
                const bh = 0.24 + ((vHash + b * 3) % 4) * 0.026;
                const bk = new THREE.Mesh(bookUnitG, bookMats[(vHash + b) % bookMats.length]);
                bk.scale.set(bw, bh, 0.26);
                bk.position.set(bx + bw / 2, sy + 0.018 + bh / 2, -0.03);
                g.add(bk);
                bx += bw + 0.008;
              }
              for (let st = 0; st < 3; st++) {
                const hb = new THREE.Mesh(bookUnitG, bookMats[(vHash + st + 3) % bookMats.length]);
                hb.scale.set(0.24, 0.042, 0.22);
                hb.position.set(0.22, sy + 0.039 + st * 0.044, -0.02);
                hb.rotation.y = (st - 1) * 0.08;
                g.add(hb);
              }
            } else if (s === 1) {
              let bx = -0.34;
              for (let b = 0; b < 6; b++) {
                const bw = 0.045 + ((vHash + b * 2) % 3) * 0.014;
                const bh = 0.21 + ((vHash + b * 5) % 4) * 0.030;
                const bk = new THREE.Mesh(bookUnitG, bookMats[(vHash + b + 2) % bookMats.length]);
                bk.scale.set(bw, bh, 0.25);
                bk.position.set(bx + bw / 2, sy + 0.018 + bh / 2, -0.04);
                g.add(bk);
                bx += bw + 0.009;
              }
              const lean = new THREE.Mesh(bookUnitG, bookMats[(vHash + 4) % bookMats.length]);
              lean.scale.set(0.048, 0.27, 0.24);
              lean.position.set(bx + 0.07, sy + 0.145, -0.04);
              lean.rotation.z = 0.32;
              g.add(lean);
            } else {
              let bx = -0.34;
              for (let b = 0; b < 5; b++) {
                const bw = 0.05 + ((vHash + b) % 3) * 0.012;
                const bh = 0.21 + ((vHash + b * 7) % 4) * 0.026;
                const bk = new THREE.Mesh(bookUnitG, bookMats[(vHash + b + 5) % bookMats.length]);
                bk.scale.set(bw, bh, 0.25);
                bk.position.set(bx + bw / 2, sy + 0.018 + bh / 2, -0.04);
                g.add(bk);
                bx += bw + 0.008;
              }
              const miniPot = new THREE.Mesh(sharedGeo('l_mp', () => new THREE.CylinderGeometry(0.06, 0.048, 0.09, 12)), potMat);
              miniPot.position.set(0.24, sy + 0.063, 0);
              const miniLf = new THREE.Mesh(sharedGeo('l_ml', () => new THREE.OctahedronGeometry(0.068, 1)), plantLightMat);
              miniLf.scale.set(1.1, 0.85, 1.1); miniLf.position.set(0.24, sy + 0.14, 0);
              g.add(miniPot, miniLf);
            }
          }
          const topBox = new THREE.Mesh(sharedGeo('l_tb', () => new THREE.BoxGeometry(0.28, 0.14, 0.22)), pageEdgeMat);
          topBox.position.set(-0.20, 1.605, -0.04); topBox.rotation.y = 0.08;
          g.add(topBox);
        } else if (ch === 'Q') {
          const b1 = new THREE.Mesh(sharedGeo('q_b1', () => new THREE.BoxGeometry(0.54, 0.42, 0.50)), boxMat);
          b1.position.set(cx - 0.12, 0.21, cz + 0.08); b1.castShadow = true; b1.receiveShadow = true;
          const b2 = new THREE.Mesh(sharedGeo('q_b2', () => new THREE.BoxGeometry(0.40, 0.34, 0.38)), boxMat);
          b2.position.set(cx - 0.08, 0.59, cz + 0.05); b2.rotation.y = 0.22; b2.castShadow = true;
          const pel = new THREE.Mesh(roundedSlabGeo(0.42, 0.22, 0.56, 0.03, 0.012), obsidianMat);
          pel.position.set(cx + 0.24, 0.11, cz - 0.12); pel.rotation.y = -0.14; pel.castShadow = true;
          const latch = new THREE.Mesh(sharedGeo('q_lat', () => new THREE.BoxGeometry(0.06, 0.05, 0.025)), ledAmberMat);
          latch.position.set(cx + 0.24, 0.13, cz + 0.165);
          floorGroup.add(b1, b2, pel, latch);
        } else if (ch === 'U') {
          const bin = new THREE.Mesh(sharedGeo('u_bin', () => new THREE.CylinderGeometry(0.17, 0.135, 0.44, 16)), darkMetal);
          bin.position.set(cx, 0.22, cz); bin.castShadow = true;
          const rim = new THREE.Mesh(sharedGeo('u_rim', () => new THREE.TorusGeometry(0.17, 0.012, 8, 20)), chromeMat);
          rim.rotation.x = Math.PI / 2; rim.position.set(cx, 0.44, cz);
          const inner = new THREE.Mesh(sharedGeo('u_in', () => new THREE.CircleGeometry(0.16, 14)), obsidianMat);
          inner.rotation.x = -Math.PI / 2; inner.position.set(cx, 0.432, cz);
          floorGroup.add(bin, rim, inner);
        } else if (ch === 'X') {
          // 外壁上の出入口は建築的な門型ポータル枠＋頭上EXITサインバーで本格演出！
          const plate = new THREE.Mesh(roundedSlabGeo(0.94, 0.03, 0.86, 0.04, 0.006), frameIron);
          plate.position.set(cx, 0.015, cz);
          const glow = new THREE.Mesh(sharedGeo('x_glow', () => new THREE.BoxGeometry(0.84, 0.012, 0.14)), new THREE.MeshBasicMaterial({ color: th.accent, transparent: true, opacity: 0.72 }));
          glow.position.set(cx, 0.032, cz);
          floorGroup.add(plate, glow);
          if (isPerimeter) {
            const lintel = new THREE.Mesh(sharedGeo('x_lin', () => new THREE.BoxGeometry(1.0, 0.14, 0.56)), frameIron);
            lintel.position.set(cx, outerH - 0.07, cz); lintel.castShadow = true;
            const capX = new THREE.Mesh(sharedGeo('x_cap', () => new THREE.BoxGeometry(1.0, 0.055, 0.58)), wallCapMat);
            capX.position.set(cx, outerH + 0.0275, cz);
            const signIn = new THREE.Mesh(sharedGeo('x_sgn', () => new THREE.BoxGeometry(0.46, 0.045, 0.03)), ledGreenMat);
            signIn.position.set(cx, outerH - 0.07, cz + (isFrontRim ? -0.29 : 0.29));
            floorGroup.add(lintel, capX, signIn);
            if (at(x - 1, y) !== 'X') {
              const jL = new THREE.Mesh(sharedGeo('x_jmb', () => new THREE.BoxGeometry(0.11, outerH, 0.56)), frameIron);
              jL.position.set(cx - 0.445, outerH / 2, cz); jL.castShadow = true;
              floorGroup.add(jL);
            }
            if (at(x + 1, y) !== 'X') {
              const jR = new THREE.Mesh(sharedGeo('x_jmb', () => new THREE.BoxGeometry(0.11, outerH, 0.56)), frameIron);
              jR.position.set(cx + 0.445, outerH / 2, cz); jR.castShadow = true;
              floorGroup.add(jR);
            }
          }
        } else if (ch === 'Y') {
          // 連続2マス一体型・建築階段（段切れ・重複手すりを完全解消し、昇降ステップ＋踊り場＋連続手すりを一体構築）
          if (at(x, y - 1) === 'Y') continue;
          const isDouble = at(x, y + 1) === 'Y';
          const treadG = sharedGeo('y_tr_v5', () => new THREE.BoxGeometry(0.86, 0.055, 0.24));
          const nosG = sharedGeo('y_nos_v5', () => new THREE.BoxGeometry(0.86, 0.014, 0.024));
          const riserG = sharedGeo('y_ris_v5', () => new THREE.BoxGeometry(0.84, 0.14, 0.03));
          if (isDouble) {
            // 南側(z = y+1.9)から北側(z = y+0.1)へ滑らかに昇る7段一体階段＋上部踊り場＋連続斜め手すり
            const steps = 7;
            for (let s = 0; s < steps; s++) {
              const sy = 0.14 + s * 0.16;
              const sz = (y + 1.84) - s * 0.23;
              const tr = new THREE.Mesh(treadG, darkMetal); tr.position.set(cx, sy, sz); tr.castShadow = true; tr.receiveShadow = true;
              const nos = new THREE.Mesh(nosG, brassMat); nos.position.set(cx, sy + 0.032, sz + 0.11);
              const ris = new THREE.Mesh(riserG, obsidianMat); ris.position.set(cx, sy - 0.07, sz + 0.105);
              floorGroup.add(tr, nos, ris);
            }
            // 北側上部の踊り場デッキ＆下部スチール支持梁
            const land = new THREE.Mesh(sharedGeo('y_land', () => new THREE.BoxGeometry(0.88, 0.07, 0.42)), darkMetal);
            land.position.set(cx, 1.24, y + 0.21); land.castShadow = true;
            const lPost = new THREE.Mesh(sharedGeo('y_lp', () => new THREE.BoxGeometry(0.06, 1.22, 0.06)), frameIron);
            const lp1 = lPost; lp1.position.set(cx - 0.39, 0.61, y + 0.06);
            const lp2 = new THREE.Mesh(sharedGeo('y_lp', () => new THREE.BoxGeometry(0.06, 1.22, 0.06)), frameIron); lp2.position.set(cx + 0.39, 0.61, y + 0.06);
            // 両サイドの連続斜め桁（ストリンガー）＆連続クローム手すり（支柱天端にミリ単位で一致）
            const strG = sharedGeo('y_str', () => new THREE.BoxGeometry(0.045, 0.14, 1.94));
            const railBarG = sharedGeo('y_rb2', () => new THREE.CylinderGeometry(0.018, 0.018, 1.98, 10));
            const postG = sharedGeo('y_rp2', () => new THREE.CylinderGeometry(0.014, 0.014, 0.68, 8));
            for (const side of [-0.42, 0.42]) {
              const str = new THREE.Mesh(strG, obsidianMat);
              str.position.set(cx + side, 0.66, y + 1.03); str.rotation.x = 0.597;
              const bar = new THREE.Mesh(railBarG, chromeMat);
              bar.position.set(cx + side, 1.37, y + 1.03); bar.rotation.x = Math.PI / 2 + 0.597;
              const pBot = new THREE.Mesh(postG, chromeMat); pBot.position.set(cx + side, 0.48, y + 1.84);
              const pMid = new THREE.Mesh(postG, chromeMat); pMid.position.set(cx + side, 1.02, y + 1.05);
              const pTop = new THREE.Mesh(postG, chromeMat); pTop.position.set(cx + side, 1.58, y + 0.22);
              floorGroup.add(str, bar, pBot, pMid, pTop);
            }
            floorGroup.add(land, lp1, lp2);
          } else {
            // 屋上などの単一マス出入口階段（コンパクト4段＋連続手すり）
            for (let s = 0; s < 4; s++) {
              const sy = 0.14 + s * 0.16;
              const sz = cz + 0.34 - s * 0.22;
              const tr = new THREE.Mesh(treadG, darkMetal); tr.position.set(cx, sy, sz); tr.castShadow = true;
              const nos = new THREE.Mesh(nosG, brassMat); nos.position.set(cx, sy + 0.032, sz + 0.11);
              floorGroup.add(tr, nos);
            }
            const railPostG = sharedGeo('y_rp', () => new THREE.CylinderGeometry(0.014, 0.014, 0.58, 8));
            const railBarG = sharedGeo('y_rb', () => new THREE.CylinderGeometry(0.018, 0.018, 1.02, 8));
            for (const side of [-0.42, 0.42]) {
              const p1 = new THREE.Mesh(railPostG, chromeMat); p1.position.set(cx + side, 0.44, cz + 0.34);
              const p2 = new THREE.Mesh(railPostG, chromeMat); p2.position.set(cx + side, 0.88, cz - 0.34);
              const bar = new THREE.Mesh(railBarG, chromeMat); bar.position.set(cx + side, 0.96, cz); bar.rotation.x = Math.PI / 2 + 0.56;
              floorGroup.add(p1, p2, bar);
            }
          }
        } else if (ch === 'O') {
          const deck = new THREE.Mesh(roundedSlabGeo(1.0, 0.42, 1.0, 0.03, 0.012), darkMetal); deck.position.set(cx, 0.21, cz);
          const edge = new THREE.Mesh(sharedGeo('o_ed', () => new THREE.BoxGeometry(1.0, 0.045, 0.06)), ledGreenMat); edge.position.set(cx, 0.43, cz + 0.48);
          floorGroup.add(deck, edge);
        }
      }
    }

    if (hasWater) {
      const wDepth = Math.max(1, waterMaxZ - waterMinZ);
      const wMat = new THREE.MeshStandardMaterial({ color: 0x16446b, roughness: 0.1, metalness: 0.84, emissive: 0x0a223a, emissiveIntensity: 0.5 });
      waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, wDepth, 24, 6), wMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(COLS / 2, 0.04, waterMinZ + wDepth / 2);
      floorGroup.add(waterMesh);
    }

    const midY = 3.2;
    addPoint(COLS * 0.25, midY, ROWS * 0.45, th.accent, th.flicker ? 2.6 : 1.6, 15, !!th.flicker);
    addPoint(COLS * 0.75, midY, ROWS * 0.45, th.accent, th.flicker ? 2.4 : 1.5, 15, !!th.flicker);
    if (f.style === 'hall') addPoint(COLS * 0.5, 4.2, 3.2, 0x7ef5b5, 3.8, 16);

    const S = controller.state();
    for (const c of (S && S.f && S.f.noCams ? [] : (f.cams || []))) {
      const cx = c.x + 0.5;
      const cz = c.y + 0.22;
      const mount = new THREE.Group();
      mount.position.set(cx, 1.55, cz);
      const body = new THREE.Mesh(roundedSlabGeo(0.28, 0.16, 0.18, 0.03, 0.01), darkMetal);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x080c14, metalness: 0.9, roughness: 0.1 }));
      lens.rotation.z = Math.PI / 2;
      lens.position.x = 0.16;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), new THREE.MeshBasicMaterial({ color: 0xf06256 }));
      led.position.set(0.08, 0.08, 0);
      mount.add(body, lens, led);
      floorGroup.add(mount);

      const cone = buildVisionCone(CONE_LEN_TILES, CONE_HALF, 0xf06256);
      cone.position.set(cx, 0.05, cz);
      fxGroup.add(cone);
      cams.push({ x: cx, z: cz, rot: Math.PI / 2, mount, led, cone, seeing: false });
    }

    if (player) {
      scene.remove(player);
      disposeAvatar3D(player);
    }
    player = createAvatar3D(look, true);
    scene.add(player);

    const a = f.arrive[arriveKey] || f.arrive.elevator || Object.values(f.arrive)[0];
    playerPos.set(a.x + 0.5, 0, a.y + 0.5);
    playerYaw = DIR_YAW[a.dir || 'down'] ?? 0;
    player.position.copy(playerPos);
    player.rotation.y = playerYaw;
    player.visible = true;

    refreshNpcs();
    buildWeather(f.style, day);
    updateNight();
    snapCameraToPlayer();
    refreshPrompt(true);
    try { renderer.compile(scene, camera); } catch (_) {}
  }

  function updateNight() {
    const S = controller.state();
    if (!S || !floor) return;
    const th = ROOM_THEMES[floor.style] || ROOM_THEMES.f38;
    if (day) { renderer.toneMappingExposure = 1.44; return; }
    const t = THREE.MathUtils.clamp((S.clock - 21 * 60) / (5 * 60), 0, 1);
    renderer.toneMappingExposure = 1.4 - 0.14 * t;
    hemiLight.intensity = th.ambI * (1 - 0.16 * t);
  }

  function refreshNpcs() {
    clearNpcs();
    if (!floor) return;
    const S = controller.state();
    for (const n of (floor.npcs || [])) {
      if (n.when && !n.when(S)) continue;
      const mesh = createAvatar3D(n.look, false);
      mesh.position.set(n.x + 0.5, 0, n.y + 0.5);
      mesh.rotation.y = DIR_YAW[n.dir] ?? 0;
      npcGroup.add(mesh);
      const npc = {
        ...n,
        mesh,
        pos: mesh.position,
        yaw: mesh.rotation.y,
        speed: 0,
        cone: null,
        coneRot: DIR_ANGLE[n.dir] ?? Math.PI / 2,
      };
      if (n.patrol) Object.assign(npc, { pi: 1, wait: 0 });
      if (n.eyes) {
        npc.cone = buildVisionCone((n.eyes.len || 128) / 32, n.eyes.half || 0.32, 0xf3ae4e);
        npc.cone.position.set(n.x + 0.5, 0.05, n.y + 0.5);
        fxGroup.add(npc.cone);
      }
      npcs.push(npc);
    }
    rebuildArTags();
  }

  /* ---------- デトロイト式3D視覚スキャン＆画面内クランプ付きフローティングARタグ ---------- */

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

    for (const n of npcs) {
      if (!controller.interactive({ kind: 'npc', id: n.id, npc: n })) continue;
      const tr = controller.traceTag ? controller.traceTag(n.id) : null;
      const cost = controller.cost({ kind: 'npc', id: n.id, npc: n });
      const nm = (controller.labelOf && controller.labelOf(n.id)) || n.label || '';
      if (!nm && !tr && !cost) continue;
      const faceHtml = PAINTED_LOOKS.has(n.look)
        ? `<img class="w3d-av" src="./art/face-${n.look}.webp" alt="">`
        : '';
      const badge = tr === 'ready' ? '<span class="w3d-pill is-gold">★ 照合反応</span>'
        : tr === 'trace' ? '<span class="w3d-pill is-cyan">◈ 痕跡反応</span>'
        : cost ? `<span class="w3d-pill is-amber">${cost}分</span>` : '';
      const elTag = makeArEl(`${faceHtml}<span class="w3d-tag-txt"><b>${esc(nm)}</b>${badge}</span>`, 'is-npc' + (tr ? ` is-${tr}` : ''));
      arTags.push({ kind: 'npc', ref: n, el: elTag, tr, cost, offsetY: 2.02, alwaysNear: true });
    }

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
      arTags.push({ kind: 'obj', x: cx, z: cz, el: elTag, offsetY: 1.55, alwaysNear: true, nearDist: cost ? 7.0 : 4.4 });
    }

    clearScanVisuals();
    if (!scanOn) return;
    scanGroup.visible = true;
    scanPulseT = 0;

    const addBeacon = (cx, cz, bw, bd, colHex) => {
      const grp = new THREE.Group();
      grp.position.set(cx, 0, cz);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(bw, bd) * 0.42, Math.max(bw, bd) * 0.5, 28),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.24, 2.2, 16, 1, true),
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
      scene.fog.color.setHex(next ? 0x051a2e : (day ? 0x263854 : th.fog));
      hemiLight.color.setHex(next ? 0x58ccf2 : (day ? 0xf2f7ff : th.amb));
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

  /* ---------- 連続円形スライディング衝突判定＆ノン・グリッド経路探索 ---------- */

  const tileAt = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS || !floor ? '#' : floor.rows[y][x]);
  const isSolidTile = (x, y) => SOLID.has(tileAt(x, y));

  const npcAtCell = (x, y) => npcs.find(n => Math.floor(n.pos.x) === x && Math.floor(n.pos.z) === y) || null;
  const objectAtCell = (x, y) => {
    if (!floor) return null;
    const S = controller.state();
    return floor.objects.find(o => (!o.when || o.when(S)) && x >= o.x && x < o.x + (o.w || 1) && y >= o.y && y < o.y + (o.h || 1)) || null;
  };
  const cellBlocked = (x, y, ignoreNpcId = null) =>
    isSolidTile(x, y) || npcs.some(n => n.id !== ignoreNpcId && Math.floor(n.pos.x) === x && Math.floor(n.pos.z) === y);

  function resolveCollisions(pos, radius = PLAYER_RADIUS) {
    let x = THREE.MathUtils.clamp(pos.x, radius + 0.05, COLS - radius - 0.05);
    let z = THREE.MathUtils.clamp(pos.z, radius + 0.05, ROWS - radius - 0.05);

    for (let iter = 0; iter < 2; iter++) {
      const minX = Math.floor(x - radius) - 1;
      const maxX = Math.floor(x + radius) + 1;
      const minZ = Math.floor(z - radius) - 1;
      const maxZ = Math.floor(z + radius) + 1;
      for (let ty = minZ; ty <= maxZ; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          if (!isSolidTile(tx, ty)) continue;
          const cx = Math.max(tx, Math.min(x, tx + 1));
          const cz = Math.max(ty, Math.min(z, ty + 1));
          const dx = x - cx;
          const dz = z - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < radius * radius) {
            if (d2 > 1e-8) {
              const d = Math.sqrt(d2);
              const push = radius - d;
              x += (dx / d) * push;
              z += (dz / d) * push;
            } else {
              const left = x - tx, right = tx + 1 - x;
              const top = z - ty, bot = ty + 1 - z;
              const m = Math.min(left, right, top, bot);
              if (m === left) x = tx - radius;
              else if (m === right) x = tx + 1 + radius;
              else if (m === top) z = ty - radius;
              else z = ty + 1 + radius;
            }
          }
        }
      }
      const minNpcD = radius + NPC_RADIUS;
      for (const n of npcs) {
        const dx = x - n.pos.x;
        const dz = z - n.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < minNpcD * minNpcD) {
          const d = Math.sqrt(Math.max(1e-6, d2));
          const push = minNpcD - d;
          x += (dx / d) * push;
          z += (dz / d) * push;
        }
      }
    }
    pos.x = x;
    pos.z = z;
  }

  function isFreePoint(x, z, r = PLAYER_RADIUS, ignoreNpcId = null) {
    if (x < r || z < r || x > COLS - r || z > ROWS - r) return false;
    const minX = Math.floor(x - r);
    const maxX = Math.floor(x + r);
    const minZ = Math.floor(z - r);
    const maxZ = Math.floor(z + r);
    for (let ty = minZ; ty <= maxZ; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (!isSolidTile(tx, ty)) continue;
        const cx = Math.max(tx, Math.min(x, tx + 1));
        const cz = Math.max(ty, Math.min(z, ty + 1));
        const dx = x - cx, dz = z - cz;
        if (dx * dx + dz * dz < r * r) return false;
      }
    }
    const minNpcD = r + NPC_RADIUS * 0.88;
    for (const n of npcs) {
      if (n.id === ignoreNpcId) continue;
      const dx = x - n.pos.x, dz = z - n.pos.z;
      if (dx * dx + dz * dz < minNpcD * minNpcD) return false;
    }
    return true;
  }

  function hasClearLine(x0, z0, x1, z1, r = PLAYER_RADIUS + 0.03, ignoreNpcId = null) {
    const dist = Math.hypot(x1 - x0, z1 - z0);
    if (dist < 0.08) return true;
    const steps = Math.ceil(dist / 0.16);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!isFreePoint(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, r, ignoreNpcId)) return false;
    }
    return true;
  }

  function smoothWaypoints(rawPts, ignoreNpcId = null) {
    if (rawPts.length <= 1) return rawPts;
    const out = [];
    let cur = { x: playerPos.x, z: playerPos.z };
    let i = 0;
    while (i < rawPts.length) {
      let far = i;
      for (let j = rawPts.length - 1; j > i; j--) {
        if (hasClearLine(cur.x, cur.z, rawPts[j].x, rawPts[j].z, PLAYER_RADIUS + 0.03, ignoreNpcId)) {
          far = j;
          break;
        }
      }
      out.push(rawPts[far]);
      cur = rawPts[far];
      i = far + 1;
    }
    return out;
  }

  function objEdgeDist(o, px, pz) {
    const ow = o.w || 1, oh = o.h || 1;
    const cx = Math.max(o.x, Math.min(px, o.x + ow));
    const cz = Math.max(o.y, Math.min(pz, o.y + oh));
    return { dist: Math.hypot(px - cx, pz - cz), cx: o.x + ow / 2, cz: o.y + oh / 2 };
  }

  function hasWallBetween(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    if (d < 0.25) return false;
    const steps = Math.ceil(d / 0.22);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const tx = Math.floor(x0 + (x1 - x0) * t);
      const ty = Math.floor(z0 + (z1 - z0) * t);
      if (WALLISH.has(tileAt(tx, ty))) return true;
    }
    return false;
  }

  function target() {
    if (!floor) return null;
    const S = controller.state();
    let best = null;
    let bestScore = Infinity;

    for (const n of npcs) {
      const dx = n.pos.x - playerPos.x;
      const dz = n.pos.z - playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d > 1.6) continue;
      if (hasWallBetween(playerPos.x, playerPos.z, n.pos.x, n.pos.z)) continue;
      const cand = { kind: 'npc', id: n.id, npc: n };
      const inter = controller.interactive(cand);
      const ang = Math.abs(wrapAngle(Math.atan2(dx, dz) - playerYaw));
      const score = d - Math.cos(ang) * 0.52 + (inter ? -0.25 : 4.0);
      if (score < bestScore) { bestScore = score; best = cand; }
    }

    for (const o of (floor.objects || [])) {
      if (o.when && !o.when(S)) continue;
      const { dist, cx, cz } = objEdgeDist(o, playerPos.x, playerPos.z);
      if (dist > 0.98) continue;
      const cand = { kind: 'object', id: o.id, obj: o };
      const inter = controller.interactive(cand);
      if (!inter) continue;
      const ang = Math.abs(wrapAngle(Math.atan2(cx - playerPos.x, cz - playerPos.z) - playerYaw));
      const score = dist - Math.cos(ang) * 0.45;
      if (score < bestScore) { bestScore = score; best = cand; }
    }

    return best;
  }

  function refreshPrompt(force = false) {
    if (paused) return;
    const t = target();
    const key = t ? `${t.kind}:${t.id}` : '';
    if (!force && key === lastPromptKey) return;
    lastPromptKey = key;
    controller.prompt(t);
  }

  function goalCenter(t) {
    if (t.npc) return { x: t.npc.pos.x, z: t.npc.pos.z };
    return { x: t.obj.x + (t.obj.w || 1) / 2, z: t.obj.y + (t.obj.h || 1) / 2 };
  }

  function inInteractRange(t) {
    if (t.npc) {
      return Math.hypot(t.npc.pos.x - playerPos.x, t.npc.pos.z - playerPos.z) <= 1.48;
    }
    return objEdgeDist(t.obj, playerPos.x, playerPos.z).dist <= 0.88;
  }

  function tryInteract() {
    const t = target();
    if (!t) return false;
    interactWith(t);
    return true;
  }

  function interactWith(t) {
    cancelRoute();
    playerVel.set(0, 0);
    armed = null;
    const c = goalCenter(t);
    playerYaw = Math.atan2(c.x - playerPos.x, c.z - playerPos.z);
    if (t.npc) {
      t.npc.yaw = Math.atan2(playerPos.x - t.npc.pos.x, playerPos.z - t.npc.pos.z);
      t.npc.x = t.npc.pos.x - 0.5;
      t.npc.y = t.npc.pos.z - 0.5;
    }
    controller.interact(t);
  }

  function targetAtCell(x, y) {
    const npc = npcAtCell(x, y) || npcAtCell(x, y + 1);
    if (npc) return { kind: 'npc', id: npc.id, npc };
    const obj = objectAtCell(x, y);
    if (obj) return { kind: 'object', id: obj.id, obj };
    return null;
  }

  function footprint(goal) {
    if (goal.npc) return [[Math.floor(goal.npc.pos.x), Math.floor(goal.npc.pos.z)]];
    const o = goal.obj, out = [];
    for (let y = o.y; y < o.y + (o.h || 1); y++) for (let x = o.x; x < o.x + (o.w || 1); x++) out.push([x, y]);
    return out;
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

  function bfs(startX, startY, ignoreNpcId = null) {
    const N = COLS * ROWS;
    const dist = new Int16Array(N).fill(-1), prev = new Int16Array(N).fill(-1);
    const sx = THREE.MathUtils.clamp(startX, 0, COLS - 1);
    const sy = THREE.MathUtils.clamp(startY, 0, ROWS - 1);
    const s = sy * COLS + sx;
    dist[s] = 0;
    const q = [s];
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % COLS, y = (c / COLS) | 0;
      for (const [dx, dy] of NEI) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        const n = ny * COLS + nx;
        if (dist[n] >= 0 || cellBlocked(nx, ny, ignoreNpcId)) continue;
        dist[n] = dist[c] + 1;
        prev[n] = c;
        q.push(n);
      }
    }
    return { dist, prev, s };
  }

  function tracePoints(g, end) {
    const out = [];
    for (let c = end; c !== g.s && c >= 0; c = g.prev[c]) {
      out.push({ x: (c % COLS) + 0.5, z: ((c / COLS) | 0) + 0.5 });
    }
    return out.reverse();
  }

  function buildRouteToGoal(goal) {
    if (inInteractRange(goal)) return [];
    const c = goalCenter(goal);
    const ignoreId = goal.npc ? goal.npc.id : null;
    const dx = c.x - playerPos.x, dz = c.z - playerPos.z;
    const d = Math.hypot(dx, dz);
    const stopDist = goal.npc ? 1.05 : 0.72;
    if (d > stopDist) {
      const tx = c.x - (dx / d) * stopDist;
      const tz = c.z - (dz / d) * stopDist;
      if (isFreePoint(tx, tz, PLAYER_RADIUS, ignoreId) && hasClearLine(playerPos.x, playerPos.z, tx, tz, PLAYER_RADIUS + 0.03, ignoreId)) {
        return [{ x: tx, z: tz }];
      }
    }
    const g = bfs(Math.floor(playerPos.x), Math.floor(playerPos.z), ignoreId);
    let best = -1;
    for (const [x, y] of standCells(goal)) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const n = y * COLS + x;
      if (g.dist[n] >= 0 && (best < 0 || g.dist[n] < g.dist[best])) best = n;
    }
    if (best < 0) return null;
    return smoothWaypoints(tracePoints(g, best), ignoreId);
  }

  function buildRouteToWorld(wx, wz) {
    const dest = new THREE.Vector3(wx, 0, wz);
    resolveCollisions(dest, PLAYER_RADIUS);
    if (Math.hypot(dest.x - playerPos.x, dest.z - playerPos.z) < 0.16) return null;
    if (hasClearLine(playerPos.x, playerPos.z, dest.x, dest.z, PLAYER_RADIUS + 0.03)) {
      return [{ x: dest.x, z: dest.z }];
    }
    const g = bfs(Math.floor(playerPos.x), Math.floor(playerPos.z));
    let best = -1, bestScore = Infinity;
    for (let n = 0; n < COLS * ROWS; n++) {
      if (g.dist[n] < 0) continue;
      const nx = n % COLS, ny = (n / COLS) | 0;
      const m = Math.hypot(nx + 0.5 - dest.x, ny + 0.5 - dest.z);
      if (m > 3.5) continue;
      const score = m * 100 + g.dist[n];
      if (score < bestScore) { bestScore = score; best = n; }
    }
    if (best < 0) return null;
    const raw = tracePoints(g, best);
    if (isFreePoint(dest.x, dest.z, PLAYER_RADIUS) && raw.length) {
      const last = raw[raw.length - 1];
      if (hasClearLine(last.x, last.z, dest.x, dest.z, PLAYER_RADIUS)) raw.push({ x: dest.x, z: dest.z });
    }
    return smoothWaypoints(raw);
  }

  function showMarker(goal, pt) {
    if (goal) {
      const c = goalCenter(goal);
      markerGroup.position.set(c.x, 0, c.z);
      markerRing.material.color.setHex(0xf3ae4e);
      markerGroup.scale.setScalar(goal.npc ? 1.25 : Math.max(goal.obj.w || 1, goal.obj.h || 1) * 0.85);
    } else if (pt) {
      markerGroup.position.set(pt.x, 0, pt.z);
      markerRing.material.color.setHex(0x4cc2ee);
      markerGroup.scale.setScalar(0.95);
    }
    markerGroup.visible = true;
  }

  function updateRouteVisuals() {
    if (!route || !route.points.length) {
      routeLine.visible = false;
      return;
    }
    const count = Math.min(MAX_ROUTE_PTS, route.points.length + 1);
    routePositions[0] = playerPos.x;
    routePositions[1] = 0.045;
    routePositions[2] = playerPos.z;
    for (let i = 1; i < count; i++) {
      const p = route.points[i - 1];
      routePositions[i * 3] = p.x;
      routePositions[i * 3 + 1] = 0.045;
      routePositions[i * 3 + 2] = p.z;
    }
    routeLineGeo.setDrawRange(0, count);
    routeLineGeo.attributes.position.needsUpdate = true;
    routeLineMat.color.setHex(route.goal ? 0xf3ae4e : 0x5ce1ff);
    routeLine.visible = true;
  }

  function spawnFootstep(x, z, side) {
    const col = POV_COLORS[look] || 0xf3ae4e;
    const ring = new THREE.Mesh(
      sharedGeo('foot_ring', () => { const g = new THREE.RingGeometry(0.07, 0.13, 20); g.rotateX(-Math.PI / 2); return g; }),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false }),
    );
    const off = side * 0.14;
    ring.position.set(x + Math.cos(playerYaw) * off, 0.022, z - Math.sin(playerYaw) * off);
    footstepGroup.add(ring);
    activeFootsteps.push({ mesh: ring, age: 0 });
  }

  function cancelRoute() {
    route = null;
    markerGroup.visible = false;
    routeLine.visible = false;
  }

  function screenToWorld(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    if (npcGroup.children.length) {
      const hits = raycaster.intersectObjects(npcGroup.children, true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj.parent && obj.parent !== npcGroup) obj = obj.parent;
        const npc = npcs.find(n => n.mesh === obj);
        if (npc) return { wx: npc.pos.x, wz: npc.pos.z, tx: Math.floor(npc.pos.x), ty: Math.floor(npc.pos.z), directNpc: npc, directObj: null };
      }
    }
    if (objHitGroup.children.length) {
      const ohits = raycaster.intersectObjects(objHitGroup.children, false);
      if (ohits.length && ohits[0].object.userData && ohits[0].object.userData.obj) {
        const o = ohits[0].object.userData.obj;
        return { wx: o.x + (o.w || 1) / 2, wz: o.y + (o.h || 1) / 2, tx: o.x, ty: o.y, directNpc: null, directObj: o };
      }
    }
    if (!raycaster.ray.intersectPlane(floorPlane, tapPt)) return null;
    return { wx: tapPt.x, wz: tapPt.z, tx: Math.floor(tapPt.x), ty: Math.floor(tapPt.z), directNpc: null, directObj: null };
  }

  function finishGoalArrival(goal) {
    cancelRoute();
    playerVel.set(0, 0);
    const c = goalCenter(goal);
    playerYaw = Math.atan2(c.x - playerPos.x, c.z - playerPos.z);
    if (controller.cost(goal) && armed !== goal.id) {
      armed = goal.id;
      refreshPrompt(true);
      showMarker(goal, null);
      sfx('open');
      return;
    }
    interactWith(goal);
  }

  function tapAt(clientX, clientY) {
    const hit = screenToWorld(clientX, clientY);
    if (!hit) return;
    const { wx, wz, tx, ty, directNpc, directObj } = hit;
    if (wx < 0 || wz < 0 || wx >= COLS || wz >= ROWS) return;
    const t = directNpc
      ? { kind: 'npc', id: directNpc.id, npc: directNpc }
      : directObj
        ? { kind: 'object', id: directObj.id, obj: directObj }
        : targetAtCell(tx, ty);
    if (t && controller.interactive(t)) {
      if (inInteractRange(t)) {
        finishGoalArrival(t);
        return;
      }
      const pts = buildRouteToGoal(t);
      if (pts) {
        route = { points: pts, goal: t, tries: 0 };
        showMarker(t, null);
        updateRouteVisuals();
        return;
      }
    }
    armed = null;
    const pts = buildRouteToWorld(wx, wz);
    if (pts && pts.length) {
      route = { points: pts, goal: null, tries: 0 };
      showMarker(null, pts[pts.length - 1]);
      updateRouteVisuals();
    }
  }

  function releasePress() {
    press = null;
    stick = null;
    if (controller.stick) controller.stick.hide();
  }

  function releaseCamSlide() {
    camSlide = null;
    if (camCtlEl) camCtlEl.classList.remove('is-dragging');
    if (camKnobEl) camKnobEl.style.transform = 'translate3d(0, 0, 0)';
  }

  function releaseAllPointers() {
    releasePress();
    releaseCamSlide();
    rightOrbit = null;
    activeTouches.clear();
    twoFingerX = null;
  }

  // 右下・固定3D視点コントローラー（スライド＆長押しで360°連続回転／中央タップで0°リセット／左右端タップで45°回転）
  const CAM_SLIDE_MAX = 40;
  if (camTrackEl) {
    camTrackEl.addEventListener('pointerdown', e => {
      e.stopPropagation();
      if (paused || controller.uiBlocked() || controller.talking()) return;
      if (camSlide) return;
      const rect = camTrackEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const relX = THREE.MathUtils.clamp(e.clientX - centerX, -CAM_SLIDE_MAX, CAM_SLIDE_MAX);
      camYawVel = 0;
      camSlide = {
        id: e.pointerId,
        startX: e.clientX,
        lastX: e.clientX,
        downT: performance.now(),
        lastT: performance.now(),
        centerX,
        offsetX: relX,
        moved: false,
      };
      if (camCtlEl) camCtlEl.classList.add('is-dragging');
      if (camKnobEl) camKnobEl.style.transform = `translate3d(${relX.toFixed(1)}px, 0, 0)`;
      try { camTrackEl.setPointerCapture(e.pointerId); } catch (_) {}
    });
    camTrackEl.addEventListener('pointermove', e => {
      if (!camSlide || e.pointerId !== camSlide.id) return;
      e.stopPropagation();
      const nowMs = performance.now();
      const dx = e.clientX - camSlide.lastX;
      const dtS = Math.max(0.008, (nowMs - camSlide.lastT) / 1000);
      camSlide.lastX = e.clientX;
      camSlide.lastT = nowMs;
      if (Math.abs(e.clientX - camSlide.startX) >= 5) camSlide.moved = true;
      const off = THREE.MathUtils.clamp(e.clientX - camSlide.centerX, -CAM_SLIDE_MAX, CAM_SLIDE_MAX);
      camSlide.offsetX = off;
      if (camKnobEl) camKnobEl.style.transform = `translate3d(${off.toFixed(1)}px, 0, 0)`;
      // スライド操作に即時1:1追従（右へ倒せば右を見る／左へ倒せば左を見る）
      const dYaw = -dx * 0.014;
      camYawGoal = wrapAngle(camYawGoal + dYaw);
      const instVel = THREE.MathUtils.clamp(dYaw / dtS, -5.5, 5.5);
      camYawVel = camYawVel * 0.55 + instVel * 0.45;
      syncCamHud(camYawGoal);
    });
    const endCamSlide = (e, cancelled = false) => {
      if (!camSlide || e.pointerId !== camSlide.id) return;
      e.stopPropagation();
      const cs = camSlide;
      releaseCamSlide();
      if (cancelled) { camYawVel = 0; return; }
      if (!cs.moved) {
        const tapRel = cs.startX - cs.centerX;
        if (Math.abs(tapRel) <= 28) {
          resetCamera();
        } else {
          rotateCamera(tapRel > 0 ? -Math.PI / 4 : Math.PI / 4);
        }
      } else if (performance.now() - cs.lastT > 85) {
        camYawVel = 0;
      }
    };
    camTrackEl.addEventListener('pointerup', e => endCamSlide(e, false));
    camTrackEl.addEventListener('pointercancel', e => endCamSlide(e, true));
  }

  const dom = renderer.domElement;
  dom.addEventListener('contextmenu', e => e.preventDefault());

  // 画面全体は従来通り100%移動操作専用（どこでもドラッグでフローティング移動スティック・短タップで自動移動/調べる）
  dom.addEventListener('pointerdown', e => {
    if (controller.uiBlocked()) return;
    if (controller.talking()) {
      if (e.button === 0) controller.tapDialogue();
      return;
    }
    if (paused || performance.now() - resumeAt < 150) return;
    if (camSlide && e.pointerId === camSlide.id) return;

    // PC右ドラッグ補助でオービット回転
    if (e.button === 2) {
      camYawVel = 0;
      rightOrbit = { id: e.pointerId, x: e.clientX };
      try { dom.setPointerCapture(e.pointerId); } catch (_) {}
      return;
    }

    // 2本指ドラッグ補助（1本目の指が視点コントローラーを握っていない場合のみ）
    if (e.pointerType === 'touch') {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouches.size >= 2 && !camSlide) {
        releasePress();
        camYawVel = 0;
        const pts = [...activeTouches.values()];
        twoFingerX = (pts[0].x + pts[1].x) * 0.5;
        return;
      }
    }

    if (press) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
    try { dom.setPointerCapture(e.pointerId); } catch (_) {}
  });

  dom.addEventListener('pointermove', e => {
    if (rightOrbit && e.pointerId === rightOrbit.id) {
      const dx = e.clientX - rightOrbit.x;
      rightOrbit.x = e.clientX;
      rotateCamera(-dx * 0.0085);
      return;
    }

    if (e.pointerType === 'touch' && activeTouches.has(e.pointerId)) {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouches.size >= 2 && !camSlide) {
        const pts = [...activeTouches.values()];
        const midX = (pts[0].x + pts[1].x) * 0.5;
        if (twoFingerX != null) {
          camYawGoal = wrapAngle(camYawGoal - (midX - twoFingerX) * 0.0095);
          syncCamHud(camYawGoal);
        }
        twoFingerX = midX;
        return;
      }
    }

    if (!press) {
      if (e.pointerType === 'touch' || paused || controller.uiBlocked() || controller.talking() || !floor) {
        hoverRing.visible = false;
        dom.style.cursor = 'default';
        return;
      }
      const hit = screenToWorld(e.clientX, e.clientY);
      const t = hit ? (hit.directNpc ? { kind: 'npc', id: hit.directNpc.id, npc: hit.directNpc } : hit.directObj ? { kind: 'object', id: hit.directObj.id, obj: hit.directObj } : targetAtCell(hit.tx, hit.ty)) : null;
      if (t && controller.interactive(t)) {
        const c = goalCenter(t);
        hoverRing.position.set(c.x, 0.04, c.z);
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
      armed = null;
      hoverRing.visible = false;
      controller.stick.show(press.x, press.y);
    }
    const m = Math.hypot(dx, dy), k = m > STICK_R ? STICK_R / m : 1;
    stick = { x: dx, y: dy };
    controller.stick.move(dx * k, dy * k);
  });

  const onPointerUp = (e, outside = false) => {
    if (rightOrbit && e.pointerId === rightOrbit.id) {
      rightOrbit = null;
      return;
    }
    if (e.pointerType === 'touch') {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size < 2) twoFingerX = null;
    }
    if (!press || e.pointerId !== press.id) return;
    const pr = press;
    releasePress();
    if (pr.drag || outside) return;
    if (paused || controller.uiBlocked() || controller.talking()) return;
    tapAt(e.clientX, e.clientY);
  };
  dom.addEventListener('pointerup', e => onPointerUp(e, false));
  dom.addEventListener('pointercancel', e => onPointerUp(e, true));

  // カメラの現在角度に自動連動する360°直感移動ベクトル変換
  function screenDirToWorld(sx, sy, speed) {
    const c = Math.cos(camYawCur);
    const s = Math.sin(camYawCur);
    return {
      vx: (sx * c + sy * s) * speed,
      vz: (-sx * s + sy * c) * speed,
    };
  }

  function computeManualVelocity() {
    if (stick) {
      const m = Math.hypot(stick.x, stick.y);
      if (m < STICK_DEAD) return null;
      if (route) cancelRoute();
      armed = null;
      const throttle = THREE.MathUtils.clamp((m - STICK_DEAD) / (STICK_R - STICK_DEAD), 0.22, 1.0);
      const speed = throttle > 0.9 ? THREE.MathUtils.lerp(WALK_SPEED, SPRINT_SPEED, (throttle - 0.9) / 0.1) : WALK_SPEED * throttle;
      return screenDirToWorld(stick.x / m, stick.y / m, speed);
    }
    let ix = 0, iz = 0;
    if (controller.touch.dir === 'left') ix -= 1;
    if (controller.touch.dir === 'right') ix += 1;
    if (controller.touch.dir === 'up') iz -= 1;
    if (controller.touch.dir === 'down') iz += 1;
    if (performance.now() >= resumeAt) {
      for (const code of heldKeys) {
        const d = KEY_TO_DIR[code];
        if (d === 'left') ix -= 1;
        else if (d === 'right') ix += 1;
        else if (d === 'up') iz -= 1;
        else if (d === 'down') iz += 1;
      }
    }
    if (ix !== 0 || iz !== 0) {
      if (route) cancelRoute();
      armed = null;
      const m = Math.hypot(ix, iz);
      return screenDirToWorld(ix / m, iz / m, WALK_SPEED);
    }
    return null;
  }

  /* ---------- 連続巡回パトロール＆監視カメラ視界判定 ---------- */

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
      if (!n.patrol) { n.speed = 0; continue; }
      if (now < n.wait) { n.speed = 0; continue; }
      const [tx, ty] = n.patrol[n.pi];
      const gx = tx + 0.5, gz = ty + 0.5;
      const dx = gx - n.pos.x, dz = gz - n.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.08) {
        n.pos.set(gx, 0, gz);
        n.x = tx; n.y = ty;
        n.pi = (n.pi + 1) % n.patrol.length;
        n.wait = now + 1350;
        n.speed = 0;
        const [nx, ny] = n.patrol[n.pi];
        n.yaw = Math.atan2(nx + 0.5 - n.pos.x, ny + 0.5 - n.pos.z);
        continue;
      }
      const dirX = dx / dist, dirZ = dz / dist;
      const step = Math.min(dist, PATROL_SPEED * dt);
      const nextX = n.pos.x + dirX * step;
      const nextZ = n.pos.z + dirZ * step;
      if (Math.hypot(nextX - playerPos.x, nextZ - playerPos.z) < PLAYER_RADIUS + NPC_RADIUS + 0.12) {
        n.speed = 0;
        continue;
      }
      n.pos.set(nextX, 0, nextZ);
      n.x = nextX - 0.5;
      n.y = nextZ - 0.5;
      n.yaw = Math.atan2(dirX, dirZ);
      n.speed = PATROL_SPEED;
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
      const sway = n.speed > 0.2 ? 0.08 : (n.eyes.sweep ?? 0.35);
      const faceAng = Math.PI / 2 - n.yaw;
      const targetRot = faceAng + Math.sin(now / 1100 + n.id.length) * sway;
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

  /* ---------- 毎フレーム60fpsアニメーション・360°カメラ補間・ARクランプ ---------- */

  const hudEl = document.getElementById('hud');
  let lastFrame = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    smoothDt += (rawDt - smoothDt) * 0.35;
    const dt = smoothDt;
    const tSec = now * 0.001;

    if (floor) {
      updateCams(now, dt);
      if (!paused && !controller.uiBlocked() && !controller.talking()) updatePatrols(now, dt);

      // 固定3D視点コントローラーのホールド連続回転＋離脱後の滑らか慣性グライド＋コンパス針同期
      if (camSlide && !paused && !controller.uiBlocked() && !controller.talking()) {
        const norm = camSlide.offsetX / CAM_SLIDE_MAX;
        if (Math.abs(norm) > 0.25 && (camSlide.moved || now - camSlide.downT > 140)) {
          const hold = (Math.abs(norm) - 0.25) / 0.75;
          camYawGoal = wrapAngle(camYawGoal - Math.sign(norm) * hold * hold * 2.5 * dt);
          if (Math.abs(norm) > 0.35) camSlide.moved = true;
        }
      } else if (Math.abs(camYawVel) > 0.015) {
        camYawGoal = wrapAngle(camYawGoal + camYawVel * dt);
        camYawVel *= Math.exp(-dt * 7.2);
        if (Math.abs(camYawVel) < 0.015) camYawVel = 0;
      }
      const orbitRate = camSlide ? 18.0 : 10.5;
      camYawCur = REDUCE ? camYawGoal : lerpAngle(camYawCur, camYawGoal, 1 - Math.exp(-dt * orbitRate));
      syncCamHud(camYawCur);

      let actualSpeed = 0;
      if (!paused && !controller.uiBlocked()) {
        const touchAct = controller.touch.action;
        controller.touch.action = false;
        const doAct = actionQueued || touchAct;
        actionQueued = false;

        if (doAct && tryInteract()) {
          // handled
        } else {
          let wantVx = 0, wantVz = 0;
          const manual = computeManualVelocity();
          if (manual) {
            wantVx = manual.vx;
            wantVz = manual.vz;
          } else if (route) {
            if (route.goal && inInteractRange(route.goal)) {
              finishGoalArrival(route.goal);
            } else if (route.points.length) {
              const wp = route.points[0];
              const dx = wp.x - playerPos.x;
              const dz = wp.z - playerPos.z;
              const dist = Math.hypot(dx, dz);
              const isLast = route.points.length === 1;
              if (dist < (isLast ? 0.12 : 0.28)) {
                route.points.shift();
                if (!route.points.length) {
                  if (route.goal) {
                    if (inInteractRange(route.goal)) finishGoalArrival(route.goal);
                    else {
                      const again = route.tries++ < 3 && buildRouteToGoal(route.goal);
                      if (again && again.length) route.points = again;
                      else cancelRoute();
                    }
                  } else {
                    cancelRoute();
                  }
                }
              } else {
                const spd = isLast && dist < 0.55 ? Math.max(1.2, WALK_SPEED * (dist / 0.55)) : WALK_SPEED;
                wantVx = (dx / dist) * spd;
                wantVz = (dz / dist) * spd;
              }
            }
          }

          const hasInput = Math.hypot(wantVx, wantVz) > 0.05;
          const rate = 1 - Math.exp(-dt * (hasInput ? ACCEL : DECEL));
          playerVel.x += (wantVx - playerVel.x) * rate;
          playerVel.y += (wantVz - playerVel.y) * rate;
          if (!hasInput && playerVel.lengthSq() < 0.0025) playerVel.set(0, 0);

          const prevX = playerPos.x, prevZ = playerPos.z;
          if (playerVel.lengthSq() > 0.0001) {
            playerPos.x += playerVel.x * dt;
            playerPos.z += playerVel.y * dt;
            resolveCollisions(playerPos, PLAYER_RADIUS);
          }

          const moved = Math.hypot(playerPos.x - prevX, playerPos.z - prevZ);
          actualSpeed = dt > 0.0001 ? moved / dt : 0;

          if (actualSpeed > 0.18) {
            const targetYaw = Math.atan2(playerPos.x - prevX, playerPos.z - prevZ);
            playerYaw = lerpAngle(playerYaw, targetYaw, 1 - Math.exp(-dt * 16));
          } else if (hasInput) {
            const targetYaw = Math.atan2(wantVx, wantVz);
            playerYaw = lerpAngle(playerYaw, targetYaw, 1 - Math.exp(-dt * 14));
          }

          if (moved > 0.001) {
            footstepDist += moved;
            if (footstepDist >= 0.95) {
              footstepDist -= 0.95;
              stepN++;
              spawnFootstep(playerPos.x, playerPos.z, stepN % 2 ? 1 : -1);
              sfx(HARD_FLOORS.has(floor.style) ? 'stepHard' : 'step');
            }
          }

          if (route && route.points.length && hasInput && actualSpeed < 0.25) {
            route.stuckT = (route.stuckT || 0) + dt;
            if (route.stuckT > 0.35) {
              route.stuckT = 0;
              const again = route.tries++ < 3 && (route.goal ? buildRouteToGoal(route.goal) : buildRouteToWorld(route.points[route.points.length - 1].x, route.points[route.points.length - 1].z));
              if (again && again.length) route.points = again;
              else cancelRoute();
            }
          } else if (route) {
            route.stuckT = 0;
          }

          updateRouteVisuals();
          refreshPrompt();
        }
      } else {
        playerVel.set(0, 0);
      }

      if (player) {
        player.position.copy(playerPos);
        playerLight.position.set(playerPos.x + Math.sin(camYawCur) * 0.9, 2.75, playerPos.z + Math.cos(camYawCur) * 0.9);
        player.rotation.y = lerpAngle(player.rotation.y, playerYaw, 1 - Math.exp(-dt * 18));
        updateAvatar3D(player, actualSpeed, dt, tSec);
      }

      for (let i = activeFootsteps.length - 1; i >= 0; i--) {
        const fs = activeFootsteps[i];
        fs.age += dt;
        const p = fs.age / 0.42;
        if (p >= 1) {
          footstepGroup.remove(fs.mesh);
          fs.mesh.material.dispose();
          activeFootsteps.splice(i, 1);
        } else {
          const sc = 1 + p * 2.6;
          fs.mesh.scale.set(sc, 1, sc);
          fs.mesh.material.opacity = (1 - p) * 0.54;
        }
      }

      for (const n of npcs) {
        n.mesh.rotation.y = lerpAngle(n.mesh.rotation.y, n.yaw, 1 - Math.exp(-dt * 12));
        updateAvatar3D(n.mesh, n.speed || 0, dt, tSec);
      }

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
        const { vel, mode } = weatherParticles.userData;
        for (let i = 0; i < vel.length; i++) {
          let y = attr.getY(i) - vel[i] * dt;
          let x = attr.getX(i) + (mode === 'snow' ? Math.sin(tSec + i) * 0.35 * dt : mode === 'dust' ? Math.sin(tSec * 0.6 + i) * 0.08 * dt : -0.35 * dt);
          if (y < 0.05) { y = 5.8 + Math.random() * 1.5; x = Math.random() * (COLS + 4) - 2; }
          attr.setXY(i, x, y);
        }
        attr.needsUpdate = true;
      }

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

      desiredCamera(wantPos, wantLook);
      const damp = REDUCE ? 1 : 1 - Math.exp(-dt * (focused ? 6.8 : 7.0));
      camPosCur.lerp(wantPos, damp);
      camLookCur.lerp(wantLook, damp);
      camera.position.copy(camPosCur);
      camera.lookAt(camLookCur);

      const vw = el.clientWidth || 1, vh = el.clientHeight || 1;
      const showAr = !paused && !controller.uiBlocked() && !controller.talking();
      arLayer.style.opacity = showAr ? '1' : '0';
      if (showAr) {
        const hudBottom = hudEl && !hudEl.hidden ? hudEl.getBoundingClientRect().bottom : 0;
        const safeTop = hudBottom + (scanOn ? 64 : 36);
        const safeBottom = vh - (portraitView ? 92 : 76);
        for (const tag of arTags) {
          const wx = tag.kind === 'npc' ? tag.ref.pos.x : tag.x;
          const wz = tag.kind === 'npc' ? tag.ref.pos.z : tag.z;
          const dist = Math.hypot(wx - playerPos.x, wz - playerPos.z);
          const vis = scanOn || (tag.alwaysNear && dist < (tag.nearDist || 6.2));
          if (!vis) { tag.el.hidden = true; continue; }
          projVec.set(wx, tag.offsetY, wz).project(camera);
          if (projVec.z > 1) { tag.el.hidden = true; continue; }
          const rawX = (projVec.x * 0.5 + 0.5) * vw;
          const rawY = (-projVec.y * 0.5 + 0.5) * vh;
          if (rawX < -24 || rawX > vw + 24 || rawY < safeTop - 44 || rawY > safeBottom + 36) {
            tag.el.hidden = true;
            continue;
          }
          tag.el.hidden = false;
          const hw = Math.min((tag.el.offsetWidth || 96) * 0.5, vw * 0.44);
          const sx = THREE.MathUtils.clamp(rawX, hw + 8, vw - hw - 8);
          const sy = THREE.MathUtils.clamp(rawY, safeTop, safeBottom);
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
    rotateCamera,
    resetCamera,
    pause() {
      paused = true;
      playerVel.set(0, 0);
      camYawVel = 0;
      releaseAllPointers();
      hoverRing.visible = false;
      lastPromptKey = '__paused__';
      controller.prompt(null);
      controller.mapActive(false);
      if (scanOn) setScan(false, true);
    },
    resume() {
      paused = false;
      resumeAt = performance.now();
      heldKeys.clear();
      actionQueued = false;
      controller.touch.action = false;
      controller.mapActive(true);
      refreshPrompt(true);
    },
  };

  controller.attachMap(api);
  return api;
}
