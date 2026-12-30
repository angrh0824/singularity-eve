// リアル人体PBR＆モーションキャプチャ3D人物アバターシステム（v14.0 — 主要キャスト専用造形・MPFB2人体テクスチャ・Mixamo実測モーキャプ・頭部視線追従IK）。
// 従来の無テクスチャ低ポリ人形を全面廃止し、主要人物一人ひとりの年齢・骨格・人種・髪型・時代別衣装を作り込んだ計13体の専用PBRモデルを描画する。
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LOOKS } from './textures.js';
import { shadowDiscTex } from './materials3d.js';

const POV_COLORS = { voss: 0xf3ae4e, okafor: 0x56d0ff, kane: 0x9cb4ff, chen: 0xf06256 };

// キャラクターごとの専用3Dモデル＆身長・衣装ティント定義
const ARCHETYPES = {
  // 主要キャスト（一人ひとり専用に造形・テクスチャリングされた固有モデル）
  voss:       { model: 'leo-suit',   height: 1.78, bespoke: true },
  okafor:     { model: 'mara',       height: 1.69, bespoke: true },
  chen:       { model: 'chen',       height: 1.68, bespoke: true },
  gideon:     { model: 'gideon',     height: 1.84, bespoke: true },
  kane:       { model: 'kane',       height: 1.72, bespoke: true },
  liming:     { model: 'liming',     height: 1.76, bespoke: true },
  cndiplomat: { model: 'liming',     height: 1.75, bespoke: true },
  zhoulan:    { model: 'asian-lab',  height: 1.66, bespoke: true },
  mdsafety:   { model: 'asian-lab',  height: 1.67, bespoke: true },

  // 研究員・エンジニア・警備・市民（リアル人体肌・瞳・髪テクスチャは一切変えず、TintTop/TintPantsの衣服のみ自然な色調を与える）
  noah:       { model: 'casual-m',   height: 1.76 },
  wanghao:    { model: 'casual-m',   height: 1.75 },
  res2:       { model: 'casual-m',   height: 1.77 },
  cnres2:     { model: 'casual-m',   height: 1.75 },
  ramirez:    { model: 'casual-m',   height: 1.80, top: '#1e2736', pants: '#151a24' },
  guard:      { model: 'casual-m',   height: 1.81, top: '#1b2230', pants: '#131720' },
  gongan:     { model: 'casual-m',   height: 1.79, top: '#172030', pants: '#121722' },

  res1:       { model: 'casual-f',   height: 1.66 },
  cnres1:     { model: 'casual-f',   height: 1.65 },
  sysadmin:   { model: 'casual-f',   height: 1.68, top: '#243042', pants: '#171d28' },
  analyst:    { model: 'casual-f',   height: 1.67, top: '#273447', pants: '#181e29' },
  cnrep:      { model: 'casual-f',   height: 1.66 },
  price:      { model: 'casual-f',   height: 1.68, top: '#5e2f3a', pants: '#1d202b' },
  daughter:   { model: 'casual-f',   height: 1.63, top: '#4a5d7a', pants: '#1f2633' },
  protester:  { model: 'casual-f',   height: 1.67, top: '#52443a', pants: '#1e2430' },

  // 政府高官・役員・外交官（リアルスーツ人体モデル）
  mercer:     { model: 'suit-m',     height: 1.79 },
  lowe:       { model: 'suit-m',     height: 1.77 },
  aide:       { model: 'suit-m',     height: 1.76 },
  cos:        { model: 'suit-m',     height: 1.78 },
  mercado:    { model: 'suit-m',     height: 1.75 },
  nkosi:      { model: 'suit-m',     height: 1.80 },
  lobbyist:   { model: 'suit-m',     height: 1.78 },
  secdef:     { model: 'suit-m',     height: 1.81 },
  president:  { model: 'suit-m',     height: 1.80 },
  elder:      { model: 'suit-m',     height: 1.74 },
  diplomat:   { model: 'suit-m',     height: 1.78 },
  officer:    { model: 'suit-m',     height: 1.80, top: '#202c3d' },

  whitfield:  { model: 'suit-f',     height: 1.70 },
  commerce:   { model: 'suit-f',     height: 1.69 },
  acct:       { model: 'suit-f',     height: 1.68 },
};

// 時代・章に応じた専用モデル切り替え（2012〜2018年大学院・初期ラボ時代のレオは私服フィールドジャケット仕様、安全性ラボ章のマーラは白衣仕様）
function resolveArchetype(look, chId = '') {
  const base = ARCHETYPES[look] || { model: 'suit-m', height: 1.77 };
  if (look === 'voss' && ['ch1', 'ch2', 'ch3'].includes(chId)) {
    return { ...base, model: 'leo-casual', bespoke: true };
  }
  if (look === 'okafor' && ['ch5', 'ch8', 'ch9', 'ch13'].includes(chId)) {
    return { ...base, model: 'mara-lab', bespoke: true };
  }
  return base;
}

