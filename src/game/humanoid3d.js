// 自然な成人頭身（約1.76m・7頭身バランス）の3Dヒューマノイド造形＋
// 股関節・膝・肩・肘の2関節バイオメカニクス歩行アニメーションエンジン。
// 従来の棒人間（円柱＋球体）を廃止し、顔テクスチャ・首・鎖骨・テーラードジャケットの襟・
// 曲がる膝と肘・靴まで立体造形する。
import * as THREE from 'three';
import { LOOKS } from './textures.js';
import { shadowDiscTex } from './materials3d.js';

const faceCache = new Map();
const POV_COLORS = { voss: 0xf3ae4e, kane: 0x9cb4ff, chen: 0xf06256 };
const LAB_COAT_LOOKS = new Set(['okafor', 'zhoulan', 'mdsafety', 'noah', 'analyst']);
const GLASSES_LOOKS = new Set(['okafor', 'zhoulan', 'lowe', 'acct', 'price']);
const STUBBLE_LOOKS = new Set(['voss', 'ramirez', 'gideon', 'mercer']);
const FEMALE_LOOKS = new Set(['kane', 'chen', 'okafor', 'zhoulan', 'daughter', 'price', 'acct', 'mdsafety', 'res1', 'cnres1', 'whitfield', 'commerce', 'protester']);

function shadeHex(hex, amt) {
  const c = new THREE.Color(hex);
  if (amt >= 0) c.lerp(new THREE.Color(0xffffff), amt);
  else c.lerp(new THREE.Color(0x000000), -amt);
  return '#' + c.getHexString();
}

