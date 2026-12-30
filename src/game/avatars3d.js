// リアル7頭身リグ付き3D人物アバターシステム（v13.0 — 布地織り目PBR法線・時代別衣装・頭部視線追従IK対応）。
// 全39名のキャラクターを時代（2012年大学院地下室〜2035年ジュネーブ）に合わせた衣装モデルへ動的マッピングし、
// 近距離の肩越し3人称カメラでも布地の織り目・髪の艶・肌の陰影・自然な首の視線追従（Head/Neck IK）が活きる品質で描画する。
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LOOKS } from './textures.js';
import { shadowDiscTex, clothNormalTex, hairNormalTex, skinRoughTex } from './materials3d.js';

const POV_COLORS = { voss: 0xf3ae4e, okafor: 0x56d0ff, kane: 0x9cb4ff, chen: 0xf06256 };

// キャラクターごとの基本3Dアーキタイプ
const ARCHETYPES = {
  voss:       { model: 'suit-m',     shirt: '#eef1f6' },
  kane:       { model: 'suit-f',     shirt: '#f0f3f8' },
  chen:       { model: 'suit-f',     shirt: '#c83d38' },
  okafor:     { model: 'suit-f',     labCoat: false, shirt: '#45b4df' },
  zhoulan:    { model: 'suit-f',     labCoat: true,  shirt: '#45b4df' },
  mdsafety:   { model: 'suit-f',     labCoat: true,  shirt: '#6fdc8c' },
  noah:       { model: 'casual-m',   shirt: null },
  wanghao:    { model: 'casual-m',   shirt: null },
  res1:       { model: 'casual-f' },
  res2:       { model: 'casual-m' },
  cnres1:     { model: 'casual-f' },
  cnres2:     { model: 'casual-m' },
  ramirez:    { model: 'casual-m',   boots: '#1b202a' },
  guard:      { model: 'casual-m',   boots: '#1b202a' },
  gongan:     { model: 'casual-m',   boots: '#1b202a' },
  officer:    { model: 'suit-m',     shirt: '#dfe6f2' },
  sysadmin:   { model: 'tactical-f' },
  analyst:    { model: 'tactical-f' },
  gideon:     { model: 'suit-m',     shirt: '#eceef2' },
  mercer:     { model: 'suit-m',     shirt: '#eceef2' },
  liming:     { model: 'suit-m',     shirt: '#eef1f6' },
  lowe:       { model: 'suit-m',     shirt: '#e8ecf4' },
  aide:       { model: 'suit-m',     shirt: '#eef1f6' },
  cos:        { model: 'suit-m',     shirt: '#eef1f6' },
  mercado:    { model: 'suit-m',     shirt: '#dfe8dc' },
  nkosi:      { model: 'suit-m',     shirt: '#eef1f6' },
  lobbyist:   { model: 'suit-m',     shirt: '#f0ece4' },
  secdef:     { model: 'suit-m',     shirt: '#e8ecf4' },
  president:  { model: 'suit-m',     shirt: '#f4f6fa' },
  elder:      { model: 'suit-m',     shirt: '#e5e7ec' },
  diplomat:   { model: 'suit-m',     shirt: '#eef1f6' },
  cndiplomat: { model: 'suit-m',     shirt: '#eef1f6' },
  whitfield:  { model: 'suit-f',     shirt: '#eef1f6' },
  commerce:   { model: 'suit-f',     shirt: '#eef1f6' },
  acct:       { model: 'suit-f',     shirt: '#eef1f6' },
  cnrep:      { model: 'casual-f' },
  price:      { model: 'formal-f' },
  daughter:   { model: 'formal-f' },
  protester:  { model: 'casual-f' },
};