const loader = new GLTFLoader();
const modelCache = new Map();
const MODEL_VER = 'v140';

function loadModelAsset(modelKey) {
  if (!modelCache.has(modelKey)) {
    const p = loader.loadAsync(`./models/${modelKey}.glb?v=${MODEL_VER}`).then(gltf => {
      gltf.scene.traverse(o => {
        if (o.isMesh && o.geometry) {
          o.geometry.userData = o.geometry.userData || {};
          o.geometry.userData.shared = true;
        }
      });
      return {
        scene: gltf.scene,
        animations: gltf.animations || [],
      };
    }).catch(err => {
      console.warn(`[avatars3d] failed to load ./models/${modelKey}.glb`, err);
      modelCache.delete(modelKey);
      return null;
    });
    modelCache.set(modelKey, p);
  }
  return modelCache.get(modelKey);
}

export function preloadCoreAvatars() {
  loadModelAsset('leo-casual');
  loadModelAsset('mara');
  loadModelAsset('chen');
  loadModelAsset('gideon');
}

function softClothTint(hex) {
  const c = new THREE.Color(hex || '#38465e');
  // ニュートラルグレー(#cfd5e0)の織り目テクスチャに乗算した際、黒潰れせず布の陰影が豊かに出るよう明度を適正化
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.l = THREE.MathUtils.clamp(hsl.l * 1.35 + 0.08, 0.18, 0.82);
  hsl.s = THREE.MathUtils.clamp(hsl.s * 0.92, 0.0, 0.72);
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return c;
}

function configureRealisticMaterials(root, look, arch, outMaterials) {
  const pal = LOOKS[look] || LOOKS.voss;
  const topHex = arch.top || pal.t || '#324158';
  const pantsHex = arch.pants || pal.b || '#1f2634';

  root.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.frustumCulled = false;

    const origMats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const cloned = origMats.map(orig => {
      if (!orig) return orig;
      const m = orig.clone();
      const mn = m.name || '';

      if ('flatShading' in m) m.flatShading = false;

      if (mn === 'TintTop' && !arch.bespoke) {
        m.color.copy(softClothTint(topHex));
        m.roughness = 0.74;
        m.metalness = 0.02;
        m.envMapIntensity = 0.88;
      } else if (mn === 'TintPants' && !arch.bespoke) {
        m.color.copy(softClothTint(pantsHex));
        m.roughness = 0.76;
        m.metalness = 0.02;
        m.envMapIntensity = 0.85;
      } else if (/Real_skin/i.test(mn)) {
        // リアル人体肌テクスチャの色・毛穴・陰影を100%そのまま保持（ベタ塗り上書き厳禁！）
        m.color.setHex(0xffffff);
        m.roughness = 0.48;
        m.metalness = 0.01;
        m.envMapIntensity = 0.92;
      } else if (/Real_eyes/i.test(mn)) {
        m.color.setHex(0xffffff);
        m.roughness = 0.06;
        m.metalness = 0.08;
        m.envMapIntensity = 1.85;
      } else if (/Real_brows|Real_lashes/i.test(mn)) {
        m.color.setHex(0xffffff);
        m.roughness = 0.65;
        m.metalness = 0.0;
        m.side = THREE.DoubleSide;
        if (m.alphaTest > 0) m.alphaTest = 0.20;
      } else if (/Real_hair/i.test(mn)) {
        m.color.setHex(0xffffff);
        m.roughness = 0.48;
        m.metalness = 0.05;
        m.envMapIntensity = 1.05;
        if (m.alphaTest > 0) m.side = THREE.DoubleSide;
      } else if (/Real_shoes/i.test(mn)) {
        m.color.setHex(0xffffff);
        m.roughness = 0.34;
        m.metalness = 0.08;
        m.envMapIntensity = 0.95;
      } else {
        m.color.setHex(/labcoat/i.test(mn) ? 0xb4becb : 0xffffff);
        m.roughness = /labcoat/i.test(mn) ? 0.72 : 0.74;
        m.metalness = 0.02;
        m.envMapIntensity = /labcoat/i.test(mn) ? 0.76 : 0.88;
      }

      m.userData = {
        origTransparent: !!m.transparent,
        origAlphaTest: m.alphaTest || 0,
      };
      m.needsUpdate = true;
      outMaterials.push(m);
      return m;
    });
    obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
  });
}