// キャラクターごとの顔テクスチャ（目・瞳・眉・鼻筋・唇・メガネ・無精髭）を生成
function makeFaceTexture(look, pal) {
  if (faceCache.has(look)) return faceCache.get(look);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  // ベース肌色＋自然な立体シェーディング（頬・顎）
  ctx.fillStyle = pal.s;
  ctx.fillRect(0, 0, 256, 128);
  const faceGrad = ctx.createRadialGradient(128, 60, 10, 128, 64, 72);
  faceGrad.addColorStop(0, shadeHex(pal.s, 0.1));
  faceGrad.addColorStop(0.75, pal.s);
  faceGrad.addColorStop(1, shadeHex(pal.s, -0.18));
  ctx.fillStyle = faceGrad;
  ctx.fillRect(64, 0, 128, 128);

  // 頭頂・後頭部の髪ベース（SphereGeometry の UV 前面が u=0.5 付近にくる）
  ctx.fillStyle = pal.h;
  ctx.fillRect(0, 0, 256, 28);
  ctx.fillRect(0, 0, 74, 104);
  ctx.fillRect(182, 0, 74, 104);

  // 無精髭（ヴォス・ラミレス・ギデオン・マーサー）
  if (STUBBLE_LOOKS.has(look)) {
    ctx.fillStyle = shadeHex(pal.s, -0.22);
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.ellipse(128, 92, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 眉毛
  ctx.strokeStyle = shadeHex(pal.h, -0.15);
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(101, 51); ctx.quadraticCurveTo(111, 47, 120, 50);
  ctx.moveTo(136, 50); ctx.quadraticCurveTo(145, 47, 155, 51);
  ctx.stroke();

  // 目（白目・虹彩・ハイライト）
  for (const ex of [111, 145]) {
    ctx.fillStyle = '#f2f4f8';
    ctx.beginPath();
    ctx.ellipse(ex, 60, 7.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.e || '#1a1410';
    ctx.beginPath();
    ctx.arc(ex, 60, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.2, 58.8, 1.2, 0, Math.PI * 2);
    ctx.fill();
    // 上まつ毛ライン
    ctx.strokeStyle = '#121010';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ex, 61, 7.2, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }

  // メガネ（オカフォー・周蘭・ロウ・プライスなど）
  if (GLASSES_LOOKS.has(look)) {
    ctx.strokeStyle = '#1d2430';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(99, 53, 23, 14);
    ctx.strokeRect(134, 53, 23, 14);
    ctx.beginPath();
    ctx.moveTo(122, 59); ctx.lineTo(134, 59);
    ctx.stroke();
  }

  // 鼻筋の陰影
  ctx.strokeStyle = shadeHex(pal.s, -0.22);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 56); ctx.lineTo(127, 73); ctx.lineTo(131, 75);
  ctx.stroke();

  // 唇
  ctx.fillStyle = FEMALE_LOOKS.has(look) ? '#b56762' : shadeHex(pal.s, -0.26);
  ctx.beginPath();
  ctx.ellipse(128, 86, 8.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  faceCache.set(look, tex);
  return tex;
}

// 滑らかな人体シルエット用プロファイル生成（LatheGeometry）
function latheBody(points, segs = 16) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}

export function buildHumanoid3D(look, isPlayer = false) {
  const pal = LOOKS[look] || LOOKS.voss;
  const isFemale = FEMALE_LOOKS.has(look);
  const isLab = LAB_COAT_LOOKS.has(look);
  const g = new THREE.Group();

  // 足元のソフト接地影
  const shMat = new THREE.MeshBasicMaterial({ map: shadowDiscTex(), transparent: true, opacity: 0.62, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.06), shMat);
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
      new THREE.ConeGeometry(0.1, 0.22, 3),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92 }),
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.036, 0.58);
    g.add(arrow);
  }

  // 全身リグ（骨盤中心を基準に、歩行バウンド・前傾・左右揺れを制御）
  const rig = new THREE.Group();
  g.add(rig);

  const coatHex = isLab ? '#e2e7f0' : pal.t;
  const matCoat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.56, metalness: 0.08 });
  const matCoatDark = new THREE.MeshStandardMaterial({ color: shadeHex(coatHex, -0.22), roughness: 0.64, metalness: 0.06 });
  const matShirt = new THREE.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.68, metalness: 0.02 });
  const matPants = new THREE.MeshStandardMaterial({ color: pal.b, roughness: 0.65, metalness: 0.06 });
  const matShoe = new THREE.MeshStandardMaterial({ color: '#272c38', roughness: 0.36, metalness: 0.28 });
  const matSole = new THREE.MeshStandardMaterial({ color: '#586275', roughness: 0.7, metalness: 0.1 });
  const matSkin = new THREE.MeshStandardMaterial({ color: pal.s, roughness: 0.56, metalness: 0.02 });
  const matHair = new THREE.MeshStandardMaterial({ color: pal.h, roughness: 0.66, metalness: 0.08 });
  const matAccent = new THREE.MeshStandardMaterial({ color: pal.a, roughness: 0.42, metalness: 0.14, emissive: pal.a, emissiveIntensity: isPlayer ? 0.2 : 0.08 });

  const enableShadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };

  // ---------- 1. 骨盤・腰 ----------
  const hipY = 0.84;
  const pelvis = enableShadow(new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.155 : 0.16, 14, 10),
    matPants,
  ));
  pelvis.scale.set(1.12, 0.78, 0.78);
  pelvis.position.y = hipY;
  rig.add(pelvis);

  // ベルトライン
  const belt = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.17, 0.045, 16), matShoe));
  belt.scale.set(1.06, 1, 0.74);
  belt.position.y = hipY + 0.07;
  rig.add(belt);

  // ---------- 2. 2関節の脚（股関節 → 大腿 → 膝関節 → 下腿 → 足首・革靴） ----------
  const makeLeg = side => {
    const hip = new THREE.Group();
    hip.position.set(side * (isFemale ? 0.095 : 0.105), hipY, 0);

    // 大腿（太もも：上は太く膝に向かって自然に絞る）
    const thigh = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.068, 0.4, 12), matPants));
    thigh.position.y = -0.2;
    hip.add(thigh);

    // 膝関節ピボット（歩行時に後方へしっかり曲がる！）
    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);

    const kneeCap = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.067, 10, 8), matPants));
    knee.add(kneeCap);

    // 下腿（すね・ふくらはぎ）
    const shin = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.052, 0.37, 12), matPants));
    shin.position.y = -0.185;
    knee.add(shin);

    // 足首・立体革靴（つま先＆ソール）
    const foot = new THREE.Group();
    foot.position.set(0, -0.38, 0);
    knee.add(foot);
    const shoeMain = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.075, 0.25), matShoe));
    shoeMain.position.set(0, -0.02, 0.055);
    const shoeTip = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.057, 10, 8), matShoe));
    shoeTip.scale.set(1, 0.65, 1.15);
    shoeTip.position.set(0, -0.025, 0.165);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.26), matSole);
    sole.position.set(0, -0.055, 0.06);
    foot.add(shoeMain, shoeTip, sole);

    return { hip, knee, foot };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  rig.add(legL.hip, legR.hip);

  // ---------- 3. 上半身（ウエスト → 胸郭 → テーラードジャケット／コート → 肩） ----------
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = hipY + 0.06;
  rig.add(torsoGroup);

  const wScale = isFemale ? 0.9 : 1.04;
  // 解剖学的プロファイル胴体（くびれのあるウエストから自然な胸・肩へ）
  const bodyGeo = latheBody([
    [0.01, -0.04],
    [0.165 * wScale, -0.02],
    [0.145 * wScale, 0.14],
    [0.19 * wScale, 0.34],
    [0.21 * wScale, 0.48],
    [0.11, 0.56],
    [0.065, 0.58],
  ], 18);
  const chest = enableShadow(new THREE.Mesh(bodyGeo, matCoat));
  chest.scale.set(1.12, 1, 0.72);
  torsoGroup.add(chest);

  // コート／ジャケットの裾（腰から太もも上部を自然に覆う）
  const coatTailH = isLab ? 0.34 : 0.22;
  const coatTail = enableShadow(new THREE.Mesh(
    new THREE.CylinderGeometry(0.175 * wScale, 0.215 * wScale, coatTailH, 16, 1, false, Math.PI * 0.14, Math.PI * 1.72),
    matCoat,
  ));
  coatTail.scale.set(1.08, 1, 0.76);
  coatTail.position.y = -coatTailH * 0.42;
  torsoGroup.add(coatTail);

  // 内側のドレスシャツVネック＆ネクタイ／スカーフ／ランヤード
  const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.3, 0.06), matShirt);
  shirtV.position.set(0, 0.41, 0.125);
  torsoGroup.add(shirtV);

  // ジャケットの立体ラペル（左右の折り返し襟）
  for (const s of [-1, 1]) {
    const lapel = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.03), matCoatDark));
    lapel.position.set(s * 0.085, 0.41, 0.145);
    lapel.rotation.z = s * -0.18;
    lapel.rotation.y = s * -0.22;
    torsoGroup.add(lapel);
  }

  // アクセント（陳の赤いスカーフ／ヴォス・ケインのネクタイ＆襟／オカフォーのIDストラップ）
  if (look === 'chen' || look === 'daughter') {
    const scarf = enableShadow(new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.036, 8, 18), matAccent));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.55, 0.01);
    const tail = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.035), matAccent));
    tail.position.set(0.06, 0.42, 0.15);
    tail.rotation.z = -0.12;
    torsoGroup.add(scarf, tail);
  } else {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.26, 0.025), matAccent);
    tie.position.set(0, 0.39, 0.155);
    torsoGroup.add(tie);
  }

  // 自然な丸みのある左右の肩デルトイド
  const shX = isFemale ? 0.215 : 0.245;
  for (const s of [-1, 1]) {
    const deltoid = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), matCoat));
    deltoid.position.set(s * shX, 0.5, 0);
    torsoGroup.add(deltoid);
  }

  // ---------- 4. 2関節の腕（肩 → 上腕 → 肘関節 → 前腕 → 手首・手） ----------
  const makeArm = side => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shX + 0.02), 0.5, 0);
    // 腕が胴体から自然にわずかに開いて見える角度
    shoulder.rotation.z = side * 0.09;

    const upperArm = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.055, 0.28, 10), matCoat));
    upperArm.position.y = -0.14;
    shoulder.add(upperArm);

    // 肘関節ピボット（人間らしく前側へ軽く曲がる）
    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    elbow.rotation.x = -0.26;
    shoulder.add(elbow);

    const elbowJoint = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.053, 8, 8), matCoat));
    elbow.add(elbowJoint);

    const forearm = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.044, 0.25, 10), matCoat));
    forearm.position.y = -0.125;
    elbow.add(forearm);

    // 白いシャツのカフス＋肌色の手
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.043, 0.032, 10), matShirt);
    cuff.position.y = -0.25;
    const hand = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), matSkin));
    hand.scale.set(0.85, 1.15, 0.65);
    hand.position.set(0, -0.295, 0.01);
    elbow.add(cuff, hand);

    return { shoulder, elbow };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  torsoGroup.add(armL.shoulder, armR.shoulder);

  // ---------- 5. 首・人間比率の楕円頭部・顔テクスチャ・立体ヘアスタイル ----------
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.57;
  torsoGroup.add(headGroup);

  const neck = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.11, 12), matSkin));
  neck.position.y = 0.05;
  headGroup.add(neck);

  // 縦長の自然な卵型頭部（SphereGeometryのu=0.5が+Zを向くよう-90°回転）
  const faceMat = new THREE.MeshStandardMaterial({ map: makeFaceTexture(look, pal), roughness: 0.55, metalness: 0.02 });
  const head = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 14), faceMat));
  head.scale.set(0.92, 1.12, 0.98);
  head.rotation.y = -Math.PI / 2;
  head.position.y = 0.2;
  headGroup.add(head);

  // 耳（左右）
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), matSkin);
    ear.scale.set(0.55, 1.1, 0.8);
    ear.position.set(s * 0.122, 0.195, -0.01);
    headGroup.add(ear);
  }

  // 立体ヘアボリューム（頭頂・前髪・後頭部）
  const crown = enableShadow(new THREE.Mesh(
    new THREE.SphereGeometry(0.138, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    matHair,
  ));
  crown.scale.set(0.96, 1.1, 1.02);
  crown.position.set(0, 0.21, -0.01);
  headGroup.add(crown);

  if (pal.style === 'puff') {
    const puff = enableShadow(new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), matHair));
    puff.scale.set(1.05, 0.95, 1.0);
    puff.position.set(0, 0.36, -0.04);
    headGroup.add(puff);
  } else if (pal.style === 'long') {
    const back = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.145, 0.29, 14, 1, false, Math.PI * 0.22, Math.PI * 1.56), matHair));
    back.position.set(0, 0.09, -0.03);
    headGroup.add(back);
    for (const s of [-1, 1]) {
      const lock = enableShadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.14, 4, 8), matHair));
      lock.position.set(s * 0.115, 0.12, 0.02);
      headGroup.add(lock);
    }
  } else if (pal.style === 'bob') {
    const bob = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.18, 14, 1, false, Math.PI * 0.18, Math.PI * 1.64), matHair));
    bob.position.set(0, 0.14, -0.02);
    headGroup.add(bob);
  } else if (pal.style === 'bald') {
    crown.visible = false;
    const rim = enableShadow(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 6, 16, Math.PI * 1.35), matHair));
    rim.rotation.x = Math.PI / 2;
    rim.rotation.z = Math.PI * 0.82;
    rim.position.set(0, 0.21, -0.015);
    headGroup.add(rim);
  } else {
    // ショートヘア：自然な前髪の立ち上がり
    const fringe = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.09), matHair));
    fringe.position.set(0, 0.305, 0.06);
    fringe.rotation.x = 0.22;
    headGroup.add(fringe);
  }

  g.userData = {
    rig,
    torsoGroup,
    headGroup,
    legL,
    legR,
    armL,
    armR,
    halo,
    look,
    isPlayer,
    walkBlend: 0,
    walkPhase: Math.random() * Math.PI * 2,
  };
  return g;
}