// 時代・章に応じた衣装オーバーライド（全員が長袖ジャケット／コートのリアルシルエットを維持し、2012年はノーネクタイ私服ジャケット仕様にする）
function resolveArchetype(look, chId = '') {
  const base = ARCHETYPES[look] || { model: 'suit-m' };
  if (chId === 'ch1' || chId === 'ch2') {
    if (look === 'voss')   return { ...base, model: 'suit-m', hideTie: true, shirt: '#1a2230', eraTop: '#232c3d', eraPants: '#1b2638' };
    if (look === 'gideon') return { ...base, model: 'suit-m', hideTie: chId === 'ch1', shirt: '#232024', eraTop: '#2d2827', eraPants: '#1c2029' };
    if (look === 'okafor') return { ...base, model: 'suit-f', labCoat: false, shirt: '#2e6f91', eraTop: '#1f2a3a', eraPants: '#171d28' };
    if (look === 'chen')   return { ...base, model: 'suit-f', shirt: '#8f2929', eraTop: '#252936', eraPants: '#191e2a' };
  }
  if (look === 'okafor' && ['ch5', 'ch8', 'ch9', 'ch13'].includes(chId)) {
    return { ...base, labCoat: true };
  }
  return base;
}

const loader = new GLTFLoader();
const modelCache = new Map();

