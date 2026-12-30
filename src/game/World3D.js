// SINGULARITY EVE — デトロイト式・肩越し3人称シネマ探索エンジン（Three.js WebGL2 / v13.0）。
// ・人間目線（y≈1.66m）の肩越し3人称カメラ＋スプリングアーム壁衝突回避＋歩行オート追従＆360°フリー視点スワイプ
// ・天井（3.35m）・露出鉄骨梁・空調ダクト・吊り下げ蛍光灯・ボリューメトリック光条を備えた実寸大フルスケール室内空間
// ・2012年トロント大学地下室専用の自作GTX 580×2枚オープンリグ＆扇風機・紅葉並木と濡れた石畳の都市屋外空間
// ・リアルタイム平面床反射（Reflector）＋追従型2048px高精細シャドウ＋UnrealBloom＆映画カラーグレーディング（EffectComposer）
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { COLS, ROWS, SOLID } from './maps.js';
import {
  ROOM_THEMES, createStudioEnv, floorMaterial, ceilingMaterial, wallMaterial, dadoMaterial, woodMaterial,
  serverFrontTex, alexnetScreenTex, monitorScreenTex, whiteboardTex, emblemTex, cardboardTex, softGlowTex,
  clothNormalTex, skinRoughTex, autumnFoliageTex,
} from './materials3d.js';
import { createAvatar3D, updateAvatar3D, setAvatarCamFade, disposeAvatar3D, preloadCoreAvatars } from './avatars3d.js';
import { sfx } from '../audio/sound.js';

const HARD_FLOORS = new Set(['f22', 'f9', 'f1', 'annex', 'tn', 'tnroof', 'wh', 'whroof', 'bj', 'plaza', 'lake']);
const INDOOR = new Set(['annex', 'hall']);
const WALLISH = new Set(['#', 'W', 'E', 'H', 'V', 'A', 'I', 'N', 'J']);
const CAM_OCCLUDERS = new Set(['#', 'W', 'E', 'H', 'V', 'A', 'I', 'N', 'J', 'L']);
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

const NEI = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const DIR_YAW = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
const DIR_ANGLE = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
const POV_COLORS = { voss: 0xf3ae4e, okafor: 0x56d0ff, kane: 0x9cb4ff, chen: 0xf06256 };

// 実寸大建築スケール（1タイル = 1.0m, 室内天井高 = 3.35m）
const ROOM_H = 3.35;
const OUTDOOR_WALL_H = 1.18;

// 360°アナログ連続移動・当たり判定パラメータ
const PLAYER_RADIUS = 0.27;
const NPC_RADIUS = 0.30;
const WALK_SPEED = 3.85;
const SPRINT_SPEED = 4.75;
const PATROL_SPEED = 1.85;
const ACCEL = 22.0;
const DECEL = 18.0;
const DRAG_START = 10;
const STICK_R = 46;
const STICK_DEAD = 8;
const CONE_LEN_TILES = 5.0;
const CONE_HALF = 0.32;

const PAINTED_LOOKS = new Set(['voss', 'kane', 'chen', 'okafor', 'gideon', 'liming', 'zhoulan', 'mercer', 'wanghao', 'noah', 'price', 'nkosi', 'lowe', 'ramirez', 'president']);