function findClip(animations, names) {
  for (const name of names) {
    const exact = animations.find(c => c.name === name);
    if (exact) return exact;
  }
  for (const name of names) {
    const re = new RegExp(name, 'i');
    const partial = animations.find(c => re.test(c.name));
    if (partial) return partial;
  }
  return animations[0] || null;
}

export function createAvatar3D(look, isPlayer = false, opts = {}) {
  const arch = resolveArchetype(look, opts.chId || '');
  const g = new THREE.Group();

  // 足元のリアル接地コンタクトシャドウ
  const shMat = new THREE.MeshBasicMaterial({ map: shadowDiscTex(), transparent: true, opacity: 0.74, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), shMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  g.add(shadow);

  let halo = null;
  if (isPlayer) {
    const col = POV_COLORS[look] || 0xf3ae4e;
    halo = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.40, 36),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.018;
    g.add(halo);
  }

  if (!isPlayer) {
    const hitCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 1.88, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    );
    hitCyl.position.y = 0.94;
    hitCyl.name = 'npc_hitbox';
    g.add(hitCyl);
  }

  const state = {
    look,
    isPlayer,
    halo,
    shadow,
    disposed: false,
    ready: false,
    mixer: null,
    actions: null,
    activeState: 'idle',
    modelRoot: null,
    headBone: null,
    neckBone: null,
    headRestQuat: null,
    neckRestQuat: null,
    lookYaw: 0,
    lookPitch: 0,
    materials: [],
    camFade: 1.0,
  };
  g.userData = state;

  loadModelAsset(arch.model).then(asset => {
    if (!asset || state.disposed) return;

    const clone = SkeletonUtils.clone(asset.scene);
    const targetH = arch.height || 1.76;
    const box = new THREE.Box3().setFromObject(clone);
    const rawH = Math.max(0.5, box.max.y - box.min.y);
    const sc = targetH / rawH;
    clone.scale.setScalar(sc);
    clone.position.y = -box.min.y * sc;

    configureRealisticMaterials(clone, look, arch, state.materials);

    // Mixamoボーン階層（mixamorig:Head / mixamorig:Neck / mixamorigHead）から首・頭ボーンを確実に捕捉
    clone.traverse(b => {
      if (!b.isBone) return;
      const bn = b.name || '';
      if (!state.headBone && /(^|:|_)Head$/i.test(bn)) state.headBone = b;
      else if (!state.neckBone && /(^|:|_)Neck$/i.test(bn)) state.neckBone = b;
    });
    if (!state.headBone) {
      clone.traverse(b => {
        if (b.isBone && /head/i.test(b.name) && !/end|top/i.test(b.name) && !state.headBone) state.headBone = b;
      });
    }
    if (!state.neckBone) {
      clone.traverse(b => {
        if (b.isBone && /neck/i.test(b.name) && !state.neckBone) state.neckBone = b;
      });
    }
    if (state.headBone) state.headRestQuat = state.headBone.quaternion.clone();
    if (state.neckBone) state.neckRestQuat = state.neckBone.quaternion.clone();

    const mixer = new THREE.AnimationMixer(clone);
    const clipIdle = findClip(asset.animations, ['Idle_Neutral', 'Idle']);
    const clipWalk = findClip(asset.animations, ['Walk']);
    const clipRun = findClip(asset.animations, ['Run', 'Walk']);

    const actions = {
      idle: clipIdle ? mixer.clipAction(clipIdle) : null,
      walk: clipWalk ? mixer.clipAction(clipWalk) : null,
      run: clipRun ? mixer.clipAction(clipRun) : null,
    };

    if (actions.idle) {
      actions.idle.reset();
      actions.idle.time = Math.random() * (clipIdle.duration || 1);
      actions.idle.play();
    }

    g.add(clone);

    state.modelRoot = clone;
    state.mixer = mixer;
    state.actions = actions;
    state.activeState = 'idle';
    state.ready = true;
  });

  return g;
}

// 壁際でカメラが背中に極端に近づいた際、後頭部が画面を塞がないよう滑らかに透過（通常時は眉毛等のalphaTestを厳密維持）
export function setAvatarCamFade(avatarGroup, alpha, scanOn = false) {
  const s = avatarGroup && avatarGroup.userData;
  if (!s) return;
  if (s.halo) {
    const wantHalo = scanOn ? 0.62 : 0.0;
    s.halo.material.opacity += (wantHalo - s.halo.material.opacity) * 0.16;
  }
  const clamped = THREE.MathUtils.clamp(alpha, 0.16, 1.0);
  if (Math.abs(clamped - s.camFade) < 0.012) return;
  s.camFade = clamped;
  const fading = clamped < 0.985;
  for (const m of s.materials) {
    const origT = m.userData?.origTransparent || false;
    const wantT = fading ? true : origT;
    if (m.transparent !== wantT) {
      m.transparent = wantT;
      m.depthWrite = true;
      m.needsUpdate = true;
    }
    m.opacity = fading ? clamped : 1.0;
  }
  if (s.shadow) s.shadow.material.opacity = 0.74 * clamped;
}