function loadModelAsset(modelKey) {
  if (!modelCache.has(modelKey)) {
    const p = loader.loadAsync(`./models/${modelKey}.glb`).then(gltf => {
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
  loadModelAsset('suit-m');
  loadModelAsset('suit-f');
  loadModelAsset('casual-m');
  loadModelAsset('casual-f');
}

function setFabricMat(mat, hex, roughness = 0.62, metalness = 0.05, normalMap = null, nScale = 0.36) {
  if (!mat || !hex) return;
  mat.color.set(hex);
  if ('roughness' in mat) mat.roughness = roughness;
  if ('metalness' in mat) mat.metalness = metalness;
  if ('flatShading' in mat) mat.flatShading = false;
  if ('envMapIntensity' in mat) mat.envMapIntensity = 0.92;
  if (normalMap && 'normalMap' in mat) {
    mat.normalMap = normalMap;
    mat.normalScale = new THREE.Vector2(nScale, nScale);
  }
  mat.needsUpdate = true;
}

function darkenHex(hex, factor = 0.72) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return c;
}

function applyLookPalette(root, modelKey, look, arch, outMaterials) {
  const pal = LOOKS[look] || LOOKS.voss;
  const topHex = arch.eraTop || (arch.labCoat ? '#dde4ef' : pal.t);
  const pantsHex = arch.eraPants || pal.b || '#1f2533';
  const shoeHex = arch.boots || '#171b24';
  const skinHex = pal.s || '#e2b896';
  const hairHex = pal.h || '#2a1d14';
  const accentHex = pal.a || '#f1a646';

  const clothNrm = clothNormalTex();
  const hairNrm = hairNormalTex();
  const skinRgh = skinRoughTex();

  root.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.frustumCulled = false;

    const pName = (obj.parent && obj.parent.name) || obj.name || '';
    const isHead = /Head/i.test(pName);
    const isBody = /Body/i.test(pName);
    const isLegs = /Legs/i.test(pName);
    const isFeet = /Feet/i.test(pName);

    const origMats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const cloned = origMats.map(orig => {
      if (!orig) return orig;
      const m = orig.clone();
      const mn = m.name || '';

      if (mn === 'Skin') {
        setFabricMat(m, skinHex, 0.48, 0.02, null, 0);
        m.roughnessMap = skinRgh;
        m.emissive.set(skinHex);
        m.emissiveIntensity = 0.04;
        m.envMapIntensity = 0.95;
      } else if (mn === 'Skin_Darker') {
        m.color.copy(darkenHex(skinHex, 0.85));
        m.roughness = 0.52;
        m.roughnessMap = skinRgh;
        m.metalness = 0.02;
        m.flatShading = false;
      } else if (mn === 'Eye') {
        setFabricMat(m, '#241e1a', 0.08, 0.22);
        m.envMapIntensity = 1.65;
      } else if (mn === 'Eyebrows') {
        m.color.copy(darkenHex(hairHex, 0.82));
        m.roughness = 0.68;
        m.flatShading = false;
      } else if (mn === 'Hair' || mn === 'Hair_Blond') {
        setFabricMat(m, hairHex, 0.44, 0.18, hairNrm, 0.42);
        m.envMapIntensity = 1.15;
      } else if (mn === 'Hair_Brown') {
        if (modelKey === 'tactical-f') {
          setFabricMat(m, hairHex, 0.44, 0.18, hairNrm, 0.42);
          m.envMapIntensity = 1.15;
        } else {
          m.color.copy(darkenHex(hairHex, 0.82));
          m.roughness = 0.68;
          m.flatShading = false;
        }
      } else if (mn === 'Brown') {
        setFabricMat(m, isHead ? '#241e1a' : shoeHex, isHead ? 0.10 : 0.32, isHead ? 0.20 : 0.18, isHead ? null : clothNrm, 0.2);
      } else if (modelKey === 'suit-m') {
        if (mn === 'Suit') setFabricMat(m, isLegs ? pantsHex : topHex, 0.56, 0.08, clothNrm, 0.42);
        else if (mn === 'Tie') {
          if (arch.hideTie) {
            setFabricMat(m, arch.shirt || '#1a2230', 0.66, 0.03, clothNrm, 0.28);
            m.emissive.setHex(0x000000);
            m.emissiveIntensity = 0;
          } else {
            setFabricMat(m, accentHex, 0.42, 0.14, clothNrm, 0.22);
            m.emissive.set(accentHex);
            m.emissiveIntensity = 0.06;
          }
        } else if (mn === 'White') setFabricMat(m, arch.shirt || '#eef1f6', 0.64, 0.03, clothNrm, 0.26);
        else if (mn === 'Black') setFabricMat(m, shoeHex, 0.30, 0.24);
      } else if (modelKey === 'suit-f') {
        if (mn === 'Black') {
          if (isBody) setFabricMat(m, topHex, 0.56, 0.08, clothNrm, 0.38);
          else if (isLegs) setFabricMat(m, pantsHex, 0.62, 0.06, clothNrm, 0.36);
          else if (isFeet) setFabricMat(m, shoeHex, 0.30, 0.26);
          else setFabricMat(m, topHex, 0.56, 0.08, clothNrm, 0.36);
        } else if (mn === 'White') {
          const sh = arch.shirt || '#f0f3f8';
          setFabricMat(m, sh, 0.56, 0.05, clothNrm, 0.24);
          if (look === 'chen') {
            m.emissive.set(sh);
            m.emissiveIntensity = 0.10;
          }
        }
      } else if (modelKey === 'casual-m') {
        if (mn === 'LightBrown') setFabricMat(m, topHex, 0.66, 0.04, clothNrm, 0.44);
        else if (mn === 'LightBlue') setFabricMat(m, pantsHex, 0.72, 0.04, clothNrm, 0.42);
        else if (mn === 'Red_Dark') setFabricMat(m, shoeHex, 0.38, 0.18);
        else if (mn === 'White') setFabricMat(m, '#bcc4d2', 0.64, 0.05, clothNrm, 0.25);
      } else if (modelKey === 'casual-f') {
        if (mn === 'White') setFabricMat(m, topHex, 0.62, 0.05, clothNrm, 0.42);
        else if (mn === 'Orange') setFabricMat(m, pantsHex, 0.68, 0.04, clothNrm, 0.40);
        else if (mn === 'Grey') setFabricMat(m, shoeHex, 0.36, 0.20);
      } else if (modelKey === 'formal-f') {
        if (mn === 'Red') {
          if (isHead) setFabricMat(m, hairHex, 0.46, 0.16, hairNrm, 0.42);
          else setFabricMat(m, shoeHex, 0.32, 0.24);
        } else if (mn === 'LimeGreen') {
          setFabricMat(m, topHex, 0.56, 0.06, clothNrm, 0.36);
        } else if (mn === 'Gold') {
          setFabricMat(m, accentHex, 0.34, 0.38);
        }
      } else if (modelKey === 'tactical-f') {
        if (mn === 'Black') setFabricMat(m, isFeet ? shoeHex : topHex, 0.54, 0.12, isFeet ? null : clothNrm, 0.36);
        else if (mn === 'Swat') setFabricMat(m, isBody ? accentHex : pantsHex, 0.58, 0.12, clothNrm, 0.38);
        else if (mn === 'Grey') setFabricMat(m, '#353d4c', 0.46, 0.24);
      }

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

  // 足元のリアル接地コンタクトシャドウ（ボードゲーム的な矢印コーンを撤廃し映画的な接地感へ統一）
  const shMat = new THREE.MeshBasicMaterial({ map: shadowDiscTex(), transparent: true, opacity: 0.74, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.04), shMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  g.add(shadow);

  // 視覚スキャン（マインドパレス）起動中のみ淡く浮かぶダイジェティック足元リング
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

  const loaderStub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.20, 1.62, 12),
    new THREE.MeshBasicMaterial({ color: POV_COLORS[look] || 0x5ce1ff, transparent: true, opacity: 0.14, wireframe: true }),
  );
  loaderStub.position.y = 0.82;
  g.add(loaderStub);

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
    const targetH = arch.model.endsWith('-f') ? 1.70 : 1.78;
    const box = new THREE.Box3().setFromObject(clone);
    const rawH = Math.max(0.5, box.max.y - box.min.y);
    const sc = targetH / rawH;
    clone.scale.setScalar(sc);
    clone.position.y = -box.min.y * sc;

    applyLookPalette(clone, arch.model, look, arch, state.materials);

    // 首・頭のボーンを検出（歩行中や接近時に近くの調査対象・主人公へ自然に視線を向けるIK用）
    clone.traverse(b => {
      if (!b.isBone) return;
      if (!state.headBone && /^Head$/i.test(b.name)) state.headBone = b;
      else if (!state.neckBone && /^Neck$/i.test(b.name)) state.neckBone = b;
    });
    if (!state.headBone) {
      clone.traverse(b => {
        if (b.isBone && /head/i.test(b.name) && !/end|top/i.test(b.name) && !state.headBone) state.headBone = b;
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

    g.remove(loaderStub);
    loaderStub.geometry.dispose();
    loaderStub.material.dispose();
    g.add(clone);

    state.modelRoot = clone;
    state.mixer = mixer;
    state.actions = actions;
    state.activeState = 'idle';
    state.ready = true;
  });

  return g;
}

// 壁際でカメラが背中に極端に近づいた際、後頭部が画面を塞がないよう滑らかに透過する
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
  const needTrans = clamped < 0.985;
  for (const m of s.materials) {
    if (m.transparent !== needTrans) {
      m.transparent = needTrans;
      m.needsUpdate = true;
    }
    m.opacity = clamped;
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

// ワールド鉛直軸(0,1,0)まわりの回転をボーンのローカル座標系へ厳密変換して適用（Blenderボーンロール依存バグを完全根絶！）
function rotateBoneWorldYaw(bone, yawRad) {
  if (!bone || !bone.parent || Math.abs(yawRad) < 0.002) return;
  bone.parent.getWorldQuaternion(_parentQuat);
  _localAxis.copy(_worldUp).applyQuaternion(_parentQuat.invert()).normalize();
  _deltaQuat.setFromAxisAngle(_localAxis, yawRad);
  bone.quaternion.premultiply(_deltaQuat);
}

// 連続移動速度に応じた Idle ↔ Walk ↔ Run クロスフェード＋ワールド座標基準の自然な頭部視線追従IK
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
      prev.crossFadeTo(next, want === 'idle' ? 0.22 : 0.16, false);
    } else {
      next.play();
    }
    s.activeState = want;
  }

  if (s.activeState === 'walk' && s.actions.walk) {
    s.actions.walk.timeScale = THREE.MathUtils.clamp(speed / 2.25, 0.55, 1.85);
  } else if (s.activeState === 'run' && s.actions.run) {
    s.actions.run.timeScale = THREE.MathUtils.clamp(speed / 4.6, 0.85, 1.4);
  } else if (s.actions.idle) {
    s.actions.idle.timeScale = 1.0;
  }

  // IdleクリップがHead/Neckにキーフレームを持たない場合でも前フレームの首回転が蓄積しないよう初期クォータニオンへ戻す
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
        goalYaw = THREE.MathUtils.clamp(relYaw, -0.58, 0.58);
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
