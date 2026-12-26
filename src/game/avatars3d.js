// リアル7頭身リグ付き3D人物アバターシステム（Quaternius CC0 .glb + Three.js AnimationMixer）。
// 全39名のキャラクターを6種の成人プロポーション骨格モデル（suit-m / casual-m / suit-f / casual-f / formal-f / tactical-f）
// に割り当て、肌・髪・スーツ／白衣／制服・ネクタイ／スカーフの色を LOOKS パレットでリアルタイム着色する。
// 歩行・小走り・待機（Idle_Neutral / Walk / Run）は実移動速度に連動したスムーズクロスフェードで再生する。
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LOOKS } from './textures.js';
import { shadowDiscTex } from './materials3d.js';

const POV_COLORS = { voss: 0xf3ae4e, okafor: 0x56d0ff, kane: 0x9cb4ff, chen: 0xf06256 };

// キャラクターごとの3Dアーキタイプ（モデル選択＋白衣／アクセント強調フラグ）
const ARCHETYPES = {
  // 主人公3名
  voss:       { model: 'suit-m',     shirt: '#eef1f6' },
  kane:       { model: 'suit-f',     shirt: '#f0f3f8' },
  chen:       { model: 'suit-f',     shirt: '#c83d38' }, // 陳静の象徴である北京の赤インナー／スカーフ
  // ハルシオン・メリディアン・天枢の科学者＆白衣組
  okafor:     { model: 'suit-f',     labCoat: true, shirt: '#45b4df' },
  zhoulan:    { model: 'suit-f',     labCoat: true, shirt: '#45b4df' },
  mdsafety:   { model: 'suit-f',     labCoat: true, shirt: '#6fdc8c' },
  noah:       { model: 'casual-m',   shirt: null },
  wanghao:    { model: 'casual-m',   shirt: null },
  res1:       { model: 'casual-f' },
  res2:       { model: 'casual-m' },
  cnres1:     { model: 'casual-f' },
  cnres2:     { model: 'casual-m' },
  // 警備・公安・軍・システム管理者
  ramirez:    { model: 'casual-m',   boots: '#1b202a' },
  guard:      { model: 'casual-m',   boots: '#1b202a' },
  gongan:     { model: 'casual-m',   boots: '#1b202a' },
  officer:    { model: 'suit-m',     shirt: '#dfe6f2' },
  sysadmin:   { model: 'tactical-f' },
  analyst:    { model: 'tactical-f' },
  // 政治・幹部・交渉官・市民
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

const loader = new GLTFLoader();
const modelCache = new Map(); // modelKey -> Promise<{ scene, animations }>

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

// よく使うスーツ男女を事前読み込み（初回ロードから即座に表示）
export function preloadCoreAvatars() {
  loadModelAsset('suit-m');
  loadModelAsset('suit-f');
}

function setMatColor(mat, hex, roughness = 0.56, metalness = 0.05) {
  if (!mat || !hex) return;
  mat.color.set(hex);
  if ('roughness' in mat) mat.roughness = roughness;
  if ('metalness' in mat) mat.metalness = metalness;
  if ('flatShading' in mat) mat.flatShading = false;
  if ('envMapIntensity' in mat) mat.envMapIntensity = 0.82;
  mat.needsUpdate = true;
}

function darkenHex(hex, factor = 0.72) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return c;
}