// 2関節バイオメカニクス歩行＆待機モーション更新（prefers-reduced-motion でも歩行は止めない！）
export function animateHumanoid(charMesh, isMoving, dt, tSec, speedMul = 1.0) {
  const u = charMesh.userData;
  if (!u || !u.rig) return;

  u.walkBlend += ((isMoving ? 1 : 0) - u.walkBlend) * Math.min(1, dt * 13);
  const b = u.walkBlend;

  if (b > 0.01) {
    u.walkPhase += dt * 12.2 * speedMul;
    const ph = u.walkPhase;
    const s = Math.sin(ph);
    const c = Math.cos(ph);

    // 脚の股関節スイング（前方へ大きく踏み出し、後方へ蹴り出す）
    const hipL = s * 0.72 * b;
    const hipR = -s * 0.72 * b;
    u.legL.hip.rotation.x = hipL;
    u.legR.hip.rotation.x = hipR;

    // 膝関節の自然な後方屈曲（脚を前へ振り出す瞬間に膝が最大+1.05 rad曲がる）
    const kneeFlexL = Math.max(0, Math.cos(ph - 0.55)) * 1.05 * b;
    const kneeFlexR = Math.max(0, Math.cos(ph + Math.PI - 0.55)) * 1.05 * b;
    u.legL.knee.rotation.x = kneeFlexL;
    u.legR.knee.rotation.x = kneeFlexR;

    // 足首の軽い蹴り上げ
    u.legL.foot.rotation.x = -kneeFlexL * 0.35;
    u.legR.foot.rotation.x = -kneeFlexR * 0.35;

    // 腕の逆位相スイング＋肘の自然な屈曲（前に振る腕ほど肘が曲がる）
    u.armL.shoulder.rotation.x = -s * 0.68 * b;
    u.armR.shoulder.rotation.x = s * 0.68 * b;
    u.armL.elbow.rotation.x = (-0.28 - Math.max(0, -s) * 0.55) * b - 0.22 * (1 - b);
    u.armR.elbow.rotation.x = (-0.28 - Math.max(0, s) * 0.55) * b - 0.22 * (1 - b);

    // 上半身の歩行連動（自然な前傾・肩と骨盤の逆ひねり・歩調バウンド）
    u.rig.position.y = Math.abs(s) * 0.085 * b;
    u.rig.rotation.x = 0.11 * b;
    u.rig.rotation.z = c * 0.045 * b;
    u.torsoGroup.rotation.y = s * 0.15 * b;
    u.headGroup.rotation.y = -s * 0.09 * b;
  } else {
    // 待機モーション：自然な呼吸・わずかな体重移動・肘の自然な曲げ
    const breath = Math.sin(tSec * 2.1 + u.walkPhase);
    u.legL.hip.rotation.x *= 0.8;
    u.legR.hip.rotation.x *= 0.8;
    u.legL.knee.rotation.x *= 0.8;
    u.legR.knee.rotation.x *= 0.8;
    u.legL.foot.rotation.x *= 0.8;
    u.legR.foot.rotation.x *= 0.8;
    u.armL.shoulder.rotation.x *= 0.8;
    u.armR.shoulder.rotation.x *= 0.8;
    u.armL.elbow.rotation.x = -0.22;
    u.armR.elbow.rotation.x = -0.22;
    u.torsoGroup.rotation.y *= 0.82;
    u.headGroup.rotation.y *= 0.82;
    u.rig.rotation.x *= 0.82;
    u.rig.rotation.z *= 0.82;
    u.rig.position.y = breath * 0.012;
    u.torsoGroup.scale.y = 1 + breath * 0.012;
  }

  if (u.halo) {
    const hs = 1 + Math.sin(tSec * 3.1) * 0.06;
    u.halo.scale.set(hs, hs, 1);
  }
}