function wrapAng(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

const _worldUp = new THREE.Vector3(0, 1, 0);
const _parentQuat = new THREE.Quaternion();
const _localAxis = new THREE.Vector3();
const _deltaQuat = new THREE.Quaternion();

function rotateBoneWorldYaw(bone, yawRad) {
  if (!bone || !bone.parent || Math.abs(yawRad) < 0.002) return;
  bone.parent.getWorldQuaternion(_parentQuat);
  _localAxis.copy(_worldUp).applyQuaternion(_parentQuat.invert()).normalize();
  _deltaQuat.setFromAxisAngle(_localAxis, yawRad);
  bone.quaternion.premultiply(_deltaQuat);
}

// 連続移動速度に応じた Idle ↔ Walk ↔ Run モーキャプクロスフェード＋ワールド座標基準の自然な頭部視線追従IK
export function updateAvatar3D(avatarGroup, speed, dt, tSec, lookTargetWorld = null) {
  const s = avatarGroup && avatarGroup.userData;
  if (!s) return;

  if (s.halo && s.halo.material.opacity > 0.01) {
    const hs = 1 + Math.sin(tSec * 3.1) * 0.05;
    s.halo.scale.set(hs, hs, 1);
  }

  if (!s.ready || !s.mixer || !s.actions) return;

  const want = speed > 4.25 ? 'run' : speed > 0.22 ? 'walk' : 'idle';
  if (want !== s.activeState && s.actions[want]) {
    const prev = s.actions[s.activeState];
    const next = s.actions[want];
    next.reset();
    next.enabled = true;
    next.setEffectiveWeight(1);
    if (prev && prev !== next) {
      next.play();
      prev.crossFadeTo(next, want === 'idle' ? 0.24 : 0.18, false);
    } else {
      next.play();
    }
    s.activeState = want;
  }

  if (s.activeState === 'walk' && s.actions.walk) {
    s.actions.walk.timeScale = THREE.MathUtils.clamp(speed / 2.15, 0.58, 1.75);
  } else if (s.activeState === 'run' && s.actions.run) {
    s.actions.run.timeScale = THREE.MathUtils.clamp(speed / 4.5, 0.85, 1.38);
  } else if (s.actions.idle) {
    s.actions.idle.timeScale = 1.0;
  }

  if (s.neckBone && s.neckRestQuat) s.neckBone.quaternion.copy(s.neckRestQuat);
  if (s.headBone && s.headRestQuat) s.headBone.quaternion.copy(s.headRestQuat);

  s.mixer.update(dt);

  let goalYaw = 0;
  if (lookTargetWorld && speed < 4.4) {
    const dx = lookTargetWorld.x - avatarGroup.position.x;
    const dz = lookTargetWorld.z - avatarGroup.position.z;
    const horiz = Math.hypot(dx, dz);
    if (horiz > 0.25 && horiz < 4.2) {
      const worldAng = Math.atan2(dx, dz);
      const relYaw = wrapAng(worldAng - avatarGroup.rotation.y);
      if (Math.abs(relYaw) < 1.25) {
        goalYaw = THREE.MathUtils.clamp(relYaw, -0.52, 0.52);
      }
    }
  }
  const ikRate = 1 - Math.exp(-dt * 6.5);
  s.lookYaw += (goalYaw - s.lookYaw) * ikRate;

  if (Math.abs(s.lookYaw) > 0.004) {
    avatarGroup.updateMatrixWorld(true);
    if (s.neckBone && s.headBone) {
      rotateBoneWorldYaw(s.neckBone, s.lookYaw * 0.35);
      s.neckBone.updateMatrixWorld(true);
      rotateBoneWorldYaw(s.headBone, s.lookYaw * 0.65);
    } else if (s.headBone) {
      rotateBoneWorldYaw(s.headBone, s.lookYaw);
    }
  }
}

export function disposeAvatar3D(avatarGroup) {
  if (!avatarGroup) return;
  const s = avatarGroup.userData;
  if (s) {
    s.disposed = true;
    if (s.mixer) s.mixer.stopAllAction();
  }
  avatarGroup.traverse(o => {
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose();
    if (o.material) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) if (m && !m.userData?.shared) m.dispose();
    }
  });
}

export { ARCHETYPES };