// 各モデルのパーツ名＋マテリアル名に応じて、LOOKS パレットを正確に反映する
function applyLookPalette(root, modelKey, look, arch) {
  const pal = LOOKS[look] || LOOKS.voss;
  const topHex = arch.labCoat ? '#e4e9f2' : pal.t;
  const pantsHex = pal.b || '#222836';
  const shoeHex = arch.boots || '#1c202a';
  const skinHex = pal.s || '#e2b896';
  const hairHex = pal.h || '#2a1d14';
  const accentHex = pal.a || '#f1a646';
  const eyeHex = pal.e || '#161210';

  root.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    // フラストラムカリングでアニメーション中に体が消えないようにする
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
        setMatColor(m, skinHex, 0.5, 0.02);
        // 肌にほのかな温かみを与えて暗い影での落ち込みを防ぐ
        m.emissive.set(skinHex);
        m.emissiveIntensity = 0.06;
      } else if (mn === 'Skin_Darker') {
        m.color.copy(darkenHex(skinHex, 0.86));
        m.roughness = 0.54;
        m.metalness = 0.02;
        m.flatShading = false;
      } else if (mn === 'Eye') {
        setMatColor(m, '#28221e', 0.12, 0.18);
        m.envMapIntensity = 1.35;
      } else if (mn === 'Eyebrows') {
        m.color.copy(darkenHex(hairHex, 0.85));
        m.roughness = 0.7;
        m.flatShading = false;
      } else if (mn === 'Hair' || mn === 'Hair_Blond') {
        setMatColor(m, hairHex, 0.56, 0.14);
        m.envMapIntensity = 0.95;
      } else if (mn === 'Hair_Brown') {
        if (modelKey === 'tactical-f') {
          setMatColor(m, hairHex, 0.56, 0.14);
          m.envMapIntensity = 0.95;
        } else {
          // suit-f / casual-f の眉パーツ
          m.color.copy(darkenHex(hairHex, 0.85));
          m.roughness = 0.7;
          m.flatShading = false;
        }
      } else if (mn === 'Brown') {
        // 女性モデルの瞳／眉
        setMatColor(m, isHead ? '#28221e' : shoeHex, isHead ? 0.14 : 0.32, isHead ? 0.18 : 0.16);
      } else if (modelKey === 'suit-m') {
        if (mn === 'Suit') setMatColor(m, isLegs ? pantsHex : topHex, 0.56, 0.08);
        else if (mn === 'Tie') {
          setMatColor(m, accentHex, 0.44, 0.14);
          m.emissive.set(accentHex);
          m.emissiveIntensity = 0.12;
        } else if (mn === 'White') setMatColor(m, arch.shirt || '#eef1f6', 0.68, 0.02);
        else if (mn === 'Black') setMatColor(m, shoeHex, 0.38, 0.22);
      } else if (modelKey === 'suit-f') {
        if (mn === 'Black') {
          if (isBody) setMatColor(m, topHex, 0.54, 0.08);
          else if (isLegs) setMatColor(m, pantsHex, 0.6, 0.06);
          else if (isFeet) setMatColor(m, shoeHex, 0.36, 0.24);
          else setMatColor(m, topHex, 0.56, 0.08);
        } else if (mn === 'White') {
          const sh = arch.shirt || '#f0f3f8';
          setMatColor(m, sh, 0.58, 0.05);
          if (look === 'chen') {
            m.emissive.set(sh);
            m.emissiveIntensity = 0.16;
          }
        }
      } else if (modelKey === 'casual-m') {
        if (mn === 'LightBrown') setMatColor(m, topHex, 0.66, 0.04);
        else if (mn === 'LightBlue') setMatColor(m, pantsHex, 0.7, 0.04);
        else if (mn === 'Red_Dark') setMatColor(m, shoeHex, 0.42, 0.18);
        else if (mn === 'White') setMatColor(m, '#b8c0ce', 0.65, 0.05);
      } else if (modelKey === 'casual-f') {
        if (mn === 'White') setMatColor(m, topHex, 0.62, 0.04);
        else if (mn === 'Orange') setMatColor(m, pantsHex, 0.68, 0.04);
        else if (mn === 'Grey') setMatColor(m, shoeHex, 0.4, 0.2);
      } else if (modelKey === 'formal-f') {
        if (mn === 'Red') {
          if (isHead) setMatColor(m, hairHex, 0.7, 0.08);
          else setMatColor(m, shoeHex, 0.36, 0.22);
        } else if (mn === 'LimeGreen') {
          setMatColor(m, topHex, 0.56, 0.06);
        } else if (mn === 'Gold') {
          setMatColor(m, accentHex, 0.38, 0.35);
        }
      } else if (modelKey === 'tactical-f') {
        if (mn === 'Black') setMatColor(m, isFeet ? shoeHex : topHex, 0.56, 0.1);
        else if (mn === 'Swat') setMatColor(m, isBody ? accentHex : pantsHex, 0.58, 0.12);
        else if (mn === 'Grey') setMatColor(m, '#353d4c', 0.5, 0.22);
      }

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