// 映画的コントラスト・周辺減光・マインドパレス（視覚スキャン）色調変換シェーダ
const DetroitGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uScan: { value: 0.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uScan;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // 映画的なS字マイクロコントラスト（暗部の締まりとハイライトの階調維持）
      col = max(vec3(0.0), col);
      col = mix(col, smoothstep(vec3(-0.02), vec3(1.04), col), 0.16);

      // 視覚スキャン（コナー式マインドパレス）：彩度を落としてクールなサイバーブルー階調＋微細走査グリッドへ遷移
      if (uScan > 0.005) {
        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
        vec3 scanTint = vec3(luma * 0.72, luma * 0.94 + 0.015, luma * 1.18 + 0.035);
        // シアンやアンバーの強い発光マーカー色は鮮やかに残す
        float sat = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
        vec3 target = mix(scanTint, col * 1.08, smoothstep(0.22, 0.58, sat));
        float scanLine = sin(vUv.y * 520.0 - uTime * 5.0) * 0.012;
        col = mix(col, target + scanLine, uScan * 0.78);
      }

      // 光学レンズ風の自然なソフト周辺減光
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * (0.42 + uScan * 0.22);
      col *= clamp(vig, 0.62, 1.0);

      gl_FragColor = vec4(col, texel.a);
    }
  `,
};

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(cur, target, t) {
  return cur + wrapAngle(target - cur) * t;
}

// キャラクターの向き（playerYaw: 0=+Z南, π=-Z北, π/2=+X東）から「真後ろに立つカメラの camYaw」を返す
function behindYawOf(charYaw) {
  return wrapAngle(charYaw + Math.PI);
}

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
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.04;
  return mesh;
}

// 大気グラデーションスカイドーム（屋外や窓外の空に自然な地平線ヘイズと奥行きを与える）
function createSkyDome(isDay, fogHex, style) {
  const topCol = new THREE.Color(isDay ? (style === 'lake' ? 0x3b6ca8 : 0x2f5a94) : 0x050913);
  const midCol = new THREE.Color(isDay ? 0x8bb6de : 0x101c33);
  const botCol = new THREE.Color(fogHex);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: topCol },
      uMid: { value: midCol },
      uBot: { value: botCol },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp((vWorldPos.y + 4.0) / 56.0, 0.0, 1.0);
        vec3 c = mix(uBot, uMid, smoothstep(0.0, 0.28, h));
        c = mix(c, uTop, smoothstep(0.26, 0.92, h));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(sharedGeo('sky_dome_v5', () => new THREE.SphereGeometry(88, 28, 18)), mat);
  dome.position.set(COLS / 2, 0, ROWS / 2);
  return dome;
}

export function createWorld3D({ container, controller }) {
  preloadCoreAvatars();

  const el = typeof container === 'string' ? document.querySelector(container) : container;
  el.innerHTML = '';

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  const isCoarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarse ? 1.65 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'w3d-canvas';
  el.append(renderer.domElement);

  const arLayer = document.createElement('div');
  arLayer.className = 'w3d-ar-layer';
  el.append(arLayer);

  // デトロイト式・右下極小カメラ回転アイコン（文字ピルを完全廃止し、映画画面を一切邪魔せず指1本で360°見渡せる）
  const camCtl = document.createElement('div');
  camCtl.className = 'cam-ctl';
  camCtl.hidden = true;
  camCtl.innerHTML = `
    <div class="cam-track" id="cam-track" role="slider" aria-label="カメラ視点回転" title="左右ドラッグで視点回転・ダブルタップで正面リセット" tabindex="-1">
      <svg class="cam-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12c0-3.8 4-7 9-7s9 3.2 9 7-4 7-9 7c-2.6 0-5-.9-6.6-2.3"/><path d="M3 15v-3.5h3.5"/></svg>
    </div>
  `;
  el.append(camCtl);
  const camTrack = camCtl.querySelector('#cam-track');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.FogExp2(0x0b1220, 0.018);
  scene.environment = createStudioEnv(renderer);

  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.22, 145);

  // Post-Processing: Multisample HDR EffectComposer + UnrealBloomPass + DetroitGradePass + OutputPass
  let composer = null;
  let bloomPass = null;
  let gradePass = null;
  function buildComposer(vw, vh, pr) {
    if (composer) {
      composer.renderTarget1.dispose();
      composer.renderTarget2.dispose();
    }
    const rtW = Math.max(2, Math.floor(vw * pr));
    const rtH = Math.max(2, Math.floor(vh * pr));
    const rt = new THREE.WebGLRenderTarget(rtW, rtH, {
      type: THREE.HalfFloatType,
      samples: isCoarse ? 2 : 4,
    });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(pr);
    composer.setSize(vw, vh);

    const renderPass = new RenderPass(scene, camera);
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(2, Math.floor(vw * 0.5)), Math.max(2, Math.floor(vh * 0.5))),
      0.24,  // 繊細な光学ハレーション（白飛びゼロ）
      0.55,
      0.86,
    );
    gradePass = new ShaderPass(DetroitGradeShader);
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(gradePass);
    composer.addPass(outputPass);
  }

  // 高密度追従シャドウ付き3点シネマライティング（主人公周辺±8.5mに2048pxシャドウマップを集中させジャギーゼロ！）
  const hemiLight = new THREE.HemisphereLight(0xc8dcf8, 0x263247, 1.28);
  scene.add(hemiLight);
  const dirLight = new THREE.DirectionalLight(0xfff1dc, 1.62);
  dirLight.position.set(14, 18, 13);
  dirLight.castShadow = true;
  const shRes = isCoarse ? 1536 : 2048;
  dirLight.shadow.mapSize.set(shRes, shRes);
  dirLight.shadow.camera.left = -8.5;
  dirLight.shadow.camera.right = 8.5;
  dirLight.shadow.camera.top = 8.5;
  dirLight.shadow.camera.bottom = -8.5;
  dirLight.shadow.camera.near = 1.5;
  dirLight.shadow.camera.far = 36;
  dirLight.shadow.bias = -0.00045;
  dirLight.shadow.normalBias = 0.018;
  scene.add(dirLight, dirLight.target);

  const rimLight = new THREE.DirectionalLight(0x8bb6e8, 0.42);
  rimLight.position.set(-12, 8, -10);
  scene.add(rimLight);

  // 肩越し3人称カメラで主人公の背中・肩・横顔の輪郭を美しく浮かび上がらせるキー＆フィルライト
  const playerLight = new THREE.PointLight(0xfff1dc, 1.35, 7.2, 1.6);
  playerLight.position.set(5.5, 2.35, 6.2);
  scene.add(playerLight);

  const footstepGroup = new THREE.Group();
  scene.add(footstepGroup);
  const activeFootsteps = [];

  const MAX_ROUTE_PTS = 48;
  const routePositions = new Float32Array(MAX_ROUTE_PTS * 3);
  const routeLineGeo = new THREE.BufferGeometry();
  routeLineGeo.setAttribute('position', new THREE.BufferAttribute(routePositions, 3));
  routeLineGeo.setDrawRange(0, 0);
  const routeLineMat = new THREE.LineBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.42, depthWrite: false });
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
    new THREE.RingGeometry(0.22, 0.28, 32),
    new THREE.MeshBasicMaterial({ color: 0x4cc2ee, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false }),
  );
  markerRing.rotation.x = -Math.PI / 2;
  markerRing.position.y = 0.028;
  markerGroup.add(markerRing);
  scene.add(markerGroup);

  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.41, 32),
    new THREE.MeshBasicMaterial({ color: 0xf0ece3, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false }),
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.position.y = 0.026;
  hoverRing.visible = false;
  scene.add(hoverRing);

  const scanGroup = new THREE.Group();
  scanGroup.visible = false;
  scene.add(scanGroup);
  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.02, 56),
    new THREE.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.04;
  scanGroup.add(pulseRing);

  // 内部ステート（デトロイト式・肩越し3人称カメラ＋360°オービット＆スプリングアーム衝突回避）
  let floor = null;
  let floorReflector = null;
  let northBoundZ = 0;
  let southBoundZ = ROWS;
  let day = false;
  let look = 'voss';
  let curChId = '';
  let player = null;
  const playerPos = new THREE.Vector3(5.5, 0, 5.5);
  const playerVel = new THREE.Vector2(0, 0);
  let playerYaw = Math.PI;
  let camYawGoal = 0;
  let camYawCur = 0;
  let camYawVel = 0;
  let camPitchGoal = 0.065; // わずかな見下ろし角（人間目線の自然な水平〜微俯瞰）
  let camPitchCur = 0.065;
  let camSafeDist = 2.35;
  let moveRefYaw = null;    // スティック／キー押下開始時の基準カメラ角（横歩き時のスパイラル回転を防止）
  let manualLookUntil = 0;  // ユーザーが手動で視点を回した直後はオート追従を数秒控える
  let scanBlend = 0;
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
  let press = null;
  let lookDrag = null;      // 右クリックドラッグ／2本目タッチ／視点バーによるカメラ回転
  let activePointers = new Map();
  let stick = null;
  let armed = null;
  let curTargetKey = '';
  let lastPromptKey = '__init__';
  let focused = false;
  let focusTarget = null;
  let focusNpc = null;
  let portraitView = false;
  let smoothDt = 1 / 60;

  const camPosCur = new THREE.Vector3(14, 1.68, 11);
  const camLookCur = new THREE.Vector3(14, 1.40, 8.5);
  const wantPos = new THREE.Vector3();
  const wantLook = new THREE.Vector3();
  const tapPt = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const projVec = new THREE.Vector3();
  const playerLookPt = new THREE.Vector3();
  const npcLookPt = new THREE.Vector3();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const heldKeys = new Set();
  const lookKeys = new Set();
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
      if (heldKeys.size === 0) moveRefYaw = camYawCur;
      heldKeys.add(e.code);
    }
    if (e.code === 'BracketLeft' || e.code === 'Comma') lookKeys.add('left');
    if (e.code === 'BracketRight' || e.code === 'Period') lookKeys.add('right');
    if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ') && !e.repeat) {
      if (!paused && !controller.uiBlocked() && !controller.talking() && performance.now() >= resumeAt) {
        actionQueued = true;
      }
    }
  });
  window.addEventListener('keyup', e => {
    if (KEY_TO_DIR[e.code]) {
      heldKeys.delete(e.code);
      if (heldKeys.size === 0 && !stick) moveRefYaw = null;
    }
    if (e.code === 'BracketLeft' || e.code === 'Comma') lookKeys.delete('left');
    if (e.code === 'BracketRight' || e.code === 'Period') lookKeys.delete('right');
  });
  window.addEventListener('blur', () => {
    heldKeys.clear();
    lookKeys.clear();
    moveRefYaw = null;
    releaseAllPointers();
  });

  // 右下の視点スワイプトラック操作（指で左右になぞって360°見渡せる・ダブルタップで背後リセット）
  let barDrag = null;
  let lastBarTap = 0;
  if (camTrack) {
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'click'].forEach(ev => {
      camCtl.addEventListener(ev, e => e.stopPropagation(), { passive: ev.startsWith('touch') });
    });
    camTrack.addEventListener('pointerdown', e => {
      if (paused || controller.uiBlocked() || controller.talking()) return;
      const now = performance.now();
      if (now - lastBarTap < 280) {
        camYawGoal = behindYawOf(playerYaw);
        camPitchGoal = 0.065;
        camYawVel = 0;
        lastBarTap = 0;
        return;
      }
      lastBarTap = now;
      barDrag = { id: e.pointerId, x: e.clientX, lastX: e.clientX, lastT: now, vel: 0 };
      camCtl.classList.add('is-dragging');
      try { camTrack.setPointerCapture(e.pointerId); } catch (_) {}
    });
    camTrack.addEventListener('pointermove', e => {
      if (!barDrag || e.pointerId !== barDrag.id) return;
      const now = performance.now();
      const dx = e.clientX - barDrag.lastX;
      const dtMs = Math.max(4, now - barDrag.lastT);
      const dYaw = -dx * 0.0165;
      camYawGoal = wrapAngle(camYawGoal + dYaw);
      barDrag.vel = (dYaw / (dtMs * 0.001)) * 0.45;
      barDrag.lastX = e.clientX;
      barDrag.lastT = now;
      manualLookUntil = now + 2200;
    });
    const endBar = e => {
      if (!barDrag || e.pointerId !== barDrag.id) return;
      camYawVel = THREE.MathUtils.clamp(barDrag.vel, -3.2, 3.2);
      barDrag = null;
      camCtl.classList.remove('is-dragging');
    };
    camTrack.addEventListener('pointerup', endBar);
    camTrack.addEventListener('pointercancel', endBar);
  }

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

  /* ---------- デトロイト式・肩越し3人称カメラ＆スプリングアーム衝突判定 ---------- */

  function setupView() {
    const vw = el.clientWidth || window.innerWidth;
    const vh = el.clientHeight || window.innerHeight;
    portraitView = vh > vw * 1.08;
    const short = !portraitView && vh < 560;
    document.documentElement.classList.toggle('map-short', short);
    const pr = Math.min(window.devicePixelRatio || 1, (portraitView || isCoarse) ? 1.65 : 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / Math.max(1, vh);
    // 35mm映画レンズ相当の自然な3人称画角（縦画面では室内左右まで広く収める58°）
    camera.fov = portraitView ? 58 : 46;
    camera.updateProjectionMatrix();
    buildComposer(vw, vh, pr);
    if (!focused && floor) snapCameraToPlayer();
  }

  // カメラが壁・本棚・外周の裏へ絶対にめり込まないよう連続セル距離をチェック
  function isCamBlockedAt(wx, wy, wz, margin = 0.27) {
    if (!floor) return false;
    if (wx < 1.0 + margin || wx > COLS - 1.0 - margin) return true;
    if (wz < northBoundZ + 1.0 + margin || wz > southBoundZ - 1.0 - margin) return true;
    const th = ROOM_THEMES[floor.style] || ROOM_THEMES.f38;
    if (!th.outdoor && wy > ROOM_H - 0.18) return true;
    if (wy < 0.35) return true;

    const minX = Math.floor(wx - margin);
    const maxX = Math.floor(wx + margin);
    const minZ = Math.floor(wz - margin);
    const maxZ = Math.floor(wz + margin);
    for (let ty = minZ; ty <= maxZ; ty++) {
      if (ty < 0 || ty >= ROWS) continue;
      for (let tx = minX; tx <= maxX; tx++) {
        if (tx < 0 || tx >= COLS) continue;
        const ch = floor.rows[ty][tx];
        if (!CAM_OCCLUDERS.has(ch) && !(ch === 'S' && curChId !== 'ch1' && wy < 1.85)) continue;
        const cx = Math.max(tx, Math.min(wx, tx + 1));
        const cz = Math.max(ty, Math.min(wz, ty + 1));
        const dx = wx - cx, dz = wz - cz;
        if (dx * dx + dz * dz < margin * margin) return true;
      }
    }
    return false;
  }

  function traceMaxCamDist(pivX, pivY, pivZ, dirX, dirY, dirZ, maxDist, margin = 0.27) {
    const steps = 20;
    for (let i = 1; i <= steps; i++) {
      const d = (maxDist * i) / steps;
      if (isCamBlockedAt(pivX + dirX * d, pivY + dirY * d, pivZ + dirZ * d, margin)) {
        return Math.max(0.58, ((i - 1) / steps) * maxDist);
      }
    }
    return maxDist;
  }

  function desiredCamera(outPos, outLook, dt = 0.016, snap = false) {
    const sinY = Math.sin(camYawCur);
    const cosY = Math.cos(camYawCur);
    const rightX = cosY;
    const rightZ = -sinY;

    if (focused && focusTarget) {
      // デトロイト式・会話時の目線高さダーティ・オーバー・ザ・ショルダー（2ショット構図）
      const tx = focusTarget.x;
      const tz = focusTarget.z;
      outLook.set(tx, focusNpc ? 1.46 : 1.12, tz);

      const pivX = playerPos.x;
      const pivY = 1.54;
      const pivZ = playerPos.z;
      const shSide = (tx > COLS * 0.5 ? -1 : 1) * (portraitView ? 0.34 : 0.48);
      let safeSh = shSide;
      if (isCamBlockedAt(pivX + rightX * shSide, pivY, pivZ + rightZ * shSide, 0.25)) {
        safeSh = isCamBlockedAt(pivX - rightX * shSide, pivY, pivZ - rightZ * shSide, 0.25) ? 0 : -shSide;
      }
      const spX = pivX + rightX * safeSh;
      const spZ = pivZ + rightZ * safeSh;
      const wantD = portraitView ? 2.15 : 1.92;
      const clearD = traceMaxCamDist(spX, pivY, spZ, sinY, 0.03, cosY, wantD, 0.25);
      outPos.set(spX + sinY * clearD, pivY + 0.05, spZ + cosY * clearD);
      return clearD;
    }

    // 通常探索時：コナー（Detroit: Become Human）と同じ黄金比シルエット（太もも上〜全身7割・右75%に空間が広く抜ける構図）
    const baseDist = portraitView ? 3.15 : 2.86;
    const shoulderOff = portraitView ? 0.35 : 0.52;

    // 主人公の胸・首元の安全ピボットからまず右肩オフセットの壁当たりを検証
    const pivX = playerPos.x;
    const pivY = 1.50;
    const pivZ = playerPos.z;
    const maxShoulder = traceMaxCamDist(pivX, pivY, pivZ, rightX, 0, rightZ, shoulderOff, 0.24);
    const spX = pivX + rightX * maxShoulder;
    const spZ = pivZ + rightZ * maxShoulder;

    // ピッチ角に応じたカメラ方向ベクトル（後ろ＋わずかに上）
    const cosP = Math.cos(camPitchCur);
    const sinP = Math.sin(camPitchCur);
    const backX = sinY * cosP;
    const backY = sinP;
    const backZ = cosY * cosP;

    const clearDist = traceMaxCamDist(spX, pivY, spZ, backX, backY, backZ, baseDist, 0.28);
    if (snap) {
      camSafeDist = clearDist;
    } else if (clearDist < camSafeDist) {
      // 壁が近づいたときは即座に手前へ寄せて壁裏めり込みをゼロにする
      camSafeDist += (clearDist - camSafeDist) * (1 - Math.exp(-dt * 26));
    } else {
      // 壁から離れたときは滑らかに元の距離へ戻す
      camSafeDist += (clearDist - camSafeDist) * (1 - Math.exp(-dt * 6.5));
    }

    outPos.set(
      spX + backX * camSafeDist,
      THREE.MathUtils.clamp(pivY + 0.14 + backY * camSafeDist, 0.72, ROOM_H - 0.24),
      spZ + backZ * camSafeDist,
    );

    // 視線ターゲット：右肩越しに前方の部屋空間が広く抜ける3.6m先の目線ポイント
    const lookAhead = 3.6;
    const leadX = playerVel.x * 0.08;
    const leadZ = playerVel.y * 0.08;
    outLook.set(
      spX - sinY * lookAhead + leadX,
      1.36 - sinP * 1.15,
      spZ - cosY * lookAhead + leadZ,
    );
    return camSafeDist;
  }

  function snapCameraToPlayer() {
    camYawCur = camYawGoal;
    camPitchCur = camPitchGoal;
    const d = desiredCamera(camPosCur, camLookCur, 0.016, true);
    camera.position.copy(camPosCur);
    camera.lookAt(camLookCur);
    if (player) setAvatarCamFade(player, THREE.MathUtils.clamp((d - 0.55) / 0.55, 0.18, 1.0), scanOn);
  }

  function focus(cx, cy) {
    if (REDUCE || focused) return;
    focused = true;
    focusNpc = null;
    const tx = cx + 0.5, tz = cy + 0.5;
    focusTarget = new THREE.Vector3(tx, 0, tz);
    const toObjYaw = Math.atan2(tx - playerPos.x, tz - playerPos.z);
    playerYaw = toObjYaw;
    camYawGoal = wrapAngle(behindYawOf(toObjYaw) + 0.26);
  }

  function unfocus(instant = false) {
    camYawVel = 0;
    focusNpc = null;
    if (!focused) {
      if (instant) snapCameraToPlayer();
      return;
    }
    focused = false;
    focusTarget = null;
    camYawGoal = behindYawOf(playerYaw);
    if (instant) snapCameraToPlayer();
  }

  // 会話・重要装置への映画的オーバー・ザ・ショルダー2ショット寄り
  function stageFocus(spec) {
    if (!spec || spec === 'reset') { unfocus(); return; }
    if (spec === 'wide') {
      focused = false;
      focusTarget = null;
      focusNpc = null;
      camYawGoal = behindYawOf(playerYaw);
      return;
    }
    const targetKey = typeof spec === 'string' ? spec : spec.target;
    const customYaw = typeof spec === 'object' && typeof spec.yaw === 'number' ? spec.yaw : null;
    if (!targetKey) { unfocus(); return; }
    const npc = npcs.find(n => n.id === targetKey || n.look === targetKey);
    let tx = null, tz = null;
    if (npc) {
      tx = npc.pos.x;
      tz = npc.pos.z;
      npc.yaw = Math.atan2(playerPos.x - tx, playerPos.z - tz);
    } else if (floor && floor.objects) {
      let obj = floor.objects.find(o => o.id === targetKey);
      if (!obj && targetKey === 'terminal') {
        for (const fb of ['xuanniao', 'xterm', 'monitors', 'wrack', 'servers']) {
          obj = floor.objects.find(o => o.id === fb);
          if (obj) break;
        }
      }
      if (obj) {
        tx = obj.x + (obj.w || 1) * 0.5;
        tz = obj.y + (obj.h || 1) * 0.5;
      }
    }
    if (tx == null || tz == null) return;
    const toTargetYaw = Math.atan2(tx - playerPos.x, tz - playerPos.z);
    playerYaw = toTargetYaw;
    if (!REDUCE) {
      focused = true;
      focusNpc = npc || null;
      // 話し相手の顔・上半身を主軸に、手前に主人公の肩が入る映画2ショット位置
      focusTarget = new THREE.Vector3(
        THREE.MathUtils.lerp(playerPos.x, tx, 0.72),
        0,
        THREE.MathUtils.lerp(playerPos.z, tz, 0.72),
      );
      if (customYaw != null) {
        camYawGoal = customYaw;
      } else {
        const baseBehind = behindYawOf(toTargetYaw);
        const sideSign = tx >= COLS * 0.5 ? -1 : 1;
        camYawGoal = wrapAngle(baseBehind + sideSign * 0.32);
      }
    }
  }

  /* ---------- 大気スカイドーム・紅葉並木都市景観・実寸天井＆照明ダクト建築 ---------- */

  function buildOutdoorAndSkyline(style, isDay, fogHex) {
    const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
    // 全マップ（地下の明かり取り高窓から覗く夜空も含む）に大気グラデーションドームを配置
    floorGroup.add(createSkyDome(isDay, fogHex, style));
    if (th.sky === 'none') return;

    const skyGrp = new THREE.Group();
    let seed = 1337;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

    const towerMatDark = new THREE.MeshStandardMaterial({ color: isDay ? 0x5c728e : 0x0e172a, roughness: 0.55, metalness: 0.32 });
    const towerMatWarm = new THREE.MeshStandardMaterial({ color: isDay ? 0x8a7d6f : 0x161b28, roughness: 0.68, metalness: 0.18 });
    // 昼間はネオン発光バーにせずリアルな反射建築ガラス窓にし、夜間のみ窓明かりをBloom発光させる！
    const winGold = isDay
      ? new THREE.MeshStandardMaterial({ color: 0x2c4259, roughness: 0.14, metalness: 0.82 })
      : new THREE.MeshBasicMaterial({ color: 0xffbe66 });
    const winCyan = isDay
      ? new THREE.MeshStandardMaterial({ color: 0x354f6b, roughness: 0.16, metalness: 0.78 })
      : new THREE.MeshBasicMaterial({ color: th.accent });

    // 周囲を取り囲む都市ビル群（窓明かりがBloomで柔らかく滲む）
    const count = th.sky === 'lake' ? 20 : 52;
    const centerX = COLS / 2, centerZ = ROWS / 2;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.08;
      const radX = COLS * 0.56 + 6 + rand() * 16;
      const radZ = ROWS * 0.56 + 6 + rand() * 16;
      const tx = centerX + Math.cos(ang) * radX;
      const tz = centerZ + Math.sin(ang) * radZ;
      const tw = 2.4 + rand() * 3.8;
      const thg = th.sky === 'lake' ? (2.5 + rand() * 5.0) : (8.0 + rand() * 20.0);
      const td = 2.2 + rand() * 3.2;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, thg, td), i % 3 === 0 ? towerMatWarm : towerMatDark);
      tower.position.set(tx, thg / 2 - 3.0, tz);
      tower.lookAt(centerX, thg / 2 - 3.0, centerZ);
      skyGrp.add(tower);

      const rowsN = Math.floor(thg * (isDay ? 0.65 : 0.88));
      for (let r = 0; r < rowsN; r++) {
        if (rand() < (isDay ? 0.35 : 0.55)) continue;
        const strip = new THREE.Mesh(
          new THREE.PlaneGeometry(tw * (0.38 + rand() * 0.44), isDay ? 0.28 : 0.16),
          rand() > 0.35 ? winGold : winCyan,
        );
        strip.position.set((rand() - 0.5) * tw * 0.18, -thg * 0.42 + r * (isDay ? 1.1 : 0.9), td / 2 + 0.04);
        tower.add(strip);
      }
    }

    // 屋外マップまたは窓のある地下室（2012トロント等）にはリアルな枝葉クラスター街路樹と街灯を配置
    if ((th.outdoor && (style === 'plaza' || style === 'lake')) || style === 'wh12') {
      const trunkMat = new THREE.MeshStandardMaterial({ color: isDay ? 0x3d2e24 : 0x181310, roughness: 0.92 });
      const foliageMats = [0, 1, 2].map(v => new THREE.MeshStandardMaterial({
        map: autumnFoliageTex(v),
        alphaTest: 0.30,
        side: THREE.DoubleSide,
        roughness: 0.78,
        metalness: 0.02,
        color: style === 'wh12' ? 0x28384d : (isDay ? 0xffffff : 0x7b8899),
      }));
      const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x1e2633, roughness: 0.35, metalness: 0.75 });
      const lampBulbMat = new THREE.MeshBasicMaterial({ color: isDay ? 0xdbe6f2 : 0xffe6b8 });

      const treeSpots = style === 'wh12'
        ? [[8.5, -1.6], [13.5, -1.8], [18.5, -1.6], [23.5, -1.9]]
        : [
            [-2.2, 2.5], [COLS + 2.2, 2.5], [-2.2, 8.5], [COLS + 2.2, 8.5], [-2.2, 14.2], [COLS + 2.2, 14.2],
            [4.5, -2.0], [10.5, -2.2], [19.5, -2.2], [25.5, -2.0],
          ];
      const boughGeo = sharedGeo('tree_bough_v14', () => new THREE.PlaneGeometry(1.55, 1.45));
      const trunkGeo = sharedGeo('tree_trunk_v14', () => new THREE.CylinderGeometry(0.11, 0.21, 2.45, 9));
      const branchGeo = sharedGeo('tree_branch_v14', () => new THREE.CylinderGeometry(0.04, 0.085, 1.35, 7));

      treeSpots.forEach(([tx, tz], idx) => {
        const tg = new THREE.Group();
        tg.position.set(tx, 0, tz);
        const tr = new THREE.Mesh(trunkGeo, trunkMat);
        tr.position.y = 1.22;
        tr.castShadow = true;
        tg.add(tr);

        for (const [bx, by, bz, rx, rz] of [
          [-0.36, 2.35, 0.16, 0.24, 0.52],
          [0.38, 2.40, -0.18, -0.22, -0.50],
          [0.06, 2.55, 0.34, 0.46, -0.12],
        ]) {
          const br = new THREE.Mesh(branchGeo, trunkMat);
          br.position.set(bx, by, bz);
          br.rotation.set(rx, idx * 0.7, rz);
          tg.add(br);
        }

        const fm = foliageMats[idx % (style === 'plaza' ? 2 : 3)];
        const clusters = [
          [0, 3.05, 0, 1.25], [-0.72, 2.65, 0.36, 1.02], [0.74, 2.68, -0.34, 1.05],
          [-0.45, 2.85, -0.55, 0.96], [0.48, 2.82, 0.52, 0.98], [0.08, 3.65, 0.14, 1.04],
        ];
        clusters.forEach(([ox, oy, oz, sc], ci) => {
          for (let p = 0; p < 3; p++) {
            const lf = new THREE.Mesh(boughGeo, fm);
            lf.position.set(ox, oy, oz);
            lf.rotation.set((p - 1) * 0.38, (ci * 1.15) + (p * Math.PI) / 3 + idx * 0.5, (ci % 2 ? 0.18 : -0.18));
            lf.scale.setScalar(sc);
            lf.castShadow = true;
            tg.add(lf);
          }
        });
        skyGrp.add(tg);
      });

      // 広場・遊歩道を照らす都市街灯ポール
      const poleGeo = sharedGeo('st_pole_v5', () => new THREE.CylinderGeometry(0.055, 0.08, 3.8, 10));
      const headGeo = sharedGeo('st_head_v5', () => new THREE.CylinderGeometry(0.22, 0.16, 0.28, 12));
      for (const [lx, lz] of [[1.8, 2.2], [COLS - 1.8, 2.2], [1.8, 13.8], [COLS - 1.8, 13.8]]) {
        const pole = new THREE.Mesh(poleGeo, lampPostMat);
        pole.position.set(lx, 1.9, lz);
        const head = new THREE.Mesh(headGeo, lampBulbMat);
        head.position.set(lx, 3.85, lz);
        skyGrp.add(pole, head);
      }

      if (style === 'plaza') {
        // デトロイト本家級の重厚な都市広場ファサード（石灰岩ピラスター建築・レンガ棟・サッシ付きガラス窓・曲線ガラス情報シェルター・舞い落ちた紅葉落葉）
        const stoneMat = new THREE.MeshStandardMaterial({ color: isDay ? 0xc4bdb0 : 0x3b3d46, roughness: 0.76, metalness: 0.05 });
        const stoneTrimMat = new THREE.MeshStandardMaterial({ color: isDay ? 0xa8a092 : 0x2e3038, roughness: 0.72, metalness: 0.08 });
        const brickBldMat = new THREE.MeshStandardMaterial({ color: isDay ? 0x824234 : 0x38201d, roughness: 0.80, metalness: 0.04 });
        const storefrontGlass = new THREE.MeshStandardMaterial({ color: isDay ? 0x253b52 : 0x0d1a2b, roughness: 0.10, metalness: 0.88 });
        const mullionMat = new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.42, metalness: 0.65 });
        const awningMat = new THREE.MeshStandardMaterial({ color: 0x1e2b3d, roughness: 0.55, metalness: 0.35 });

        for (const [fx, fz, fw, fh, matB] of [
          [7.5, -4.8, 11.5, 13.5, stoneMat],
          [21.5, -5.0, 12.0, 12.0, brickBldMat],
          [-4.8, 8.5, 4.2, 14.0, stoneMat],
          [COLS + 4.8, 8.5, 4.2, 13.0, stoneMat],
        ]) {
          const bld = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 3.4), matB);
          bld.position.set(fx, fh / 2 - 0.2, fz);
          skyGrp.add(bld);
          const cornice = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.34, 0.34, 3.74), stoneTrimMat);
          cornice.position.set(fx, 4.1, fz);
          const topCornice = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.42, 0.42, 3.82), stoneTrimMat);
          topCornice.position.set(fx, 8.8, fz);
          skyGrp.add(cornice, topCornice);
          if (Math.abs(fz) > 4.0 && fw > 8) {
            for (let bx = -fw * 0.36; bx <= fw * 0.36; bx += 2.6) {
              const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, fh, 0.24), stoneTrimMat);
              pil.position.set(fx + bx - 1.25, fh / 2 - 0.2, fz + 1.72);
              const frameLo = new THREE.Mesh(new THREE.BoxGeometry(1.94, 2.84, 0.08), mullionMat);
              frameLo.position.set(fx + bx, 1.85, fz + 1.71);
              const bay = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 2.68), storefrontGlass);
              bay.position.set(fx + bx, 1.85, fz + 1.76);
              const frameHi = new THREE.Mesh(new THREE.BoxGeometry(1.74, 2.28, 0.08), mullionMat);
              frameHi.position.set(fx + bx, 6.2, fz + 1.71);
              const upBay = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 2.12), storefrontGlass);
              upBay.position.set(fx + bx, 6.2, fz + 1.76);
              const mulH = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 0.10), stoneTrimMat);
              mulH.position.set(fx + bx, 6.2, fz + 1.74);
              const mulV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.16, 0.10), stoneTrimMat);
              mulV.position.set(fx + bx, 6.2, fz + 1.74);
              const awn = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.14, 0.86), awningMat);
              awn.position.set(fx + bx, 3.32, fz + 2.05);
              skyGrp.add(pil, frameLo, bay, frameHi, upBay, mulH, mulV, awn);
            }
          }
        }

        // 曲線アルミフレーム＆透過ブルーガラスの近未来トランジット／AI広報パビリオン（広場北歩道沿い）
        const pavGrp = new THREE.Group();
        pavGrp.position.set(COLS * 0.5, 0, -1.35);
        const archMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.24, metalness: 0.72 });
        const pavBlueGlass = new THREE.MeshStandardMaterial({
          color: 0x2979d8,
          emissive: 0x0f3b7a,
          emissiveIntensity: isDay ? 0.38 : 0.75,
          roughness: 0.08,
          metalness: 0.35,
          transparent: true,
          opacity: 0.78,
        });
        const pavRoof = new THREE.Mesh(roundedSlabGeo(4.4, 0.14, 1.55, 0.12, 0.04), archMat);
        pavRoof.position.set(0, 2.52, 0);
        const pavBase = new THREE.Mesh(roundedSlabGeo(4.4, 0.06, 1.55, 0.08, 0.02), new THREE.MeshStandardMaterial({ color: 0x274d8a, roughness: 0.42, metalness: 0.25 }));
        pavBase.position.set(0, 0.03, 0);
        const pavSideL = new THREE.Mesh(roundedSlabGeo(0.14, 2.52, 1.55, 0.06, 0.02), archMat);
        pavSideL.position.set(-2.14, 1.27, 0);
        const pavSideR = new THREE.Mesh(roundedSlabGeo(0.14, 2.52, 1.55, 0.06, 0.02), archMat);
        pavSideR.position.set(2.14, 1.27, 0);
        const pavBack = new THREE.Mesh(new THREE.BoxGeometry(4.16, 2.38, 0.06), pavBlueGlass);
        pavBack.position.set(0, 1.27, -0.68);
        const pavStripe = new THREE.Mesh(new THREE.PlaneGeometry(4.12, 0.11), new THREE.MeshBasicMaterial({ color: 0x5cd2ff }));
        pavStripe.position.set(0, 1.15, -0.64);
        pavGrp.add(pavRoof, pavBase, pavSideL, pavSideR, pavBack, pavStripe);
        skyGrp.add(pavGrp);

        // 石畳の縁や並木下に舞い落ちた紅葉の落ち葉（InstancedMesh 1ドローコールで140枚描画）
        const leafFallGeo = sharedGeo('autumn_leaf_q', () => new THREE.PlaneGeometry(0.11, 0.075));
        const leafFallMat = new THREE.MeshStandardMaterial({ color: 0xd4782a, roughness: 0.78, side: THREE.DoubleSide });
        const leafInst = new THREE.InstancedMesh(leafFallGeo, leafFallMat, 140);
        const dm = new THREE.Object3D();
        const lc = new THREE.Color();
        const leafPalette = [0xd97d2b, 0xc45624, 0xe3a13b, 0x9e3f1f];
        for (let i = 0; i < 140; i++) {
          const edgeBand = i % 3 === 0;
          const lx = 1.4 + rand() * (COLS - 2.8);
          const lz = edgeBand ? (1.2 + rand() * 2.4) : (1.2 + rand() * (ROWS - 3.2));
          dm.position.set(lx, 0.014 + (i % 5) * 0.0008, lz);
          dm.rotation.set(-Math.PI / 2, 0, rand() * Math.PI * 2);
          const sc = 0.75 + rand() * 0.75;
          dm.scale.set(sc, sc, 1);
          dm.updateMatrix();
          leafInst.setMatrixAt(i, dm.matrix);
          lc.setHex(leafPalette[i % leafPalette.length]);
          leafInst.setColorAt(i, lc);
        }
        leafInst.instanceMatrix.needsUpdate = true;
        if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
        floorGroup.add(leafInst);
      }
    }

    floorGroup.add(skyGrp);
  }

  // 3.35m天井構造・露出鉄骨Iビーム・空調ダクト・発光蛍光灯／埋め込みLEDトラフを一括構築
  function buildCeilingArchitecture(style, northWallY, southWallY, floorDepth, floorMidZ, isDay) {
    const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
    if (th.outdoor) return;

    const cMat = ceilingMaterial(style);
    cMat.map.repeat.set(COLS / 3, floorDepth / 3);
    const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, floorDepth), cMat);
    ceilMesh.rotation.x = Math.PI / 2;
    ceilMesh.position.set(COLS / 2, ROOM_H, floorMidZ);
    ceilMesh.receiveShadow = true;
    floorGroup.add(ceilMesh);

    const kind = th.ceil || 'acoustic';
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.42, metalness: 0.72 });
    const ductMat = new THREE.MeshStandardMaterial({ color: 0x69768a, roughness: 0.30, metalness: 0.80 });
    const pipeRedMat = new THREE.MeshStandardMaterial({ color: 0x8c2d27, roughness: 0.38, metalness: 0.55 });
    const warmTubeMat = new THREE.MeshBasicMaterial({ color: style === 'annex' ? 0xffd79e : 0xf2f8ff });
    const cyanStripMat = new THREE.MeshBasicMaterial({ color: style === 'f22' ? 0x7be6ff : 0xf4f8ff });

    if (kind === 'basement' || kind === 'industrial') {
      // 地下研究室・旧倉庫・データセンター：露出H鋼ビーム＋亜鉛メッキ空調ダクト＋スプリンクラー赤配管＋吊り下げ2灯式蛍光灯！
      const beamGeo = sharedGeo('c_ibeam_v5', () => new THREE.BoxGeometry(COLS - 0.4, 0.22, 0.20));
      for (let z = northWallY + 2.5; z <= southWallY - 1.5; z += 3.0) {
        const bm = new THREE.Mesh(beamGeo, steelMat);
        bm.position.set(COLS / 2, ROOM_H - 0.11, z);
        bm.castShadow = true;
        floorGroup.add(bm);
      }
      // 空調スパイラルダクト＆消火赤パイプ
      const ductGeo = sharedGeo('c_duct_v5', () => new THREE.CylinderGeometry(0.21, 0.21, COLS - 1.2, 14));
      const d1 = new THREE.Mesh(ductGeo, ductMat);
      d1.rotation.z = Math.PI / 2;
      d1.position.set(COLS / 2, ROOM_H - 0.34, northWallY + 3.6);
      const pipeGeo = sharedGeo('c_pipe_v5', () => new THREE.CylinderGeometry(0.042, 0.042, COLS - 1.0, 10));
      const p1 = new THREE.Mesh(pipeGeo, pipeRedMat);
      p1.rotation.z = Math.PI / 2;
      p1.position.set(COLS / 2, ROOM_H - 0.25, southWallY - 3.2);
      floorGroup.add(d1, p1);

      // 吊り下げ工業用蛍光灯シェード（Bloomでリアルに発光し、濡れた床のReflectorにも映り込む！）
      const hoodGeo = sharedGeo('fl_hood_v5', () => new THREE.BoxGeometry(1.42, 0.06, 0.28));
      const tubeGeo = sharedGeo('fl_tube_v5', () => new THREE.CylinderGeometry(0.018, 0.018, 1.34, 8));
      const rodGeo = sharedGeo('fl_rod_v5', () => new THREE.CylinderGeometry(0.008, 0.008, 0.46, 6));
      const hazeMat = new THREE.MeshBasicMaterial({
        map: softGlowTex(),
        color: style === 'annex' ? 0xffcf8c : 0xd8eeff,
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const hazeGeo = sharedGeo('fl_haze_v5', () => new THREE.PlaneGeometry(1.9, 1.3));

      for (const fz of [northWallY + 3.8, floorMidZ, southWallY - 3.6]) {
        for (let fx = 4.5; fx <= COLS - 4.5; fx += 5.2) {
          const fg = new THREE.Group();
          fg.position.set(fx, ROOM_H - 0.46, fz);
          const hood = new THREE.Mesh(hoodGeo, steelMat);
          const tA = new THREE.Mesh(tubeGeo, kind === 'industrial' ? cyanStripMat : warmTubeMat);
          tA.rotation.z = Math.PI / 2; tA.position.set(0, -0.032, -0.06);
          const tB = new THREE.Mesh(tubeGeo, kind === 'industrial' ? cyanStripMat : warmTubeMat);
          tB.rotation.z = Math.PI / 2; tB.position.set(0, -0.032, 0.06);
          const rL = new THREE.Mesh(rodGeo, steelMat); rL.position.set(-0.56, 0.23, 0);
          const rR = new THREE.Mesh(rodGeo, steelMat); rR.position.set(0.56, 0.23, 0);
          const hz = new THREE.Mesh(hazeGeo, hazeMat);
          hz.position.set(0, -0.45, 0);
          fg.add(hood, tA, tB, rL, rR, hz);
          floorGroup.add(fg);
        }
      }
    } else {
      // モダンオフィス・ラボ・ホワイトハウス・ジュネーブ：埋め込み建築LEDリニア照明トラフ
      const bezelGeo = sharedGeo('led_bez_v5', () => new THREE.BoxGeometry(1.85, 0.04, 0.32));
      const panelGeo = sharedGeo('led_pan_v5', () => new THREE.PlaneGeometry(1.76, 0.24));
      const ledMat = new THREE.MeshBasicMaterial({
        color: kind === 'coffered' ? 0xfff0d4 : (isDay ? 0xf5faff : 0xe6f4ff),
      });
      for (const lz of [northWallY + 3.4, floorMidZ, southWallY - 3.4]) {
        for (let lx = 4.0; lx <= COLS - 4.0; lx += 4.4) {
          const bez = new THREE.Mesh(bezelGeo, steelMat);
          bez.position.set(lx, ROOM_H - 0.02, lz);
          const pan = new THREE.Mesh(panelGeo, ledMat);
          pan.rotation.x = Math.PI / 2;
          pan.position.set(lx, ROOM_H - 0.042, lz);
          floorGroup.add(bez, pan);
        }
      }
    }
  }

  function buildWeather(style, isDay) {
    if (weatherParticles) { fxGroup.remove(weatherParticles); weatherParticles.geometry.dispose(); weatherParticles.material.dispose(); weatherParticles = null; }
    const th = ROOM_THEMES[style] || ROOM_THEMES.f38;
    const weather = controller.weather();
    const isSnow = !isDay && weather === 'snow';
    const isRain = !isDay && weather !== 'clear' && !isSnow;

    const count = isSnow ? 220 : (isRain && th.outdoor) ? 200 : 110;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count);
    const mode = isSnow ? 'snow' : (isRain && th.outdoor) ? 'rain' : 'dust';
    for (let i = 0; i < count; i++) {
      pos[i * 3] = Math.random() * (COLS + 2) - 1;
      pos[i * 3 + 1] = Math.random() * 3.1 + 0.25;
      pos[i * 3 + 2] = Math.random() * ROWS;
      vel[i] = mode === 'snow' ? (0.7 + Math.random() * 0.7) : mode === 'rain' ? (6.0 + Math.random() * 4.5) : (0.04 + Math.random() * 0.08);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: mode === 'snow' ? 0xeef5ff : mode === 'rain' ? 0x9cd8ff : (isDay ? 0xfff2dc : 0xd8ecff),
      size: mode === 'snow' ? 0.09 : mode === 'rain' ? 0.07 : 0.038,
      transparent: true,
      opacity: mode === 'snow' ? 0.75 : mode === 'rain' ? 0.42 : 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    weatherParticles = new THREE.Points(geo, mat);
    weatherParticles.userData = { vel, mode, outdoor: !!th.outdoor };
    fxGroup.add(weatherParticles);
  }

  // 2012年トロント大学・地下研究室（第1章）専用の自作AlexNet GTX 580×2枚オープンPCリグ＆扇風機！
  function build2012AlexNetRig(cx, cz, yaw, vHash, mats) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = yaw;
    floorGroup.add(g);

    // 使い込まれた実験作業机
    const top = new THREE.Mesh(roundedSlabGeo(0.98, 0.052, 0.82, 0.03, 0.008), mats.woodMat);
    top.position.set(0, 0.73, 0); top.castShadow = true; top.receiveShadow = true;
    const legG = sharedGeo('rig12_leg', () => new THREE.BoxGeometry(0.05, 0.71, 0.05));
    for (const [lx, lz] of [[-0.43, -0.35], [0.43, -0.35], [-0.43, 0.35], [0.43, 0.35]]) {
      const leg = new THREE.Mesh(legG, mats.frameIron);
      leg.position.set(lx, 0.355, lz);
      leg.castShadow = true;
      g.add(leg);
    }
    g.add(top);

    if (vHash % 2 === 0) {
      // むき出しオープンフレームのマザーボード＋GTX 580 2枚並列＋結束バンド固定の首振り扇風機！
      const mobo = new THREE.Mesh(sharedGeo('rig12_mb', () => new THREE.BoxGeometry(0.38, 0.022, 0.32)), new THREE.MeshStandardMaterial({ color: 0x164a32, roughness: 0.45, metalness: 0.35 }));
      mobo.position.set(-0.14, 0.768, 0.04);
      g.add(mobo);
      // 2枚の分厚いGeForce GTX 580 GPU（銅ヒートパイプ＋発光LED）
      const gpuBodyG = sharedGeo('rig12_gpu', () => new THREE.BoxGeometry(0.30, 0.125, 0.055));
      const pipeG = sharedGeo('rig12_hp', () => new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8));
      for (const gz of [-0.04, 0.06]) {
        const gpu = new THREE.Mesh(gpuBodyG, mats.obsidianMat);
        gpu.position.set(-0.14, 0.845, gz);
        gpu.castShadow = true;
        const hp = new THREE.Mesh(pipeG, mats.brassMat);
        hp.rotation.z = Math.PI / 2;
        hp.position.set(-0.14, 0.91, gz + 0.022);
        const led = new THREE.Mesh(sharedGeo('rig12_gled', () => new THREE.BoxGeometry(0.06, 0.014, 0.01)), mats.ledGreenMat);
        led.position.set(-0.04, 0.895, gz + 0.03);
        g.add(gpu, hp, led);
      }
      // ATX電源ユニット＆赤黄ハーネス配線
      const psu = new THREE.Mesh(sharedGeo('rig12_psu', () => new THREE.BoxGeometry(0.18, 0.11, 0.17)), mats.darkMetal);
      psu.position.set(-0.32, 0.81, -0.20);
      const cab = new THREE.Mesh(sharedGeo('rig12_cab', () => new THREE.TorusGeometry(0.09, 0.011, 6, 14, Math.PI)), mats.ledAmberMat);
      cab.position.set(-0.23, 0.86, -0.10);
      g.add(psu, cab);

      // ガタガタ首を振る卓上扇風機（GPUへ直風を当てて冷却！）
      const fanBase = new THREE.Mesh(sharedGeo('rig12_fb', () => new THREE.CylinderGeometry(0.09, 0.11, 0.03, 14)), mats.whiteTopMat);
      fanBase.position.set(0.24, 0.77, 0.10);
      const fanNeck = new THREE.Mesh(sharedGeo('rig12_fn', () => new THREE.CylinderGeometry(0.018, 0.022, 0.22, 10)), mats.whiteTopMat);
      fanNeck.position.set(0.24, 0.88, 0.10);
      const fanHead = new THREE.Group();
      fanHead.position.set(0.24, 1.00, 0.10);
      fanHead.rotation.y = -Math.PI / 2 - 0.15;
      const cage = new THREE.Mesh(sharedGeo('rig12_fc', () => new THREE.CylinderGeometry(0.145, 0.145, 0.055, 18, 1, true)), new THREE.MeshStandardMaterial({ color: 0xcfd8e6, metalness: 0.7, roughness: 0.3, wireframe: true }));
      cage.rotation.x = Math.PI / 2;
      const blades = new THREE.Mesh(sharedGeo('rig12_fbl', () => new THREE.BoxGeometry(0.22, 0.04, 0.01)), mats.ledCyanMat);
      fanHead.add(cage, blades);
      g.add(fanBase, fanNeck, fanHead);
      animatedProps.push({ kind: 'fan12', fanHead, blades, phase: cx * 1.7 + cz });
    } else {
      // 隣には15.4%誤差急降下グラフを映す当時の液晶モニター2台＆ハンダごて台
      const scrMatA = new THREE.MeshBasicMaterial({ map: alexnetScreenTex(0) });
      const scrMatB = new THREE.MeshBasicMaterial({ map: alexnetScreenTex(1) });
      for (const [mx, myaw, sm] of [[-0.21, 0.18, scrMatA], [0.22, -0.20, scrMatB]]) {
        const mg = new THREE.Group();
        mg.position.set(mx, 0.756, -0.06);
        mg.rotation.y = myaw;
        const st = new THREE.Mesh(sharedGeo('rig12_ms', () => new THREE.BoxGeometry(0.14, 0.016, 0.12)), mats.obsidianMat);
        const neck = new THREE.Mesh(sharedGeo('rig12_mn', () => new THREE.BoxGeometry(0.036, 0.16, 0.03)), mats.obsidianMat);
        neck.position.y = 0.08;
        const body = new THREE.Mesh(roundedSlabGeo(0.42, 0.28, 0.035, 0.015, 0.006), mats.obsidianMat);
        body.position.y = 0.24;
        const scr = new THREE.Mesh(sharedGeo('rig12_mscr', () => new THREE.PlaneGeometry(0.38, 0.24)), sm);
        scr.position.set(0, 0.24, 0.02);
        mg.add(st, neck, body, scr);
        g.add(mg);
      }
    }
  }

  function loadFloor(id, arriveKey) {
    unfocus(true);
    clearNpcs();
    if (floorReflector) {
      try { floorReflector.getRenderTarget().dispose(); } catch (_) {}
      floorReflector = null;
    }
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
    camYawVel = 0;
    camPitchGoal = 0.065;
    camPitchCur = 0.065;
    moveRefYaw = null;
    manualLookUntil = 0;
    footstepDist = 0;
    armed = null;
    curTargetKey = '';
    lastPromptKey = '__init__';
    cancelRoute();
    hoverRing.visible = false;

    const f = controller.floors()[id];
    floor = f;
    curChId = (controller.chapterId && controller.chapterId()) || '';
    const isBasement2012 = curChId === 'ch1';
    const effStyle = isBasement2012 ? 'wh12' : f.style;
    day = controller.light() === 'day' && !INDOOR.has(f.style);
    look = controller.playerLook();

    const th = ROOM_THEMES[effStyle] || ROOM_THEMES.f38;
    const bgHex = day ? (effStyle === 'lake' ? 0x6c96c2 : 0x52759e) : th.fog;
    scene.background.setHex(bgHex);
    scene.fog.color.setHex(bgHex);
    scene.fog.density = th.outdoor ? (day ? 0.008 : 0.014) : (day ? 0.011 : 0.018);

    hemiLight.color.setHex(day ? 0xf2f7ff : th.amb);
    hemiLight.groundColor.setHex(day ? 0x4b5c75 : 0x1d2536);
    hemiLight.intensity = day ? 1.45 : th.ambI;
    dirLight.color.setHex(day ? 0xfff6e5 : th.dir);
    dirLight.intensity = day ? 1.85 : th.dirI;
    rimLight.color.setHex(th.accent);
    rimLight.intensity = day ? 0.28 : 0.42;

    buildOutdoorAndSkyline(effStyle, day, bgHex);

    const rows = f.rows;
    const at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? '#' : rows[y][x]);
    const northWallY = !/[^#WEHVAINJX]/.test(rows[1]) ? 1 : 0;
    const southWallY = !/[^#X]/.test(rows[ROWS - 2]) ? ROWS - 2 : ROWS - 1;
    northBoundZ = northWallY;
    southBoundZ = southWallY + 1;
    const floorDepth = southWallY - northWallY + 1;
    const floorMidZ = (northWallY + southWallY + 1) / 2;

    // リアルタイム平面鏡面リフレクター（濡れた石畳・磨き大理石・地下コンクリートに照明と人物がリアルに映り込む！）
    const useRefl = (th.refl || 0) >= 0.12 && !REDUCE;
    if (useRefl) {
      const vw = el.clientWidth || window.innerWidth;
      const vh = el.clientHeight || window.innerHeight;
      const rScale = isCoarse ? 0.34 : 0.5;
      floorReflector = new Reflector(new THREE.PlaneGeometry(COLS, floorDepth), {
        clipBias: 0.003,
        textureWidth: Math.max(256, Math.floor(vw * rScale)),
        textureHeight: Math.max(256, Math.floor(vh * rScale)),
        color: day ? 0x9ab0c9 : 0x6e829e,
      });
      floorReflector.rotation.x = -Math.PI / 2;
      floorReflector.position.set(COLS / 2, -0.005, floorMidZ);
      floorGroup.add(floorReflector);
    }

    const flMat = floorMaterial(effStyle, { useReflector: useRefl });
    flMat.map.repeat.set(COLS / 3, floorDepth / 3);
    if (flMat.normalMap) flMat.normalMap.repeat.set(COLS / 3, floorDepth / 3);
    if (flMat.roughnessMap) flMat.roughnessMap.repeat.set(COLS / 3, floorDepth / 3);
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, floorDepth), flMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(COLS / 2, 0, floorMidZ);
    floorMesh.receiveShadow = true;
    floorGroup.add(floorMesh);

    const groundSkirt = new THREE.Mesh(
      new THREE.PlaneGeometry(th.outdoor || isBasement2012 ? 150 : COLS + 2, th.outdoor || isBasement2012 ? 150 : floorDepth + 2),
      new THREE.MeshStandardMaterial({ color: th.outdoor ? (day ? 0x3b4452 : 0x141b26) : 0x0b0f17, roughness: 0.85, metalness: 0.15 }),
    );
    groundSkirt.rotation.x = -Math.PI / 2;
    groundSkirt.position.set(COLS / 2, -0.03, floorMidZ);
    floorGroup.add(groundSkirt);

    buildCeilingArchitecture(effStyle, northWallY, southWallY, floorDepth, floorMidZ, day);

    const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    const S0 = controller.state();
    for (const o of (f.objects || [])) {
      if (o.when && !o.when(S0)) continue;
      const ow = o.w || 1, oh = o.h || 1;
      const box = new THREE.Mesh(new THREE.BoxGeometry(ow, 1.95, oh), hitMat);
      box.position.set(o.x + ow / 2, 0.97, o.y + oh / 2);
      box.userData = { obj: o };
      objHitGroup.add(box);
      if (controller.cost({ kind: 'object', id: o.id, obj: o })) {
        const dia = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.09, 0),
          new THREE.MeshBasicMaterial({ color: 0xf3ae4e, transparent: true, opacity: 0.82 }),
        );
        dia.position.set(o.x + ow / 2, 1.62, o.y + oh / 2);
        dia.visible = false;
        floorGroup.add(dia);
        animatedProps.push({ kind: 'beacon', mesh: dia, baseY: 1.62, phase: o.x * 1.3 + o.y });
      }
    }

    const wallMat = wallMaterial(effStyle);
    const dadoMat = dadoMaterial(effStyle);
    const wallCapMat = new THREE.MeshStandardMaterial({ color: th.cap, roughness: 0.68, metalness: 0.20 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xa4e6ff, transparent: true, opacity: 0.20, roughness: 0.05, metalness: 0.48, depthWrite: false });
    const partGlassMat = new THREE.MeshStandardMaterial({ color: 0xc2eeff, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.35, depthWrite: false });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2f3c50, roughness: 0.34, metalness: 0.68 });
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x161d2b, roughness: 0.40, metalness: 0.58 });
    const frameIron = new THREE.MeshStandardMaterial({ color: f.style === 'wh' ? 0x22262e : 0x2e3b50, roughness: 0.30, metalness: 0.76 });
    const brushedSteel = new THREE.MeshStandardMaterial({ color: 0x9aa8bd, roughness: 0.24, metalness: 0.84 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d9e6, roughness: 0.15, metalness: 0.92 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a462, roughness: 0.28, metalness: 0.82 });
    const elevDoorMat = new THREE.MeshStandardMaterial({ color: 0xb89a64, roughness: 0.24, metalness: 0.80 });
    const woodMat = woodMaterial(f.style === 'bj' || f.style === 'ww' ? '#7b4d35' : '#6c4d3b');
    const deskTopMat = woodMaterial('#926f52');
    const clothNrmProp = clothNormalTex();
    const leatherRghProp = skinRoughTex();
    const darkLeatherMat = new THREE.MeshStandardMaterial({ color: 0x212834, roughness: 0.54, roughnessMap: leatherRghProp, metalness: 0.08 });
    const srvMat = new THREE.MeshStandardMaterial({ map: serverFrontTex(), emissive: 0x3895cc, emissiveMap: serverFrontTex(), emissiveIntensity: 1.25, roughness: 0.30, metalness: 0.48 });
    const monAccentHex = f.style === 'md' || f.style === 'hall' ? '#63f09c' : f.style === 'tn' ? '#ff6b5e' : '#5ce1ff';
    const monMats = isBasement2012
      ? [0, 1, 0, 1].map(v => new THREE.MeshBasicMaterial({ map: alexnetScreenTex(v) }))
      : [0, 1, 2, 3].map(v => new THREE.MeshBasicMaterial({ map: monitorScreenTex(monAccentHex, v) }));
    const wbMat = new THREE.MeshStandardMaterial({ map: whiteboardTex(), roughness: 0.20, metalness: 0.04 });
    const embMat = new THREE.MeshStandardMaterial({ map: emblemTex(f.style), roughness: 0.26, metalness: 0.38 });
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x3f5575, roughness: 0.76, metalness: 0.04, normalMap: clothNrmProp, normalScale: new THREE.Vector2(0.32, 0.32) });
    const sofaCushionMat = new THREE.MeshStandardMaterial({ color: 0x50698e, roughness: 0.78, metalness: 0.03, normalMap: clothNrmProp, normalScale: new THREE.Vector2(0.35, 0.35) });
    const pillowWarmMat = new THREE.MeshStandardMaterial({ color: 0xb85e47, roughness: 0.85, metalness: 0.02, normalMap: clothNrmProp, normalScale: new THREE.Vector2(0.36, 0.36) });
    const pillowTealMat = new THREE.MeshStandardMaterial({ color: 0x3b7c87, roughness: 0.85, metalness: 0.02, normalMap: clothNrmProp, normalScale: new THREE.Vector2(0.36, 0.36) });
    const plantMat = new THREE.MeshStandardMaterial({ color: 0x2f7d4b, roughness: 0.52, metalness: 0.05, side: THREE.DoubleSide });
    const plantLightMat = new THREE.MeshStandardMaterial({ color: 0x4aa365, roughness: 0.48, metalness: 0.05, side: THREE.DoubleSide });
    const potMat = new THREE.MeshStandardMaterial({ color: 0xe3e7ee, roughness: 0.28, metalness: 0.08 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x36261a, roughness: 0.96 });
    const rugMat = new THREE.MeshStandardMaterial({ color: f.style === 'bj' || f.style === 'gv' ? 0x823645 : 0x374f78, roughness: 0.88, metalness: 0.02, normalMap: clothNrmProp, normalScale: new THREE.Vector2(0.42, 0.42) });
    const cableMat = new THREE.MeshBasicMaterial({ color: th.accent, transparent: true, opacity: 0.78 });
    const boxMat = new THREE.MeshStandardMaterial({ map: cardboardTex(), roughness: 0.84, metalness: 0.02 });
    const labGlassMat = new THREE.MeshStandardMaterial({ color: 0x9cecff, transparent: true, opacity: 0.64, roughness: 0.08, metalness: 0.2, emissive: 0x2a7da6, emissiveIntensity: 0.6 });
    const labGreenMat = new THREE.MeshStandardMaterial({ color: 0x6ef0ad, transparent: true, opacity: 0.74, roughness: 0.1, emissive: 0x1d8a55, emissiveIntensity: 0.7 });
    const labAmberMat = new THREE.MeshStandardMaterial({ color: 0xffc66e, transparent: true, opacity: 0.74, roughness: 0.1, emissive: 0x995812, emissiveIntensity: 0.65 });
    const whiteTopMat = new THREE.MeshStandardMaterial({ color: 0xb2bcc9, roughness: 0.34, metalness: 0.10 });
    const keybMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.42, metalness: 0.32 });
    const mugMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.22, metalness: 0.05 });
    const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x26150b, roughness: 0.12, metalness: 0.1 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xc4beb2, roughness: 0.92, metalness: 0.0 });
    const pageEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd1, roughness: 0.9 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe4ad });
    const ledCyanMat = new THREE.MeshBasicMaterial({ color: 0x66e4ff });
    const ledAmberMat = new THREE.MeshBasicMaterial({ color: 0xffbe5c });
    const ledGreenMat = new THREE.MeshBasicMaterial({ color: 0x66f2a3 });
    const ledRedMat = new THREE.MeshBasicMaterial({ color: 0xff6257 });
    const bookMats = [0x35628f, 0x9c3d35, 0x326f50, 0xb88639, 0x524270, 0x2f435c, 0x7c4a38].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 }));

    const rigMats = { woodMat, frameIron, obsidianMat, brassMat, darkMetal, whiteTopMat, ledGreenMat, ledAmberMat, ledCyanMat };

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
    const wallBoxGeo = sharedGeo('wall_box', () => new THREE.BoxGeometry(1, 1, 1));
    const wallCapGeo = sharedGeo('wall_cap_v4', () => new THREE.BoxGeometry(1.0, 0.055, 1.0));
    const pilasterGeo = sharedGeo('wall_pilaster_v5', () => new THREE.BoxGeometry(0.26, ROOM_H, 0.26));
    const leafGeo = leafBladeGeo();
    const benchTopGeo = roundedSlabGeo(0.96, 0.055, 0.8, 0.04, 0.012);
    const srvRackGeo = roundedSlabGeo(0.88, 2.04, 0.84, 0.035, 0.014);
    const srvFaceGeo = sharedGeo('srv_face_v5', () => new THREE.PlaneGeometry(0.76, 1.86));
    const srvBladeGeo = sharedGeo('srv_blade', () => new THREE.BoxGeometry(0.74, 0.16, 0.045));
    const srvHandleGeo = sharedGeo('srv_handle', () => new THREE.BoxGeometry(0.016, 0.08, 0.025));

    // 天井（3.35m）まで届く本格建築ガラスパーティション（腰壁0.72m + クリア強化ガラス1.72m + 上部欄間0.91m）
    const pBaseX1 = sharedGeo('pb5_x1', () => new THREE.BoxGeometry(1.0, 0.72, 0.22));
    const pSillX1 = sharedGeo('ps5_x1', () => new THREE.BoxGeometry(1.0, 0.045, 0.26));
    const pGlassX1 = sharedGeo('pg5_x1', () => new THREE.BoxGeometry(1.0, 1.72, 0.036));
    const pTransX1 = sharedGeo('pt5_x1', () => new THREE.BoxGeometry(1.0, 0.86, 0.22));

    const pBaseZ1 = sharedGeo('pb5_z1', () => new THREE.BoxGeometry(0.22, 0.72, 1.0));
    const pSillZ1 = sharedGeo('ps5_z1', () => new THREE.BoxGeometry(0.26, 0.045, 1.0));
    const pGlassZ1 = sharedGeo('pg5_z1', () => new THREE.BoxGeometry(0.036, 1.72, 1.0));
    const pTransZ1 = sharedGeo('pt5_z1', () => new THREE.BoxGeometry(0.22, 0.86, 1.0));

    const pBaseXE = sharedGeo('pb5_xe', () => new THREE.BoxGeometry(0.84, 0.72, 0.22));
    const pSillXE = sharedGeo('ps5_xe', () => new THREE.BoxGeometry(0.84, 0.045, 0.26));
    const pGlassXE = sharedGeo('pg5_xe', () => new THREE.BoxGeometry(0.84, 1.72, 0.036));
    const pTransXE = sharedGeo('pt5_xe', () => new THREE.BoxGeometry(0.84, 0.86, 0.22));
    const pJambX = sharedGeo('p5_jamb_x', () => new THREE.BoxGeometry(0.11, ROOM_H, 0.26));

    const pBaseZE = sharedGeo('pb5_ze', () => new THREE.BoxGeometry(0.22, 0.72, 0.84));
    const pSillZE = sharedGeo('ps5_ze', () => new THREE.BoxGeometry(0.26, 0.045, 0.84));
    const pGlassZE = sharedGeo('pg5_ze', () => new THREE.BoxGeometry(0.036, 1.72, 0.84));
    const pTransZE = sharedGeo('pt5_ze', () => new THREE.BoxGeometry(0.22, 0.86, 0.84));
    const pJambZ = sharedGeo('p5_jamb_z', () => new THREE.BoxGeometry(0.26, ROOM_H, 0.11));

    const pHubFull = sharedGeo('p5_hub', () => new THREE.BoxGeometry(0.24, ROOM_H, 0.24));
    const pBaseXA = sharedGeo('pb5_xa', () => new THREE.BoxGeometry(0.38, 0.72, 0.22));
    const pGlassXA = sharedGeo('pg5_xa', () => new THREE.BoxGeometry(0.38, 1.72, 0.036));
    const pTransXA = sharedGeo('pt5_xa', () => new THREE.BoxGeometry(0.38, 0.86, 0.22));
    const pBaseZA = sharedGeo('pb5_za', () => new THREE.BoxGeometry(0.22, 0.72, 0.38));
    const pGlassZA = sharedGeo('pg5_za', () => new THREE.BoxGeometry(0.036, 1.72, 0.38));
    const pTransZA = sharedGeo('pt5_za', () => new THREE.BoxGeometry(0.22, 0.86, 0.38));
    const pPostUpper = sharedGeo('p5_post_up', () => new THREE.BoxGeometry(0.09, 1.76, 0.09));
    const pPillarFull = sharedGeo('p5_pillar', () => new THREE.BoxGeometry(0.52, ROOM_H, 0.52));

    const isWallTile = (x, y) => x >= 0 && y >= northWallY && x < COLS && y <= southWallY && WALLISH.has(rows[y][x]);

    function addGlassPartition(x, y, cx, cz) {
      const nL = isWallTile(x - 1, y), nR = isWallTile(x + 1, y);
      const nU = isWallTile(x, y - 1), nD = isWallTile(x, y + 1);
      const hasX = nL || nR;
      const hasZ = nU || nD;

      if (!hasX && !hasZ) {
        const pil = new THREE.Mesh(pPillarFull, dadoMat); pil.position.set(cx, ROOM_H / 2, cz); pil.castShadow = true; pil.receiveShadow = true;
        floorGroup.add(pil);
        return;
      }
      if (nL && nR && !hasZ) {
        const b = new THREE.Mesh(pBaseX1, dadoMat); b.position.set(cx, 0.36, cz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillX1, frameIron); s.position.set(cx, 0.742, cz);
        const g = new THREE.Mesh(pGlassX1, partGlassMat); g.position.set(cx, 1.62, cz);
        const tr = new THREE.Mesh(pTransX1, dadoMat); tr.position.set(cx, 2.92, cz);
        floorGroup.add(b, s, g, tr);
        if ((x + y) % 2 === 0) {
          const post = new THREE.Mesh(pPostUpper, frameIron); post.position.set(cx, 1.62, cz);
          floorGroup.add(post);
        }
        return;
      }
      if (nU && nD && !hasX) {
        const b = new THREE.Mesh(pBaseZ1, dadoMat); b.position.set(cx, 0.36, cz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillZ1, frameIron); s.position.set(cx, 0.742, cz);
        const g = new THREE.Mesh(pGlassZ1, partGlassMat); g.position.set(cx, 1.62, cz);
        const tr = new THREE.Mesh(pTransZ1, dadoMat); tr.position.set(cx, 2.92, cz);
        floorGroup.add(b, s, g, tr);
        if ((x + y) % 2 === 0) {
          const post = new THREE.Mesh(pPostUpper, frameIron); post.position.set(cx, 1.62, cz);
          floorGroup.add(post);
        }
        return;
      }
      if (hasX && !hasZ) {
        const openDir = nL ? 1 : -1;
        const ox = cx - openDir * 0.08;
        const b = new THREE.Mesh(pBaseXE, dadoMat); b.position.set(ox, 0.36, cz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillXE, frameIron); s.position.set(ox, 0.742, cz);
        const g = new THREE.Mesh(pGlassXE, partGlassMat); g.position.set(ox, 1.62, cz);
        const tr = new THREE.Mesh(pTransXE, dadoMat); tr.position.set(ox, 2.92, cz);
        const jamb = new THREE.Mesh(pJambX, frameIron); jamb.position.set(cx + openDir * 0.39, ROOM_H / 2, cz); jamb.castShadow = true;
        floorGroup.add(b, s, g, tr, jamb);
        // 扉開口部の上部を繋ぐ建築ドアヘッダー梁（y=2.35..3.35m）
        if (!isWallTile(x + openDir, y) && (isWallTile(x + openDir * 2, y) || isWallTile(x + openDir * 3, y))) {
          const span = isWallTile(x + openDir * 2, y) ? 1.0 : 2.0;
          if (openDir > 0) {
            const lint = new THREE.Mesh(new THREE.BoxGeometry(span, 0.96, 0.22), dadoMat);
            lint.position.set(cx + 0.5 + span * 0.5, ROOM_H - 0.48, cz);
            floorGroup.add(lint);
          }
        }
        return;
      }
      if (hasZ && !hasX) {
        const openDir = nU ? 1 : -1;
        const oz = cz - openDir * 0.08;
        const b = new THREE.Mesh(pBaseZE, dadoMat); b.position.set(cx, 0.36, oz); b.castShadow = true; b.receiveShadow = true;
        const s = new THREE.Mesh(pSillZE, frameIron); s.position.set(cx, 0.742, oz);
        const g = new THREE.Mesh(pGlassZE, partGlassMat); g.position.set(cx, 1.62, oz);
        const tr = new THREE.Mesh(pTransZE, dadoMat); tr.position.set(cx, 2.92, oz);
        const jamb = new THREE.Mesh(pJambZ, frameIron); jamb.position.set(cx, ROOM_H / 2, cz + openDir * 0.39); jamb.castShadow = true;
        floorGroup.add(b, s, g, tr, jamb);
        return;
      }

      const hub = new THREE.Mesh(pHubFull, frameIron); hub.position.set(cx, ROOM_H / 2, cz); hub.castShadow = true;
      floorGroup.add(hub);
      const addHubArmX = dir => {
        const b = new THREE.Mesh(pBaseXA, dadoMat); b.position.set(cx + dir * 0.31, 0.36, cz);
        const g = new THREE.Mesh(pGlassXA, partGlassMat); g.position.set(cx + dir * 0.31, 1.62, cz);
        const tr = new THREE.Mesh(pTransXA, dadoMat); tr.position.set(cx + dir * 0.31, 2.92, cz);
        floorGroup.add(b, g, tr);
      };
      const addHubArmZ = dir => {
        const b = new THREE.Mesh(pBaseZA, dadoMat); b.position.set(cx, 0.36, cz + dir * 0.31);
        const g = new THREE.Mesh(pGlassZA, partGlassMat); g.position.set(cx, 1.62, cz + dir * 0.31);
        const tr = new THREE.Mesh(pTransZA, dadoMat); tr.position.set(cx, 2.92, cz + dir * 0.31);
        floorGroup.add(b, g, tr);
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

    function propYaw(x, y, ch) {
      if (ch === 'C') {
        for (const d of CARDINALS) {
          const nb = at(x + d.dx, y + d.dy);
          if (nb === 'D' || nb === 'G') return d.yaw;
        }
      }
      if (ch === 'D') {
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

    const maxLights = portraitView || isCoarse ? 5 : 8;
    let pointLightCount = 0;
    const addPoint = (x, y, z, color, intensity, dist, flicker = false) => {
      if (pointLightCount >= maxLights) return null;
      pointLightCount++;
      const l = new THREE.PointLight(color, intensity * (day ? 0.5 : 1), dist, 1.7);
      l.position.set(x, y, z);
      floorGroup.add(l);
      if (flicker) flickerLights.push({ l, base: l.intensity, phase: x * 3.1 });
      return l;
    };

    const outerH = th.outdoor ? OUTDOOR_WALL_H : ROOM_H;
    let hasWater = false;
    let waterMinZ = ROWS, waterMaxZ = 0;

    // ボリューメトリック窓光条（ゴッドレイ）マテリアル
    const godRayMat = new THREE.MeshBasicMaterial({
      map: softGlowTex(),
      color: day ? 0xfff3d6 : (isBasement2012 ? 0x7cb8ff : 0x68b8f8),
      transparent: true,
      opacity: day ? 0.12 : 0.10,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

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
            if (!th.outdoor && (effStyle === 'wh' || effStyle === 'wh12' || effStyle === 'annex')) {
              // 地下室・倉庫：下部コンクリート腰壁(0..0.86m)＋上部赤レンガ/打ち放し壁(0.86..3.35m)の2層リアル建築
              const low = new THREE.Mesh(wallBoxGeo, dadoMat);
              low.scale.set(1.0, 0.86, 1.0);
              low.position.set(cx, 0.43, cz);
              low.castShadow = true; low.receiveShadow = true;
              const upH = outerH - 0.86;
              const up = new THREE.Mesh(wallBoxGeo, wallMat);
              up.scale.set(1.0, upH, 1.0);
              up.position.set(cx, 0.86 + upH / 2, cz);
              up.castShadow = true; up.receiveShadow = true;
              floorGroup.add(low, up);
            } else {
              const wall = new THREE.Mesh(wallBoxGeo, wallMat);
              wall.scale.set(1, outerH, 1);
              wall.position.set(cx, outerH / 2, cz);
              wall.castShadow = true;
              wall.receiveShadow = true;
              floorGroup.add(wall);
            }
            if (th.outdoor) {
              const cap = new THREE.Mesh(wallCapGeo, wallCapMat);
              cap.position.set(cx, outerH + 0.0275, cz);
              floorGroup.add(cap);
            } else if ((isNorthRim || isFrontRim) && x % 5 === 0) {
              // 5m間隔の建築構造柱（ピラスター）で壁面に重厚な陰影リズムを作る
              const pil = new THREE.Mesh(pilasterGeo, frameIron);
              pil.position.set(cx, ROOM_H / 2, cz + (isNorthRim ? 0.46 : -0.46));
              pil.castShadow = true;
              floorGroup.add(pil);
            }
          } else {
            addGlassPartition(x, y, cx, cz);
          }
          continue;
        }
        if (ch === 'W') {
          if (isBasement2012) {
            // 2012年トロント大学・地下室：地上歩道レベルの明かり取り高窓（y=2.10..2.98m）＋鉄格子＋斜めに差し込む深夜の月光ゴッドレイ！
            const baseW = new THREE.Mesh(wallBoxGeo, wallMat);
            baseW.scale.set(1.0, 2.08, 1.0);
            baseW.position.set(cx, 1.04, cz);
            baseW.castShadow = true; baseW.receiveShadow = true;
            const sill = new THREE.Mesh(sharedGeo('bw_sill', () => new THREE.BoxGeometry(1.0, 0.05, 0.48)), frameIron);
            sill.position.set(cx, 2.10, cz);
            const pane = new THREE.Mesh(sharedGeo('bw_pane', () => new THREE.BoxGeometry(0.92, 0.84, 0.04)), new THREE.MeshStandardMaterial({ color: 0x1b3352, transparent: true, opacity: 0.30, roughness: 0.08, metalness: 0.55, depthWrite: false }));
            pane.position.set(cx, 2.54, cz);
            const topW = new THREE.Mesh(sharedGeo('bw_top', () => new THREE.BoxGeometry(1.0, 0.39, 1.0)), wallCapMat);
            topW.position.set(cx, 3.155, cz);
            floorGroup.add(baseW, sill, pane, topW);
            for (const bx of [-0.24, 0, 0.24]) {
              const bar = new THREE.Mesh(sharedGeo('bw_bar', () => new THREE.CylinderGeometry(0.012, 0.012, 0.84, 6)), frameIron);
              bar.position.set(cx + bx, 2.54, cz + 0.12);
              floorGroup.add(bar);
            }
            if (x % 3 === 1) {
              const ray = new THREE.Mesh(sharedGeo('bw_ray', () => new THREE.PlaneGeometry(1.6, 3.8)), godRayMat);
              ray.position.set(cx, 1.45, cz + 1.55);
              ray.rotation.x = -0.68;
              floorGroup.add(ray);
            }
          } else {
            // 高層ビル・ホテル・研究所：実寸3.35mカーテンウォール大窓（腰壁0.56m＋ガラス2.32m＋上部サッシ0.47m）
            const curb = new THREE.Mesh(sharedGeo('win5_curb', () => new THREE.BoxGeometry(1.0, 0.56, 0.36)), dadoMat);
            curb.position.set(cx, 0.28, cz);
            curb.receiveShadow = true;
            const sill = new THREE.Mesh(sharedGeo('win5_sill', () => new THREE.BoxGeometry(1.0, 0.048, 0.42)), frameIron);
            sill.position.set(cx, 0.584, cz);
            const pane = new THREE.Mesh(sharedGeo('win5_pane', () => new THREE.BoxGeometry(1.0, 2.28, 0.04)), glassMat);
            pane.position.set(cx, 1.74, cz);
            const transBar = new THREE.Mesh(sharedGeo('win5_tbar', () => new THREE.BoxGeometry(1.0, 0.045, 0.12)), frameIron);
            transBar.position.set(cx, 2.22, cz);
            const header = new THREE.Mesh(sharedGeo('win5_head', () => new THREE.BoxGeometry(1.0, 0.47, 0.40)), wallCapMat);
            header.position.set(cx, 3.115, cz);
            floorGroup.add(curb, sill, pane, transBar, header);
            if (at(x - 1, y) === 'W') {
              const mul = new THREE.Mesh(sharedGeo('win5_mul', () => new THREE.BoxGeometry(0.06, 2.28, 0.13)), frameIron);
              mul.position.set(cx - 0.5, 1.74, cz);
              floorGroup.add(mul);
            } else {
              const jambL = new THREE.Mesh(sharedGeo('win5_jamb', () => new THREE.BoxGeometry(0.07, 2.28, 0.38)), frameIron);
              jambL.position.set(cx - 0.465, 1.74, cz);
              floorGroup.add(jambL);
            }
            if (at(x + 1, y) !== 'W') {
              const jambR = new THREE.Mesh(sharedGeo('win5_jamb', () => new THREE.BoxGeometry(0.07, 2.28, 0.38)), frameIron);
              jambR.position.set(cx + 0.465, 1.74, cz);
              floorGroup.add(jambR);
            }
            if (x % 5 === 2 && y <= 2) {
              const ray = new THREE.Mesh(sharedGeo('win5_ray', () => new THREE.PlaneGeometry(2.2, 3.6)), godRayMat);
              ray.position.set(cx, 1.32, cz + 1.5);
              ray.rotation.x = -0.74;
              floorGroup.add(ray);
            }
          }
          continue;
        }
        if (ch === 'E') {
          // 実寸2.25m高の高級エレベーター扉＋上部階数インジケーター（y=2.44m）
          const frame = new THREE.Mesh(wallBoxGeo, wallMat);
          frame.scale.set(1, outerH, 0.96);
          frame.position.set(cx, outerH / 2, cz);
          const jamb = new THREE.Mesh(roundedSlabGeo(0.92, 2.28, 0.08, 0.02, 0.008), frameIron);
          jamb.position.set(cx, 1.14, cz + 0.46);
          const doorL = new THREE.Mesh(roundedSlabGeo(0.41, 2.18, 0.04, 0.01, 0.005), elevDoorMat);
          doorL.position.set(cx - 0.215, 1.09, cz + 0.485);
          const doorR = new THREE.Mesh(roundedSlabGeo(0.41, 2.18, 0.04, 0.01, 0.005), elevDoorMat);
          doorR.position.set(cx + 0.215, 1.09, cz + 0.485);
          const indBox = new THREE.Mesh(sharedGeo('el5_ind', () => new THREE.BoxGeometry(0.48, 0.12, 0.04)), obsidianMat);
          indBox.position.set(cx, 2.42, cz + 0.49);
          const indLed = new THREE.Mesh(sharedGeo('el5_led', () => new THREE.BoxGeometry(0.34, 0.04, 0.02)), ledAmberMat);
          indLed.position.set(cx, 2.42, cz + 0.51);
          floorGroup.add(frame, jamb, doorL, doorR, indBox, indLed);
          if (at(x - 1, y) !== 'E') {
            const callPlate = new THREE.Mesh(sharedGeo('el_call', () => new THREE.BoxGeometry(0.08, 0.22, 0.03)), chromeMat);
            callPlate.position.set(cx - 0.44, 1.08, cz + 0.50);
            const callDot = new THREE.Mesh(sharedGeo('el_dot', () => new THREE.CircleGeometry(0.018, 10)), ledCyanMat);
            callDot.position.set(cx - 0.44, 1.11, cz + 0.517);
            floorGroup.add(callPlate, callDot);
            addPoint(cx + 0.5, 2.4, cz + 1.2, 0xffcf7a, 2.6, 8);
          }
          continue;
        }
        if (ch === 'H' || ch === 'V' || ch === 'I' || ch === 'N' || ch === 'J' || ch === 'A') {
          const zOff = isPerimeter ? 0.52 : 0.14;
          const zDir = isFrontRim ? -1 : 1;
          if (isPerimeter) {
            const wall = new THREE.Mesh(wallBoxGeo, wallMat);
            wall.scale.set(1, outerH, 1);
            wall.position.set(cx, outerH / 2, cz);
            wall.castShadow = true; wall.receiveShadow = true;
            floorGroup.add(wall);
          } else {
            addGlassPartition(x, y, cx, cz);
          }
          const wg = makePropGroup(cx, cz, zDir < 0 ? Math.PI : 0);
          if (ch === 'H') {
            const frameB = new THREE.Mesh(roundedSlabGeo(0.96, 1.12, 0.038, 0.02, 0.006), brushedSteel);
            frameB.position.set(0, 1.48, zOff);
            const board = new THREE.Mesh(sharedGeo('wb_face_v6', () => new THREE.PlaneGeometry(0.90, 1.04)), wbMat);
            board.position.set(0, 1.48, zOff + 0.022);
            const tray = new THREE.Mesh(sharedGeo('wb_tray', () => new THREE.BoxGeometry(0.84, 0.025, 0.07)), brushedSteel);
            tray.position.set(0, 0.91, zOff + 0.038);
            const mk1 = new THREE.Mesh(sharedGeo('wb_mk', () => new THREE.CylinderGeometry(0.009, 0.009, 0.11, 8)), ledRedMat);
            mk1.rotation.z = Math.PI / 2; mk1.position.set(-0.18, 0.93, zOff + 0.048);
            const mk2 = new THREE.Mesh(sharedGeo('wb_mk', () => new THREE.CylinderGeometry(0.009, 0.009, 0.11, 8)), ledCyanMat);
            mk2.rotation.z = Math.PI / 2; mk2.position.set(-0.02, 0.93, zOff + 0.048);
            wg.add(frameB, board, tray, mk1, mk2);
          } else if (ch === 'V' || ch === 'I') {
            const bezel = new THREE.Mesh(roundedSlabGeo(0.96, 1.08, 0.055, 0.025, 0.008), obsidianMat);
            bezel.position.set(0, 1.68, zOff);
            const scr = new THREE.Mesh(sharedGeo('wmon_scr_v6', () => new THREE.PlaneGeometry(0.88, 0.98)), monMats[(x + y) % 4]);
            scr.position.set(0, 1.68, zOff + 0.032);
            const led = new THREE.Mesh(sharedGeo('wmon_led', () => new THREE.BoxGeometry(0.05, 0.012, 0.01)), ledCyanMat);
            led.position.set(0.38, 1.17, zOff + 0.032);
            wg.add(bezel, scr, led);
            if (at(x - 1, y) !== ch) addPoint(cx + 0.5, 1.8, cz + 1.4 * zDir, 0x4cc2ee, 2.0, 7.5);
          } else if (ch === 'N') {
            const frameN = new THREE.Mesh(roundedSlabGeo(0.76, 0.82, 0.04, 0.025, 0.007), brassMat);
            frameN.position.set(0, 1.56, zOff);
            const faceN = new THREE.Mesh(sharedGeo('emb_face_v6', () => new THREE.PlaneGeometry(0.68, 0.74)), embMat);
            faceN.position.set(0, 1.56, zOff + 0.023);
            wg.add(frameN, faceN);
          } else if (ch === 'J') {
            // 錆びた銅レバー遮断ボックス（コールドオープン映像と一致する象徴的ディテール！）
            const box = new THREE.Mesh(roundedSlabGeo(0.52, 0.74, 0.18, 0.03, 0.01), new THREE.MeshStandardMaterial({ color: 0x4a3228, roughness: 0.72, metalness: 0.52 }));
            box.position.set(0, 1.38, zOff + 0.05);
            const stripe = new THREE.Mesh(sharedGeo('j_str', () => new THREE.BoxGeometry(0.44, 0.05, 0.015)), ledAmberMat);
            stripe.position.set(0, 1.66, zOff + 0.145);
            const gauge = new THREE.Mesh(sharedGeo('j_g', () => new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14)), whiteTopMat);
            gauge.rotation.x = Math.PI / 2; gauge.position.set(-0.09, 1.44, zOff + 0.145);
            const lever = new THREE.Mesh(sharedGeo('j_lev', () => new THREE.CapsuleGeometry(0.036, 0.26, 6, 10)), new THREE.MeshStandardMaterial({ color: 0xd97736, emissive: 0x6b280e, roughness: 0.28, metalness: 0.75 }));
            lever.position.set(0.14, 1.34, zOff + 0.17);
            lever.rotation.x = 0.42;
            wg.add(box, stripe, gauge, lever);
          } else if (ch === 'A') {
            const pod = new THREE.Mesh(sharedGeo('a_pod', () => new THREE.CylinderGeometry(0.14, 0.16, 0.48, 18)), darkMetal);
            pod.position.set(0, 1.32, zOff + 0.05);
            const lens = new THREE.Mesh(sharedGeo('a_lens', () => new THREE.SphereGeometry(0.11, 14, 10)), glassMat);
            lens.position.set(0, 1.56, zOff + 0.05);
            const ring = new THREE.Mesh(sharedGeo('a_ring', () => new THREE.TorusGeometry(0.145, 0.018, 10, 24)), ledCyanMat);
            ring.rotation.x = Math.PI / 2;
            ring.position.set(0, 1.56, zOff + 0.05);
            wg.add(pod, lens, ring);
          }
          continue;
        }

        if (ch === 'r') {
          const rug = new THREE.Mesh(sharedGeo('rug_tile', () => new THREE.BoxGeometry(1.0, 0.016, 1.0)), rugMat);
          rug.position.set(cx, 0.008, cz);
          rug.receiveShadow = true;
          floorGroup.add(rug);
          continue;
        }
        if (ch === 'k') {
          const cab = new THREE.Mesh(sharedGeo('cab_cyl', () => new THREE.CylinderGeometry(0.032, 0.032, 1.0, 8)), cableMat);
          cab.rotation.x = Math.PI / 2;
          cab.position.set(cx, 0.018, cz);
          floorGroup.add(cab);
          continue;
        }
        if (ch === 'p') {
          const sheetG = sharedGeo('fl_sheet', () => new THREE.PlaneGeometry(0.24, 0.31));
          for (let k = 0; k < 2; k++) {
            const sheet = new THREE.Mesh(sheetG, paperMat);
            sheet.rotation.x = -Math.PI / 2;
            sheet.rotation.z = k * 1.1 + x;
            sheet.position.set(cx + (k ? 0.14 : -0.14), 0.014, cz + (k ? -0.1 : 0.12));
            floorGroup.add(sheet);
          }
          continue;
        }
        if (ch === 'w') {
          const pud = new THREE.Mesh(sharedGeo('puddle', () => new THREE.CircleGeometry(0.42, 20)), new THREE.MeshStandardMaterial({ color: 0x1e3854, roughness: 0.03, metalness: 0.88, transparent: true, opacity: 0.65 }));
          pud.rotation.x = -Math.PI / 2;
          pud.position.set(cx, 0.012, cz);
          floorGroup.add(pud);
          continue;
        }
        if (ch === '~') {
          hasWater = true;
          waterMinZ = Math.min(waterMinZ, y);
          waterMaxZ = Math.max(waterMaxZ, y + 1);
          continue;
        }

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
            const pl = addPoint(cx + span, 1.65, cz, 0x4cc2ee, 3.2, 9.0);
            animatedProps.push({ kind: 'holo', holo, r1, r2, core, pl });
          }
        } else if (ch === 'S') {
          if (isBasement2012) {
            build2012AlexNetRig(cx, cz, propYaw(x, y, 'S'), x + y, rigMats);
          } else {
            const g = makePropGroup(cx, cz, propYaw(x, y, 'S'));
            const rack = new THREE.Mesh(srvRackGeo, obsidianMat);
            rack.position.set(0, 1.02, 0); rack.castShadow = true; rack.receiveShadow = true;
            const face = new THREE.Mesh(srvFaceGeo, srvMat);
            face.position.set(0, 1.03, 0.422);
            const railL = new THREE.Mesh(sharedGeo('srv_rail5', () => new THREE.BoxGeometry(0.032, 1.90, 0.04)), brushedSteel);
            railL.position.set(-0.39, 1.03, 0.425);
            const railR = new THREE.Mesh(sharedGeo('srv_rail5', () => new THREE.BoxGeometry(0.032, 1.90, 0.04)), brushedSteel);
            railR.position.set(0.39, 1.03, 0.425);
            g.add(rack, face, railL, railR);
            for (let b = 0; b < 6; b++) {
              const by = 0.28 + b * 0.30;
              const blade = new THREE.Mesh(srvBladeGeo, darkMetal); blade.position.set(0, by, 0.43);
              const hL = new THREE.Mesh(srvHandleGeo, brushedSteel); hL.position.set(-0.34, by, 0.455);
              const hR = new THREE.Mesh(srvHandleGeo, brushedSteel); hR.position.set(0.34, by, 0.455);
              const led = new THREE.Mesh(sharedGeo('srv_led', () => new THREE.BoxGeometry(0.07, 0.016, 0.01)), (b + vHash) % 4 === 0 ? ledAmberMat : ledCyanMat);
              led.position.set(0.24, by + 0.03, 0.456);
              g.add(blade, hL, hR, led);
            }
          }
        } else if (ch === 'D') {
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
          const cup1 = new THREE.Mesh(mugGeo, mugMat); cup1.position.set(0.22, 0.825, 0.08);
          const cup2 = new THREE.Mesh(mugGeo, mugMat); cup2.position.set(0.31, 0.825, 0.02);
          const cup3 = new THREE.Mesh(mugGeo, mugMat); cup3.position.set(0.25, 0.825, -0.08);
          const grnd = new THREE.Mesh(sharedGeo('k_gr', () => new THREE.CylinderGeometry(0.065, 0.08, 0.24, 12)), obsidianMat); grnd.position.set(0.26, 0.90, -0.22);
          g.add(cab, cTop, h1, h2, espBody, espTray, espHead, espLed, cup1, cup2, cup3, grnd);
        } else if (ch === 'F') {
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
          const g = makePropGroup(cx, cz, propYaw(x, y, 'L'));
          const back = new THREE.Mesh(sharedGeo('l5_bk', () => new THREE.BoxGeometry(0.88, 2.02, 0.045)), woodMat); back.position.set(0, 1.01, -0.24);
          const sideL = new THREE.Mesh(sharedGeo('l5_sd', () => new THREE.BoxGeometry(0.045, 2.02, 0.52)), woodMat); sideL.position.set(-0.42, 1.01, 0); sideL.castShadow = true;
          const sideR = new THREE.Mesh(sharedGeo('l5_sd', () => new THREE.BoxGeometry(0.045, 2.02, 0.52)), woodMat); sideR.position.set(0.42, 1.01, 0); sideR.castShadow = true;
          const kick = new THREE.Mesh(sharedGeo('l_kk', () => new THREE.BoxGeometry(0.86, 0.10, 0.46)), obsidianMat); kick.position.set(0, 0.05, -0.01);
          const topP = new THREE.Mesh(roundedSlabGeo(0.94, 0.055, 0.56, 0.02, 0.008), woodMat); topP.position.set(0, 2.03, 0); topP.castShadow = true;
          g.add(back, sideL, sideR, kick, topP);
          const shelfG = sharedGeo('l_sh', () => new THREE.BoxGeometry(0.82, 0.036, 0.48));
          const bookUnitG = sharedGeo('l_bk1', () => new THREE.BoxGeometry(1, 1, 1));
          for (let s = 0; s < 4; s++) {
            const sy = 0.22 + s * 0.44;
            const sh = new THREE.Mesh(shelfG, woodMat); sh.position.set(0, sy, 0);
            g.add(sh);
            let bx = -0.34;
            for (let b = 0; b < 6; b++) {
              const bw = 0.046 + ((vHash + b + s) % 3) * 0.013;
              const bh = 0.22 + ((vHash + b * 3 + s) % 4) * 0.028;
              const bk = new THREE.Mesh(bookUnitG, bookMats[(vHash + b + s * 2) % bookMats.length]);
              bk.scale.set(bw, bh, 0.25);
              bk.position.set(bx + bw / 2, sy + 0.018 + bh / 2, -0.04);
              g.add(bk);
              bx += bw + 0.009;
            }
          }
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
          const plate = new THREE.Mesh(roundedSlabGeo(0.94, 0.03, 0.86, 0.04, 0.006), frameIron);
          plate.position.set(cx, 0.015, cz);
          const glow = new THREE.Mesh(sharedGeo('x_glow', () => new THREE.BoxGeometry(0.84, 0.012, 0.14)), new THREE.MeshBasicMaterial({ color: th.accent, transparent: true, opacity: 0.72 }));
          glow.position.set(cx, 0.032, cz);
          floorGroup.add(plate, glow);
          if (isPerimeter) {
            const doorH = th.outdoor ? outerH : 2.28;
            if (!th.outdoor) {
              const overWall = new THREE.Mesh(sharedGeo('x5_over', () => new THREE.BoxGeometry(1.0, ROOM_H - 2.28, 0.96)), wallMat);
              overWall.position.set(cx, 2.28 + (ROOM_H - 2.28) / 2, cz);
              const glassDoor = new THREE.Mesh(sharedGeo('x5_gdoor', () => new THREE.BoxGeometry(0.88, 2.18, 0.06)), glassMat);
              glassDoor.position.set(cx, 1.10, cz);
              floorGroup.add(overWall, glassDoor);
            }
            const lintel = new THREE.Mesh(sharedGeo('x_lin', () => new THREE.BoxGeometry(1.0, 0.14, 0.56)), frameIron);
            lintel.position.set(cx, doorH - 0.07, cz); lintel.castShadow = true;
            const signIn = new THREE.Mesh(sharedGeo('x_sgn', () => new THREE.BoxGeometry(0.46, 0.055, 0.03)), ledGreenMat);
            signIn.position.set(cx, doorH + (th.outdoor ? -0.07 : 0.12), cz + (isFrontRim ? -0.29 : 0.29));
            floorGroup.add(lintel, signIn);
            if (at(x - 1, y) !== 'X') {
              const jL = new THREE.Mesh(new THREE.BoxGeometry(0.11, doorH, 0.56), frameIron);
              jL.position.set(cx - 0.445, doorH / 2, cz); jL.castShadow = true;
              floorGroup.add(jL);
            }
            if (at(x + 1, y) !== 'X') {
              const jR = new THREE.Mesh(new THREE.BoxGeometry(0.11, doorH, 0.56), frameIron);
              jR.position.set(cx + 0.445, doorH / 2, cz); jR.castShadow = true;
              floorGroup.add(jR);
            }
          }
        } else if (ch === 'Y') {
          if (at(x, y - 1) === 'Y') continue;
          const isDouble = at(x, y + 1) === 'Y';
          const treadG = sharedGeo('y_tr_v5', () => new THREE.BoxGeometry(0.86, 0.055, 0.24));
          const nosG = sharedGeo('y_nos_v5', () => new THREE.BoxGeometry(0.86, 0.014, 0.024));
          const riserG = sharedGeo('y_ris_v5', () => new THREE.BoxGeometry(0.84, 0.14, 0.03));
          if (isDouble) {
            const steps = 7;
            for (let s = 0; s < steps; s++) {
              const sy = 0.14 + s * 0.16;
              const sz = (y + 1.84) - s * 0.23;
              const tr = new THREE.Mesh(treadG, darkMetal); tr.position.set(cx, sy, sz); tr.castShadow = true; tr.receiveShadow = true;
              const nos = new THREE.Mesh(nosG, brassMat); nos.position.set(cx, sy + 0.032, sz + 0.11);
              const ris = new THREE.Mesh(riserG, obsidianMat); ris.position.set(cx, sy - 0.07, sz + 0.105);
              floorGroup.add(tr, nos, ris);
            }
            const land = new THREE.Mesh(sharedGeo('y_land', () => new THREE.BoxGeometry(0.88, 0.07, 0.42)), darkMetal);
            land.position.set(cx, 1.24, y + 0.21); land.castShadow = true;
            const lp1 = new THREE.Mesh(sharedGeo('y_lp', () => new THREE.BoxGeometry(0.06, 1.22, 0.06)), frameIron); lp1.position.set(cx - 0.39, 0.61, y + 0.06);
            const lp2 = new THREE.Mesh(sharedGeo('y_lp', () => new THREE.BoxGeometry(0.06, 1.22, 0.06)), frameIron); lp2.position.set(cx + 0.39, 0.61, y + 0.06);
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
      const wMat = new THREE.MeshStandardMaterial({ color: 0x16446b, roughness: 0.06, metalness: 0.88, emissive: 0x0a223a, emissiveIntensity: 0.45 });
      waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(COLS, wDepth, 24, 6), wMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(COLS / 2, 0.04, waterMinZ + wDepth / 2);
      floorGroup.add(waterMesh);
    }

    const midY = 2.75;
    addPoint(COLS * 0.26, midY, ROWS * 0.42, isBasement2012 ? 0xffd29a : th.accent, th.flicker ? 2.5 : 1.7, 15, !!th.flicker);
    addPoint(COLS * 0.74, midY, ROWS * 0.42, isBasement2012 ? 0x6ec8ff : th.accent, th.flicker ? 2.3 : 1.6, 15, !!th.flicker);
    if (f.style === 'hall') addPoint(COLS * 0.5, 3.1, 3.2, 0x7ef5b5, 3.6, 16);

    const S = controller.state();
    for (const c of (S && S.f && S.f.noCams ? [] : (f.cams || []))) {
      const cx = c.x + 0.5;
      const cz = c.y + 0.22;
      const mount = new THREE.Group();
      mount.position.set(cx, 2.55, cz);
      const body = new THREE.Mesh(roundedSlabGeo(0.28, 0.16, 0.18, 0.03, 0.01), darkMetal);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x080c14, metalness: 0.9, roughness: 0.1 }));
      lens.rotation.z = Math.PI / 2;
      lens.position.x = 0.16;
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff5a4f }));
      led.position.set(0.08, 0.08, 0);
      mount.add(body, lens, led);
      floorGroup.add(mount);

      const cone = buildVisionCone(CONE_LEN_TILES, CONE_HALF, 0xf06256);
      cone.position.set(cx, 0.04, cz);
      fxGroup.add(cone);
      cams.push({ x: cx, z: cz, rot: Math.PI / 2, mount, led, cone, seeing: false });
    }

    if (player) {
      scene.remove(player);
      disposeAvatar3D(player);
    }
    player = createAvatar3D(look, true, { chId: curChId });
    scene.add(player);

    const a = f.arrive[arriveKey] || f.arrive.elevator || Object.values(f.arrive)[0];
    playerPos.set(a.x + 0.5, 0, a.y + 0.5);
    playerYaw = DIR_YAW[a.dir || 'down'] ?? 0;

    // 到着直後に目の前1.8m以内がすぐ壁になっている場合は、自然に部屋の広い中央方向へ向きと背後カメラを整える
    if (hasWallBetween(playerPos.x, playerPos.z, playerPos.x + Math.sin(playerYaw) * 1.9, playerPos.z + Math.cos(playerYaw) * 1.9)) {
      playerYaw = Math.atan2(COLS * 0.5 - playerPos.x, floorMidZ - playerPos.z);
    }
    camYawGoal = behindYawOf(playerYaw);
    camYawCur = camYawGoal;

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
    if (day) { renderer.toneMappingExposure = 1.28; return; }
    const t = THREE.MathUtils.clamp((S.clock - 21 * 60) / (5 * 60), 0, 1);
    renderer.toneMappingExposure = 1.25 - 0.10 * t;
    hemiLight.intensity = th.ambI * (1 - 0.14 * t);
  }

  function refreshNpcs() {
    clearNpcs();
    if (!floor) return;
    const S = controller.state();
    for (const n of (floor.npcs || [])) {
      if (n.when && !n.when(S)) continue;
      const mesh = createAvatar3D(n.look, false, { chId: curChId });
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
        npc.cone.position.set(n.x + 0.5, 0.04, n.y + 0.5);
        fxGroup.add(npc.cone);
      }
      npcs.push(npc);
    }
    rebuildArTags();
  }

  /* ---------- デトロイト（マインドパレス）式・ダイジェティック3D空間レティクル＆ARタグ ---------- */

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

  function makeArEl(html, cls, onTap) {
    const d = document.createElement('div');
    d.className = 'w3d-tag ' + cls;
    d.innerHTML = html;
    if (onTap) {
      d.addEventListener('click', e => {
        e.stopPropagation();
        if (!paused && !controller.uiBlocked() && !controller.talking()) onTap();
      });
    }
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
      const sub = cost ? `<small>${cost}m</small>` : '';
      const cand = { kind: 'npc', id: n.id, npc: n };
      const elTag = makeArEl(
        `<i class="w3d-reticle" aria-hidden="true"></i><span class="w3d-line" aria-hidden="true"></span><span class="w3d-tag-txt"><b>${esc(nm)}</b>${sub}</span>`,
        'is-npc' + (tr ? ` is-${tr}` : ''),
        () => {
          if (inInteractRange(cand)) finishGoalArrival(cand);
          else {
            const pts = buildRouteToGoal(cand);
            if (pts) { route = { points: pts, goal: cand, tries: 0 }; showMarker(cand, null); updateRouteVisuals(); }
          }
        },
      );
      arTags.push({ key: `npc:${n.id}`, kind: 'npc', ref: n, el: elTag, tr, cost, offsetY: 1.42 });
    }

    const objGroups = new Map();
    for (const o of (floor.objects || [])) {
      if (o.when && !o.when(S)) continue;
      if (!controller.interactive({ kind: 'object', id: o.id, obj: o })) continue;
      const cx = o.x + (o.w || 1) / 2;
      const cz = o.y + (o.h || 1) / 2;
      const g = objGroups.get(o.id);
      if (g) { g.sumX += cx; g.sumZ += cz; g.count++; }
      else objGroups.set(o.id, { o, sumX: cx, sumZ: cz, count: 1 });
    }
    for (const { o, sumX, sumZ, count } of objGroups.values()) {
      const tr = controller.traceTag ? controller.traceTag(o.id) : null;
      const cost = controller.cost({ kind: 'object', id: o.id, obj: o });
      const nm = (controller.labelOf && controller.labelOf(o.id)) || '';
      if (!nm && !tr && !cost) continue;
      const cx = sumX / count;
      const cz = sumZ / count;
      const sub = cost ? `<small>${cost}m</small>` : '';
      const cand = { kind: 'object', id: o.id, obj: o };
      const elTag = makeArEl(
        `<i class="w3d-reticle" aria-hidden="true"></i><span class="w3d-line" aria-hidden="true"></span><span class="w3d-tag-txt"><b>${esc(nm)}</b>${sub}</span>`,
        'is-obj' + (tr ? ` is-${tr}` : ''),
        () => {
          if (inInteractRange(cand)) finishGoalArrival(cand);
          else {
            const pts = buildRouteToGoal(cand);
            if (pts) { route = { points: pts, goal: cand, tries: 0 }; showMarker(cand, null); updateRouteVisuals(); }
          }
        },
      );
      arTags.push({ key: `object:${o.id}`, kind: 'obj', x: cx, z: cz, el: elTag, offsetY: 1.08 });
    }

    clearScanVisuals();
    if (!scanOn) return;
    scanGroup.visible = true;
    scanPulseT = 0;

    const addBeacon = (cx, cz, bw, bd, colHex) => {
      const grp = new THREE.Group();
      grp.position.set(cx, 0, cz);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(bw, bd) * 0.38, Math.max(bw, bd) * 0.44, 28),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.035;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.22, 2.35, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }),
      );
      pillar.position.y = 1.18;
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
      const colHex = tr === 'ready' ? 0xffd37a : tr === 'trace' ? 0x5ce1ff : cost ? 0xf3ae4e : 0x7bc2dd;
      addBeacon(cx, cz, o.w || 1, o.h || 1, colHex);
    }
    for (const n of npcs) {
      if (!controller.interactive({ kind: 'npc', id: n.id, npc: n })) continue;
      const tr = controller.traceTag ? controller.traceTag(n.id) : null;
      const cost = controller.cost({ kind: 'npc', id: n.id, npc: n });
      const colHex = tr === 'ready' ? 0xffd37a : tr === 'trace' ? 0x5ce1ff : cost ? 0xf3ae4e : 0x7bc2dd;
      addBeacon(n.pos.x, n.pos.z, 1, 1, colHex);
    }
  }

  function setScan(on, silent = false) {
    const next = !!on && !paused && !!floor;
    if (scanOn === next && !next) return false;
    scanOn = next;
    document.body.classList.toggle('is-scanning', next);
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
      if (d > 1.65) continue;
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
      if (dist > 1.02) continue;
      const cand = { kind: 'object', id: o.id, obj: o };
      const inter = controller.interactive(cand);
      if (!inter) continue;
      const ang = Math.abs(wrapAngle(Math.atan2(cx - playerPos.x, cz - playerPos.z) - playerYaw));
      const score = dist - Math.cos(ang) * 0.45;
      if (score < bestScore) { bestScore = score; best = cand; }
    }

    return best;
  }

  // 主人公の頭部視線追従IK用：一番近く（4.4m以内）の調査オブジェクト・NPC座標を返す
  function findNearestLookInterest() {
    if (!floor) return null;
    const S = controller.state();
    let bestD = 4.4;
    let bestPt = null;
    for (const n of npcs) {
      const d = Math.hypot(n.pos.x - playerPos.x, n.pos.z - playerPos.z);
      if (d < bestD && !hasWallBetween(playerPos.x, playerPos.z, n.pos.x, n.pos.z)) {
        bestD = d;
        bestPt = playerLookPt.set(n.pos.x, 1.56, n.pos.z);
      }
    }
    for (const o of (floor.objects || [])) {
      if (o.when && !o.when(S)) continue;
      if (!controller.interactive({ kind: 'object', id: o.id, obj: o })) continue;
      const cx = o.x + (o.w || 1) * 0.5;
      const cz = o.y + (o.h || 1) * 0.5;
      const d = Math.hypot(cx - playerPos.x, cz - playerPos.z);
      if (d < bestD && !hasWallBetween(playerPos.x, playerPos.z, cx, cz)) {
        bestD = d;
        bestPt = playerLookPt.set(cx, 1.05, cz);
      }
    }
    return bestPt;
  }

  function refreshPrompt(force = false) {
    if (paused) return;
    const t = target();
    const key = t ? `${t.kind}:${t.id}` : '';
    curTargetKey = key;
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
      return Math.hypot(t.npc.pos.x - playerPos.x, t.npc.pos.z - playerPos.z) <= 1.52;
    }
    return objEdgeDist(t.obj, playerPos.x, playerPos.z).dist <= 0.92;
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
    const stopDist = goal.npc ? 1.05 : 0.74;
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
      markerGroup.scale.setScalar(goal.npc ? 1.18 : Math.max(goal.obj.w || 1, goal.obj.h || 1) * 0.8);
    } else if (pt) {
      markerGroup.position.set(pt.x, 0, pt.z);
      markerRing.material.color.setHex(0x5ce1ff);
      markerGroup.scale.setScalar(0.88);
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
    routePositions[1] = 0.032;
    routePositions[2] = playerPos.z;
    for (let i = 1; i < count; i++) {
      const p = route.points[i - 1];
      routePositions[i * 3] = p.x;
      routePositions[i * 3 + 1] = 0.032;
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
      sharedGeo('foot_ring', () => { const g = new THREE.RingGeometry(0.06, 0.10, 18); g.rotateX(-Math.PI / 2); return g; }),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }),
    );
    const off = side * 0.13;
    ring.position.set(x + Math.cos(playerYaw) * off, 0.016, z - Math.sin(playerYaw) * off);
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
        manualLookUntil = 0;
        showMarker(t, null);
        updateRouteVisuals();
        return;
      }
    }
    armed = null;
    const pts = buildRouteToWorld(wx, wz);
    if (pts && pts.length) {
      route = { points: pts, goal: null, tries: 0 };
      manualLookUntil = 0;
      showMarker(null, pts[pts.length - 1]);
      updateRouteVisuals();
    }
  }

  function releasePress() {
    press = null;
    stick = null;
    if (heldKeys.size === 0) moveRefYaw = null;
    if (controller.stick) controller.stick.hide();
  }

  function releaseAllPointers() {
    releasePress();
    lookDrag = null;
    barDrag = null;
    activePointers.clear();
    camCtl.classList.remove('is-dragging');
  }

  const dom = renderer.domElement;
  dom.addEventListener('contextmenu', e => e.preventDefault());

  // 1本指ドラッグ＝移動スティック＆タップ移動／右クリックドラッグ＆2本目タッチ＝360°カメラ回転！
  dom.addEventListener('pointerdown', e => {
    if (controller.uiBlocked()) return;
    if (controller.talking()) {
      if (e.button === 0) controller.tapDialogue();
      return;
    }
    if (paused || performance.now() - resumeAt < 150) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { dom.setPointerCapture(e.pointerId); } catch (_) {}

    // PCの右クリック／ホイールクリック、またはスマホでの2本目タッチはフリー視点回転に割り当て
    if (e.button === 2 || e.button === 1 || (press && !lookDrag)) {
      lookDrag = { id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
      return;
    }
    if (!press) {
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, drag: false };
    }
  });

  dom.addEventListener('pointermove', e => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (lookDrag && e.pointerId === lookDrag.id) {
      const dx = e.clientX - lookDrag.lastX;
      const dy = e.clientY - lookDrag.lastY;
      lookDrag.lastX = e.clientX;
      lookDrag.lastY = e.clientY;
      camYawGoal = wrapAngle(camYawGoal - dx * 0.0085);
      camPitchGoal = THREE.MathUtils.clamp(camPitchGoal + dy * 0.0045, -0.10, 0.34);
      manualLookUntil = performance.now() + 2500;
      return;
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
        hoverRing.position.set(c.x, 0.03, c.z);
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
      moveRefYaw = camYawCur;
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
    activePointers.delete(e.pointerId);
    if (lookDrag && e.pointerId === lookDrag.id) {
      lookDrag = null;
      return;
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

  function screenDirToWorld(sx, sy, speed, refYaw = camYawCur) {
    const c = Math.cos(refYaw);
    const s = Math.sin(refYaw);
    return {
      vx: (sx * c + sy * s) * speed,
      vz: (-sx * s + sy * c) * speed,
    };
  }

  function computeManualInput() {
    if (stick) {
      const m = Math.hypot(stick.x, stick.y);
      if (m < STICK_DEAD) return null;
      if (route) cancelRoute();
      armed = null;
      const throttle = THREE.MathUtils.clamp((m - STICK_DEAD) / (STICK_R - STICK_DEAD), 0.24, 1.0);
      const speed = throttle > 0.9 ? THREE.MathUtils.lerp(WALK_SPEED, SPRINT_SPEED, (throttle - 0.9) / 0.1) : WALK_SPEED * throttle;
      const sx = stick.x / m, sy = stick.y / m;
      const useYaw = moveRefYaw != null ? moveRefYaw : camYawCur;
      return { ...screenDirToWorld(sx, sy, speed, useYaw), sx, sy };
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
      const sx = ix / m, sy = iz / m;
      if (moveRefYaw == null) moveRefYaw = camYawCur;
      return { ...screenDirToWorld(sx, sy, WALK_SPEED, moveRefYaw), sx, sy };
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
      const wp0 = n.patrol[n.pi];
      const tx = Array.isArray(wp0) ? wp0[0] : wp0.x;
      const ty = Array.isArray(wp0) ? wp0[1] : wp0.y;
      const gx = tx + 0.5, gz = ty + 0.5;
      const dx = gx - n.pos.x, dz = gz - n.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.08) {
        n.pos.set(gx, 0, gz);
        n.x = tx; n.y = ty;
        n.pi = (n.pi + 1) % n.patrol.length;
        n.wait = now + 1350;
        n.speed = 0;
        const wp1 = n.patrol[n.pi];
        const nx = Array.isArray(wp1) ? wp1[0] : wp1.x;
        const ny = Array.isArray(wp1) ? wp1[1] : wp1.y;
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
      n.cone.position.set(n.pos.x, 0.04, n.pos.z);
      n.cone.rotation.y = -n.coneRot;
      n.seeing = live && inSight(n.pos.x, n.pos.z, n.coneRot, playerPos.x, playerPos.z, (n.eyes.len || 128) / 32, n.eyes.half || 0.32);
      if (n.seeing) seen = true;
      const want = watch ? (n.seeing ? 0.34 : 0.13) : 0.06;
      n.cone.material.opacity += (want - n.cone.material.opacity) * (n.seeing ? 0.25 : 0.06);
    }

    if (watch && live) controller.seen(Math.min(dt, 0.1), seen);
  }

  /* ---------- 毎フレーム60fpsアニメーション・3人称カメラ補間・高精細追従シャドウ・ARクランプ ---------- */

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

      // キーボード視点回転（[ / ] または , / .）＆フリック慣性減衰
      if (!paused && !focused && lookKeys.size) {
        const dir = (lookKeys.has('right') ? 1 : 0) - (lookKeys.has('left') ? 1 : 0);
        if (dir !== 0) {
          camYawGoal = wrapAngle(camYawGoal - dir * 1.85 * dt);
          manualLookUntil = now + 1800;
        }
      }
      if (!barDrag && Math.abs(camYawVel) > 0.01) {
        camYawGoal = wrapAngle(camYawGoal + camYawVel * dt);
        camYawVel *= Math.exp(-dt * 5.8);
      } else if (!barDrag) {
        camYawVel = 0;
      }

      let actualSpeed = 0;
      let manualInput = null;
      if (!paused && !controller.uiBlocked()) {
        const touchAct = controller.touch.action;
        controller.touch.action = false;
        const doAct = actionQueued || touchAct;
        actionQueued = false;

        if (doAct && tryInteract()) {
          // handled
        } else {
          let wantVx = 0, wantVz = 0;
          manualInput = computeManualInput();
          if (manualInput) {
            wantVx = manualInput.vx;
            wantVz = manualInput.vz;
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
            playerYaw = lerpAngle(playerYaw, targetYaw, 1 - Math.exp(-dt * 15));
          } else if (hasInput) {
            const targetYaw = Math.atan2(wantVx, wantVz);
            playerYaw = lerpAngle(playerYaw, targetYaw, 1 - Math.exp(-dt * 13));
          }

          // デトロイト式・スムーズ背後オート追従カメラ：
          // ・タップ自動歩行中は目的地方向の背中側へ映画的に回り込む
          // ・手動スティックで斜め前へ進むときも緩やかにカーブ追従し、真横移動時はmoveRefYawを維持してスパイラルを防ぐ
          if (!focused && !lookDrag && !barDrag && now > manualLookUntil && actualSpeed > 0.35) {
            const idealBehind = behindYawOf(playerYaw);
            if (route) {
              camYawGoal = lerpAngle(camYawGoal, idealBehind, 1 - Math.exp(-dt * 2.1));
            } else if (manualInput && manualInput.sy < -0.22) {
              const turnAmt = (-manualInput.sy) * Math.abs(manualInput.sx) * 1.45;
              if (turnAmt > 0.05) {
                camYawGoal = lerpAngle(camYawGoal, idealBehind, 1 - Math.exp(-dt * turnAmt));
                moveRefYaw = lerpAngle(moveRefYaw ?? camYawCur, camYawGoal, 1 - Math.exp(-dt * (turnAmt * 0.85)));
              }
            }
          }

          if (moved > 0.001) {
            footstepDist += moved;
            if (footstepDist >= 0.92) {
              footstepDist -= 0.92;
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

      camYawCur = REDUCE ? camYawGoal : lerpAngle(camYawCur, camYawGoal, 1 - Math.exp(-dt * (focused ? 5.5 : 8.5)));
      camPitchCur = REDUCE ? camPitchGoal : THREE.MathUtils.lerp(camPitchCur, camPitchGoal, 1 - Math.exp(-dt * 8.5));

      if (player) {
        player.position.copy(playerPos);
        playerLight.position.set(
          playerPos.x + Math.sin(camYawCur) * 0.85 + Math.cos(camYawCur) * 0.55,
          2.25,
          playerPos.z + Math.cos(camYawCur) * 0.85 - Math.sin(camYawCur) * 0.55,
        );
        player.rotation.y = lerpAngle(player.rotation.y, playerYaw, 1 - Math.exp(-dt * 16));
        const lookInterest = focused && focusTarget
          ? playerLookPt.set(focusTarget.x, 1.52, focusTarget.z)
          : findNearestLookInterest();
        updateAvatar3D(player, actualSpeed, dt, tSec, lookInterest);
      }

      // 高精細シャドウカメラを主人公中心にテクセルスナップ追従させる（シャドウ揺れゼロ＆超高解像度コンタクト影！）
      const snapStep = 17.0 / (isCoarse ? 1536 : 2048);
      const sx = Math.round(playerPos.x / snapStep) * snapStep;
      const sz = Math.round(playerPos.z / snapStep) * snapStep;
      dirLight.target.position.set(sx, 0, sz);
      dirLight.target.updateMatrixWorld();
      dirLight.position.set(sx + 7.5, 14.5, sz + 6.5);

      for (let i = activeFootsteps.length - 1; i >= 0; i--) {
        const fs = activeFootsteps[i];
        fs.age += dt;
        const p = fs.age / 0.42;
        if (p >= 1) {
          footstepGroup.remove(fs.mesh);
          fs.mesh.material.dispose();
          activeFootsteps.splice(i, 1);
        } else {
          const sc = 1 + p * 2.2;
          fs.mesh.scale.set(sc, 1, sc);
          fs.mesh.material.opacity = (1 - p) * 0.34;
        }
      }

      const pHeadWorld = npcLookPt.set(playerPos.x, 1.58, playerPos.z);
      for (const n of npcs) {
        n.mesh.rotation.y = lerpAngle(n.mesh.rotation.y, n.yaw, 1 - Math.exp(-dt * 12));
        const distP = Math.hypot(n.pos.x - playerPos.x, n.pos.z - playerPos.z);
        updateAvatar3D(n.mesh, n.speed || 0, dt, tSec, distP < 3.8 ? pHeadWorld : null);
      }

      for (const p of animatedProps) {
        if (p.kind === 'holo' && !REDUCE) {
          p.r1.rotation.y = tSec * 0.9;
          p.r1.rotation.x = Math.sin(tSec * 0.6) * 0.35;
          p.r2.rotation.y = -tSec * 1.4;
          p.r2.rotation.z = tSec * 0.7;
          p.core.rotation.y = tSec * 1.1;
          p.holo.position.y = 1.48 + Math.sin(tSec * 2.1) * 0.06;
          if (p.pl) p.pl.intensity = (day ? 1.6 : 3.2) + Math.sin(tSec * 2.8) * 0.5;
        } else if (p.kind === 'beacon') {
          p.mesh.visible = scanOn;
          if (scanOn && !REDUCE) {
            p.mesh.rotation.y = tSec * 2.0 + p.phase;
            p.mesh.position.y = p.baseY + Math.sin(tSec * 2.8 + p.phase) * 0.08;
          }
        } else if (p.kind === 'fan12' && !REDUCE) {
          p.fanHead.rotation.y = -Math.PI / 2 + Math.sin(tSec * 1.6 + p.phase) * 0.38;
          p.blades.rotation.z = tSec * 26.0;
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
          let x = attr.getX(i) + (mode === 'snow' ? Math.sin(tSec + i) * 0.35 * dt : mode === 'dust' ? Math.sin(tSec * 0.7 + i) * 0.06 * dt : -0.35 * dt);
          if (y < 0.08) { y = 3.1 + Math.random() * 0.4; x = Math.random() * (COLS + 2) - 1; }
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
        pulseRing.position.set(playerPos.x, 0.04, playerPos.z);
        const sc = 0.5 + scanPulseT * 14;
        pulseRing.scale.set(sc, sc, 1);
        pulseRing.material.opacity = (1 - scanPulseT) * 0.75;
        for (const b of scanBeacons) b.rotation.y = tSec * 1.2;
      }

      const safeD = desiredCamera(wantPos, wantLook, dt, false);
      const damp = REDUCE ? 1 : 1 - Math.exp(-dt * (focused ? 7.2 : 11.5));
      camPosCur.lerp(wantPos, damp);
      camLookCur.lerp(wantLook, damp);
      camera.position.copy(camPosCur);
      camera.lookAt(camLookCur);

      if (player) {
        const fade = focused ? 1.0 : THREE.MathUtils.clamp((safeD - 0.55) / 0.55, 0.18, 1.0);
        setAvatarCamFade(player, fade, scanOn);
      }

      // マインドパレス（視覚スキャン）シェーダブレンド更新
      scanBlend += ((scanOn ? 1.0 : 0.0) - scanBlend) * (1 - Math.exp(-dt * 8.0));
      if (gradePass) {
        gradePass.uniforms.uScan.value = scanBlend;
        gradePass.uniforms.uTime.value = tSec;
      }

      const vw = el.clientWidth || 1, vh = el.clientHeight || 1;
      const showMapUi = !paused && !controller.uiBlocked() && !controller.talking();
      arLayer.style.opacity = showMapUi ? '1' : '0';
      camCtl.hidden = !showMapUi;
      if (showMapUi) {
        const safeTop = 28;
        const safeBottom = vh - (portraitView ? 88 : 72);
        for (const tag of arTags) {
          const wx = tag.kind === 'npc' ? tag.ref.pos.x : tag.x;
          const wz = tag.kind === 'npc' ? tag.ref.pos.z : tag.z;
          const distToPlayer = Math.hypot(wx - playerPos.x, wz - playerPos.z);
          const isActiveTarget = tag.key === curTargetKey;
          // デトロイト本家同様：遠方の頭上ネームバーは一切出さず、対象から3.2m以内に歩み寄った時だけミニマルな白い円◯と細字が浮かぶ！
          const isNearApproach = distToPlayer <= (tag.kind === 'npc' ? 3.3 : 2.5) && !hasWallBetween(playerPos.x, playerPos.z, wx, wz);
          const vis = scanOn || isActiveTarget || isNearApproach;
          if (!vis) { tag.el.hidden = true; continue; }
          projVec.set(wx, tag.offsetY, wz).project(camera);
          if (projVec.z > 0.996 || projVec.z < -1) { tag.el.hidden = true; continue; }
          const rawX = (projVec.x * 0.5 + 0.5) * vw;
          const rawY = (-projVec.y * 0.5 + 0.5) * vh;
          if (rawX < -32 || rawX > vw + 32 || rawY < safeTop - 32 || rawY > safeBottom + 32) {
            tag.el.hidden = true;
            continue;
          }
          tag.el.hidden = false;
          tag.el.classList.toggle('is-active', isActiveTarget);
          const hw = Math.min((tag.el.offsetWidth || 84) * 0.5, vw * 0.44);
          const sxp = THREE.MathUtils.clamp(rawX, hw + 10, vw - hw - 10);
          const syp = THREE.MathUtils.clamp(rawY, safeTop, safeBottom);
          tag.el.style.transform = `translate3d(${sxp.toFixed(1)}px, ${syp.toFixed(1)}px, 0) translate(-12px, -50%)`;
        }
      }
    }

    if (composer) composer.render();
    else renderer.render(scene, camera);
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
    stageFocus,
    setScan,
    interactNow: () => (!paused && !controller.uiBlocked() && !controller.talking() ? tryInteract() : false),
    pause() {
      paused = true;
      playerVel.set(0, 0);
      camYawVel = 0;
      releaseAllPointers();
      hoverRing.visible = false;
      camCtl.hidden = true;
      lastPromptKey = '__paused__';
      controller.prompt(null);
      controller.mapActive(false);
      if (scanOn) setScan(false, true);
    },
    resume() {
      paused = false;
      resumeAt = performance.now();
      heldKeys.clear();
      lookKeys.clear();
      moveRefYaw = null;
      actionQueued = false;
      controller.touch.action = false;
      controller.mapActive(true);
      refreshPrompt(true);
    },
  };

  controller.attachMap(api);
  return api;
}