// 3D人物アバターコンテナを同期生成し、GLBモデル＆AnimationMixerを即座にマウントする
export function createAvatar3D(look, isPlayer = false) {
  const arch = ARCHETYPES[look] || { model: 'suit-m' };
  const g = new THREE.Group();

  // 足元のソフト接地影
  const shMat = new THREE.MeshBasicMaterial({ map: shadowDiscTex(), transparent: true, opacity: 0.66, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), shMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  g.add(shadow);

  // 主人公の足元POVカラーリング＆進行方向マーク
  let halo = null;
  if (isPlayer) {
    const col = POV_COLORS[look] || 0xf3ae4e;
    halo = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.47, 36),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.022;
    g.add(halo);
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.095, 0.22, 3),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92 }),
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.036, 0.58);
    g.add(arrow);
  }

  // NPC用タップ当たり判定（スマホで指タップしても確実に拾える透明カプセル）
  if (!isPlayer) {
    const hitCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 1.88, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
    );
    hitCyl.position.y = 0.94;
    hitCyl.name = 'npc_hitbox';
    g.add(hitCyl);
  }

  // GLB読み込み完了までのほんの一瞬（初回〜100ms）だけ表示する控えめなホログラム待機シルエット
  const loaderStub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 1.62, 12),
    new THREE.MeshBasicMaterial({ color: POV_COLORS[look] || 0x5ce1ff, transparent: true, opacity: 0.22, wireframe: true }),
  );
  loaderStub.position.y = 0.82;
  g.add(loaderStub);

  const state = {
    look,
    isPlayer,
    halo,
    disposed: false,
    ready: false,
    mixer: null,
    actions: null,
    activeState: 'idle',
    modelRoot: null,
  };
  g.userData = state;

  loadModelAsset(arch.model).then(asset => {
    if (!asset || state.disposed) return;

    const clone = SkeletonUtils.clone(asset.scene);
    // 全キャラを現実的な成人身長（約1.76m・女性は1.70m）に揃え、足裏を y=0 にピタッと接地
    const targetH = arch.model.endsWith('-f') ? 1.70 : 1.78;
    const box = new THREE.Box3().setFromObject(clone);
    const rawH = Math.max(0.5, box.max.y - box.min.y);
    const sc = targetH / rawH;
    clone.scale.setScalar(sc);
    clone.position.y = -box.min.y * sc;

    applyLookPalette(clone, arch.model, look, arch);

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

// 連続的な移動速度（speed: タイル/秒）に応じて Idle ↔ Walk ↔ Run を滑らかにクロスフェード再生！
export function updateAvatar3D(avatarGroup, speed, dt, tSec) {
  const s = avatarGroup && avatarGroup.userData;
  if (!s) return;

  if (s.halo) {
    const hs = 1 + Math.sin(tSec * 3.1) * 0.055;
    s.halo.scale.set(hs, hs, 1);
  }

  if (!s.ready || !s.mixer || !s.actions) return;

  // 速度に応じた状態決定（0.22以下＝待機、0.22〜4.1＝歩行、4.1超＝小走り）
  const want = speed > 4.25 ? 'run' : speed > 0.22 ? 'walk' : 'idle';
  if (want !== s.activeState && s.actions[want]) {
    const prev = s.actions[s.activeState];
    const next = s.actions[want];
    next.reset();
    next.enabled = true;
    next.setEffectiveWeight(1);
    if (prev && prev !== next) {
      next.play();
      prev.crossFadeTo(next, want === 'idle' ? 0.2 : 0.16, false);
    } else {
      next.play();
    }
    s.activeState = want;
  }

  // 足が床を滑らないように、実際の連続移動速度へ歩行アニメの再生速度を同期！
  if (s.activeState === 'walk' && s.actions.walk) {
    s.actions.walk.timeScale = THREE.MathUtils.clamp(speed / 2.25, 0.55, 1.85);
  } else if (s.activeState === 'run' && s.actions.run) {
    s.actions.run.timeScale = THREE.MathUtils.clamp(speed / 4.6, 0.85, 1.4);
  } else if (s.actions.idle) {
    s.actions.idle.timeScale = 1.0;
  }

  s.mixer.update(dt);
}

// シーン破棄時に非同期マウント済み・待機中アバターのメモリとMixerを確実に解放（共有GLBジオメトリは保持！）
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
