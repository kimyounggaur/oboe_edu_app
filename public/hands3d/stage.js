// 오보에와 두 손을 그리는 3D 무대. 손은 한 벌을 두 번 쓰고 왼손은 좌우로 뒤집는다.
// 길이 단위는 미터. 악기의 좌표는 x = 연주자 왼쪽, y = 리드 쪽(0 은 벨 끝), z = 키가 있는 앞면 쪽이다. 정면에서는 이 좌표 그대로 보인다.
// 키는 손가락을 따라 내려가고 올라온다. 그 정도는 미리 계산한 곡선(rest.txt 의 curves)에 있다.
import * as THREE from './vendor/three.module.min.js';
import { OrbitControls } from './vendor/controls/OrbitControls.js';
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js';
import { buildHandMeshes, readHand, shapeSkin } from './hand.js';
import { createNailMaterial, createPlainMaterials, createSkinMaterial, createStudio, setShadowQuality } from './skin.js';
import { createBody, createRoom, setBodyQuality } from './body.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = t => t * t * (3 - 2 * t);

// ───────────────────────── 파일 읽기

const SIZES = { 'hand.txt': 785380, 'body.txt': 1068236, 'touch.txt': 97396, 'play.json': 32672, 'skin_color_2k.webp': 161128, 'skin_normal_2k.webp': 694282, 'skin_surface_2k.webp': 65458, 'nail_color.webp': 982, 'nail_normal.webp': 3934, 'rest.txt': 446840 }; // 첫 화면에 필요한 것. 나머지 운지(rest.txt)는 그 뒤에 받는다
const TOTAL = Object.values(SIZES).reduce((a, b) => a + b, 0);
let received = 0;
let report = () => {};

async function bytes(file) {
  const response = await fetch(new URL(`data/${file}`, import.meta.url));
  if (!response.ok) throw new Error(`${file} ${response.status}`);
  if (!response.body) { const all = new Uint8Array(await response.arrayBuffer()); received += SIZES[file] ?? 0; report(clamp(received / TOTAL)); return all; }
  const reader = response.body.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); size += value.length;
    if (file in SIZES) { received += value.length; report(clamp(received / TOTAL)); }
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const p of parts) { all.set(p, at); at += p.length; }
  return all;
}
/** base64 로 적은 gzip 파일을 푼다 */
async function unzip(file) {
  const text = new TextDecoder().decode(await bytes(file)).trim();
  const packed = Uint8Array.from(atob(text), c => c.charCodeAt(0));
  return new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
/** 앞에 머리말(JSON)이 붙은 묶음: take(이름, 형) 으로 꺼낸다 */
function open(buffer) {
  const n = new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n)));
  return { head, take: (name, Type) => new Type(buffer, 4 + n + head.at[name][0], head.at[name][1]) };
}
/** 칸마다 '앞 점과의 차이'로 적은 표(칸 x 점)를 되돌린다 */
function undo(steps, columns, Type) {
  const n = steps.length / columns;
  const out = new Type(steps.length);
  for (let c = 0; c < columns; c += 1) { let v = 0; for (let i = 0; i < n; i += 1) { v += steps[c * n + i]; out[i * columns + c] = v; } }
  return out;
}
/** 세모: 첫 꼭짓점은 앞 세모와의 차이, 나머지 둘은 첫 꼭짓점과의 차이 */
function undoFaces(steps) {
  const n = steps.length / 3;
  const out = new Uint16Array(steps.length);
  let a = 0;
  for (let i = 0; i < n; i += 1) { a = (a + steps[i]) & 65535; out[i * 3] = a; out[i * 3 + 1] = a + steps[n + i]; out[i * 3 + 2] = a + steps[2 * n + i]; }
  return out;
}
const plus = (a, b) => { const o = new Uint8Array(a.length); for (let i = 0; i < o.length; i += 1) o[i] = a[i] + b[i]; return o; };
/** WebAssembly 를 막아 둔 곳에서는 느리지만 같은 일을 하는 일반 스크립트로 바꾼다 */
async function unpacker() {
  try { await MeshoptDecoder.ready; return MeshoptDecoder; } catch { return (await import('./vendor/libs/meshopt_decoder_reference.js')).MeshoptDecoder; }
}
async function picture(file, color = false) {
  const url = URL.createObjectURL(new Blob([await bytes(file)], { type: 'image/webp' }));
  const image = new Image();
  image.src = url;
  await image.decode();
  const t = new THREE.Texture(image);
  t.flipY = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 6;
  t.needsUpdate = true;
  return t;
}

// ───────────────────────── 보는 자리

/** 보는 자리는 play.json 의 views 에 악기 좌표(mm)로 적혀 있다. at: 가운데, from: 카메라 쪽 방향, w/h: 화면에 담을 반너비·반높이, tilt: 악기를 세운 데서 리드를 연주자 쪽으로 눕힌 각도 */
const RIGHT = V(1, 0, 0);
const lean = (tilt = 0) => -(tilt * Math.PI) / 180;
const FOV = 20;
const LIGHT = V(-0.42, 0.5, 0.6).normalize();
const LIGHT_NEAR = 0.3;
const LIGHT_FAR = 2.0;
const LIGHT_SIZE = 0.16;
const MOVE = 0.45; // 한 운지에서 다음 운지까지 걸리는 시간(초)
const HURRY = 2.5; // 움직이는 중에 다른 음을 고르면 남은 길을 이만큼 빨리 간다
const HOLD = 0.4; // 악기를 받치거나 쉬는 엄지는 이만큼 눌려 있다
const SIDEWAYS = ['oct2', 'gsR', 'aTr']; // 검지의 옆면으로 누르는 키. 손끝이 하얘지지 않는다
const STEPS = [{ ratio: 2, map: 2048, shade: 'full' }, { ratio: 1.6, map: 2048, shade: 'light' }, { ratio: 1.25, map: 1024, shade: 'light' }, { ratio: 1, map: 1024, shade: 'light' }];

/** onMove: 움직이기 시작할 때 { from, to, time, settle }(초). settle 뒤에 새 음의 키가 모두 제자리에 이른다. onHurry: 뒤에 갈 음이 생겨 서두를 때 { to, settle }. onArrive: 다 옮겼을 때 */
export async function createStage(canvas, { onProgress, onNote, onWait, onMove, onHurry, onArrive, onOrbit, still = false } = {}) {
  report = onProgress ?? report; received = 0;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const [handFile, bodyFile, touchFile, playFile, color, normal, surface, nailColor, nailNormal] = await Promise.all([
    unzip('hand.txt'), unzip('body.txt'), unzip('touch.txt'), bytes('play.json'),
    picture('skin_color_2k.webp', true), picture('skin_normal_2k.webp'), picture('skin_surface_2k.webp'), picture('nail_color.webp', true), picture('nail_normal.webp'),
  ]);
  const handData = readHand(handFile, await unpacker());

  const scene = new THREE.Scene();
  const turn = new THREE.Euler();
  const world = new THREE.Group(); // 악기를 눕히는 각도를 여기에 준다
  world.rotation.x = lean();
  scene.add(world);
  scene.environment = createStudio(renderer);
  scene.environmentIntensity = 0.62;
  const sun = new THREE.DirectionalLight(0xfffaf4, 2.2);
  sun.castShadow = true;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.0005;
  sun.shadow.camera.near = LIGHT_NEAR;
  sun.shadow.camera.far = LIGHT_FAR;
  scene.add(sun, sun.target);
  const softness = V(0, 0, 0);

  // ── 본체, 음, 자세와 길, 눌린 살. 두 모양 사이의 길은 살이 본체를 뚫지 않게 미리 계산한 아홉 자세를 잇는다
  const read = ({ p, r, q }) => ({ p: V(...p), r: new THREE.Quaternion(...r), q: q.map(v => new THREE.Quaternion(...v)) });
  const play = JSON.parse(new TextDecoder().decode(playFile));
  const FIRST = play.order[0];
  const KEYS = Object.keys(play.finger);
  const kit = { body: null, look: null, pose: {}, path: {}, touch: { L: {}, R: {} }, skins: { L: [], R: [] } };
  {
    const file = open(bodyFile);
    const { lo, s, n, mats, keys, go } = file.head;
    kit.keys = keys;
    const q = undo(file.take('P', Uint16Array), 3, Uint16Array);
    const P = new Float32Array(n * 3);
    for (let i = 0; i < P.length; i += 1) P[i] = (lo[i % 3] + q[i] * s) * 0.001;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(undo(file.take('N', Uint16Array), 3, Int16Array), x => x / 2047), 3));
    const key = undo(file.take('K', Uint8Array), 1, Uint8Array);
    g.setAttribute('aKind', new THREE.BufferAttribute(Float32Array.from(undo(file.take('M', Uint8Array), 1, Uint8Array), (m, i) => m * 32 + key[i]), 1));
    g.setAttribute('aGive', new THREE.BufferAttribute(Float32Array.from(undo(file.take('W', Uint8Array), 1, Uint8Array), x => x / 255), 1));
    const open_ = new THREE.BufferAttribute(new Float32Array(n), 1); // 4바이트로 맞춰야 아이폰에서도 빠르다
    open_.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aOpen', open_);
    g.setIndex(new THREE.BufferAttribute(undoFaces(file.take('F', Uint16Array)), 1));
    kit.look = createBody(turn, softness, createRoom(renderer), { mats, keys, go });
    const mesh = new THREE.Mesh(g, kit.look.material);
    mesh.customDepthMaterial = kit.look.depth;
    mesh.castShadow = mesh.receiveShadow = true;
    world.add(mesh);
    kit.body = { mesh, open: open_, bare: undo(file.take('O', Uint8Array), 1, Uint8Array), by: new Map() }; // bare: 악기만 놓았을 때 트인 정도. by: 두 손이 가리는 몫을 뺀 값
    const touch = open(touchFile);
    for (const side of 'RL') { kit.pose[side] = play.poses[side].map(read); learnTouch(side, play.shapes[side][play.notes[FIRST][side]], touch); }
  }
  /** 모양마다: 눌린 살(점 번호와 이동), 살이 트인 정도, 그 손이 본체를 가리는 몫. 뒤의 둘은 비슷한 모양(before)과의 차이로 적혀 있다 */
  function learnTouch(side, shape, file, before) {
    const steps = file.take(`${side}_${shape}_i`, Uint16Array);
    const n = steps.length;
    const i = undo(steps, 1, Uint16Array);
    const packed = file.take(`${side}_${shape}_v`, Int8Array);
    const v = new Int8Array(n * 4);
    for (let k = 0; k < n; k += 1) for (let c = 0; c < 3; c += 1) v[k * 4 + c] = packed[c * n + k];
    const open7 = file.take(`${side}_${shape}_o`, Uint8Array);
    const hide = file.take(`${side}_${shape}_b`, Uint8Array);
    const key = file.take(`${side}_${shape}_k`, Uint8Array); // 그 살이 닿은 키(0 은 나무나 받침)
    kit.touch[side][shape] = { i, v, key, open7: before ? plus(open7, before.open7) : open7, hide: before ? plus(hide, before.hide) : hide };
  }
  /** 운지마다 본체가 트인 정도. 두 손은 서로 떨어져 있어 가리는 몫을 따로 재서 빼도 함께 잰 것과 같다 */
  function shadeOf(note) {
    const { L, R } = play.notes[note]; const { bare, by } = kit.body; const key = `${L}:${R}`;
    if (!by.has(key)) { const l = kit.touch.L[play.shapes.L[L]].hide; const r = kit.touch.R[play.shapes.R[R]].hide; by.set(key, bare.map((x, i) => Math.max(0, x - l[i] - r[i]))); }
    return by.get(key);
  }
  function shadeBody(a, b, t) {
    const o = kit.body.open; const A = shadeOf(a); const B = shadeOf(b); const O = o.array;
    for (let i = 0; i < O.length; i += 1) O[i] = (A[i] * (1 - t) + B[i] * t) / 127;
    o.needsUpdate = true;
  }
  // ── 손: 같은 손을 두 번 만들고 왼손은 좌우로 뒤집는다
  const boneAt = name => handData.bones.findIndex(b => b.name === name);
  const FORE = boneAt('forearm');
  const WRIST = boneAt('wrist');
  const JOINTS = play.joints.map(boneAt);
  const N = JOINTS.length;
  const WRIST_J = play.joints.indexOf('wrist');
  function buildHand(side) {
    const root = new THREE.Group();
    root.scale.x = side === 'L' ? -1 : 1;
    world.add(root);
    const press = new Float32Array(5); // 엄지부터 새끼까지 손끝이 눌린 정도
    const skin = createSkinMaterial({ color, normal, surface }, press, softness);
    const nail = createNailMaterial({ color: nailColor, normal: nailNormal }, press, softness);
    const { group, bones, skeleton, meshes } = buildHandMeshes(handData, { skin, nail });
    root.add(group);
    const hand = { side, press, skin, nail, bones, skeleton, wristAt: bones[WRIST].position.clone(), meshes, shells: [] };
    for (const mesh of meshes) {
      const isNail = mesh.name === 'nail';
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.renderOrder = isNail ? 2 : 3;
      // 비치는 손: 깊이만 먼저 그려 겉면 한 겹만 비치게 한다
      const shell = new THREE.SkinnedMesh(mesh.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, side: isNail ? THREE.DoubleSide : THREE.FrontSide }));
      shell.bind(skeleton, mesh.bindMatrix);
      shell.material.transparent = true;
      shell.renderOrder = 1;
      shell.frustumCulled = false;
      shell.visible = false;
      group.add(shell);
      hand.shells.push(shell);
    }
    return hand;
  }
  const hands = { R: buildHand('R'), L: buildHand('L') };

  // ── 자세를 손에 입힌다
  const now = { p: V(0, 0, 0), r: new THREE.Quaternion(), q: Array.from({ length: N }, () => new THREE.Quaternion()) };
  const back = new THREE.Quaternion();
  const reach = V(0, 0, 0);
  function wear(hand, pose) {
    for (let i = 0; i < N; i += 1) hand.bones[JOINTS[i]].quaternion.copy(pose.q[i]);
    const fore = hand.bones[FORE];
    fore.quaternion.copy(pose.r).multiply(back.copy(pose.q[WRIST_J]).invert());
    fore.position.copy(pose.p).sub(reach.copy(hand.wristAt).applyQuaternion(fore.quaternion));
  }
  function along(frames, t, reverse) {
    const x = (reverse ? 1 - t : t) * (frames.length - 1);
    const i = Math.min(frames.length - 2, Math.floor(x));
    const u = x - i; const a = frames[i]; const b = frames[i + 1];
    now.p.lerpVectors(a.p, b.p, u); now.r.slerpQuaternions(a.r, b.r, u);
    for (let k = 0; k < N; k += 1) now.q[k].slerpQuaternions(a.q[k], b.q[k], u);
    return now;
  }

  // ── 피부: 모양마다 한 번만 계산해 둔다
  const inverse = hands.R.skeleton.boneInverses;
  const inHand = new THREE.Matrix4();
  function skinOf(side, k) {
    const hand = hands[side];
    const skins = kit.skins[side];
    if (skins[k]) return skins[k];
    const shape = play.shapes[side][k];
    const { w, s } = play.poses[side][k];
    const { i, v, key, open7 } = kit.touch[side][shape];
    const was = hand.bones.map(b => [b.position.clone(), b.quaternion.clone()]);
    wear(hand, kit.pose[side][k]);
    const whole = b => { hand.bones[b].updateMatrix(); const { parent } = handData.bones[b]; return parent < 0 ? hand.bones[b].matrix.clone() : whole(parent).multiply(hand.bones[b].matrix); };
    const model = new Float32Array(hand.bones.length * 12);
    for (let b = 0; b < hand.bones.length; b += 1) { const e = inHand.multiplyMatrices(whole(b), inverse[b]).elements; for (let r = 0; r < 3; r += 1) for (let c = 0; c < 4; c += 1) model[b * 12 + r * 4 + c] = e[c * 4 + r]; }
    const plain = shapeSkin(handData, model, w, { i: [], v: [], s: 0 });
    const full = i.length ? shapeSkin(handData, model, w, { i, v, s }) : plain;
    const by = new Uint8Array(handData.parts.skin.n); i.forEach((at, a) => { by[at] = key[a]; });
    const ids = []; const dP = []; const dN = []; const dK = []; // 눌려서 달라지는 점만 따로 둔다. 닿은 키마다 따로 사라지고 생긴다
    if (full !== plain) for (let a = 0; a < plain.skin.P.length; a += 3) {
      const p = [0, 1, 2].map(c => full.skin.P[a + c] - plain.skin.P[a + c]); const q = [0, 1, 2].map(c => full.skin.N[a + c] - plain.skin.N[a + c]);
      if (Math.hypot(...p) > 1e-6 || Math.hypot(...q) > 0.004) { ids.push(a); dP.push(...p); dN.push(...q); dK.push(by[a / 3]); }
    }
    skins[k] = { skin: plain.skin, nail: plain.nail, open: open7.map(x => x * 2), dent: { ids: Uint32Array.from(ids), P: Float32Array.from(dP), N: Float32Array.from(dN), key: Uint8Array.from(dK) } };
    hand.bones.forEach((b, n) => { b.position.copy(was[n][0]); b.quaternion.copy(was[n][1]); });
    return skins[k];
  }

  /** 두 모양 사이 s(0..1)의 피부를 메시에 써넣는다. ga, gb: 앞뒤 모양의 눌린 살이 닿은 키마다 남아 있는 정도 */
  function dress(hand, a, b, s, ga, gb) {
    const r = 1 - s;
    ['skin', 'nail'].forEach((name, k) => {
      const { position, normal, aSkin } = hand.meshes[k].geometry.attributes;
      const P = position.array; const N = normal.array; const A = a[name]; const B = b[name];
      if (a === b || s >= 1) { P.set(B.P); N.set(B.N); } else for (let i = 0; i < P.length; i += 1) { P[i] = A.P[i] * r + B.P[i] * s; N[i] = A.N[i] * r + B.N[i] * s; }
      if (name === 'skin') {
        for (const [{ dent }, gate] of a === b ? [[b, gb]] : [[a, ga], [b, gb]]) dent.ids.forEach((at, i) => { const g = gate[dent.key[i]]; if (g > 0) for (let c = 0; c < 3; c += 1) { P[at + c] += dent.P[i * 3 + c] * g; N[at + c] += dent.N[i * 3 + c] * g; } });
        const L = aSkin.array;
        for (let i = 0; i < a.open.length; i += 1) L[i * 4] = a.open[i] * r + b.open[i] * s;
        aSkin.needsUpdate = true;
      }
      position.needsUpdate = true; normal.needsUpdate = true;
    });
  }

  // ── 나머지 손 모양의 눌림·그늘·길을 읽는다
  function learn(buffer) {
    const file = open(buffer);
    const { order } = file.head;
    for (const side of 'RL') for (const [shape, before] of order[side]) learnTouch(side, shape, file, kit.touch[side][before]);
    readRoads(file);
  }
  function readRoads(file) {
    const { paths, curves, frames, unit, step } = file.head;
    const roads = { count: paths.length, frames, unit: unit * step, small: step / 32767, lo: file.take('paths_lo', Uint8Array), hi: file.take('paths_hi', Uint8Array), curves: file.take('curves', Uint8Array) };
    let row = 0; // 곡선은 길마다 바뀌는 키의 수만큼 이어져 있다
    paths.forEach((key, at) => { kit.path[key] = { at, roads, curves: Object.fromEntries(curves[at].map(k => [kit.keys[k], row++])) }; });
  }
  /** 두 모양 사이의 길을 처음 쓸 때 푼다: 두 끝을 부드럽게 이은 것에, 살이 악기를 뚫지 않게 비켜 준 만큼(적어 둔 차이)을 더한다 */
  function road(side, a, b) {
    const key = `${side}:${a}-${b}`; const it = kit.path[key]; if (it.poses) return it;
    const { count, frames, unit, small, lo, hi, curves } = it.roads; const width = 7 + N * 4; const inner = frames - 2;
    const off = new Float32Array(width * inner);
    for (let k = 0; k < width; k += 1) { let v = 0; const from = (k * count + it.at) * inner; for (let f = 0; f < inner; f += 1) { v += ((hi[from + f] << 8) | lo[from + f]) << 16 >> 16; off[f * width + k] = v; } }
    const A = kit.pose[side][a]; const B = kit.pose[side][b];
    const turned = (qa, qb, g, o) => { const sign = qa.dot(qb) < 0 ? -1 : 1; const q = new THREE.Quaternion(qa.x * (1 - g) + qb.x * g * sign, qa.y * (1 - g) + qb.y * g * sign, qa.z * (1 - g) + qb.z * g * sign, qa.w * (1 - g) + qb.w * g * sign).normalize(); q.set(q.x + off[o] * small, q.y + off[o + 1] * small, q.z + off[o + 2] * small, q.w + off[o + 3] * small); return q.normalize(); };
    it.poses = Array.from({ length: frames }, (_, f) => {
      if (f === 0) return A; if (f === frames - 1) return B;
      const g = ease(f / (frames - 1)); const o = (f - 1) * width;
      return { p: A.p.clone().lerp(B.p, g).add(V(off[o] * unit, off[o + 1] * unit, off[o + 2] * unit)), r: turned(A.r, B.r, g, o + 3), q: A.q.map((q, j) => turned(q, B.q[j], g, o + 7 + j * 4)) };
    });
    for (const [name, line] of Object.entries(it.curves)) { const c = new Float32Array(33); let v = 0; for (let i = 0; i < 33; i += 1) { v = (v + curves[line * 33 + i]) & 255; c[i] = v / 255; } it.curves[name] = c; }
    return it;
  }
  /** 나머지 손 모양은 첫 모습을 그린 뒤에 받는다. 받지 못하면 다시 부를 수 있다 */
  let more = null;
  function learnRest() {
    if (state.whole) return Promise.resolve();
    more ??= unzip('rest.txt').then(buffer => { learn(buffer); state.whole = true; if (state.wait) setNote(state.wait); ahead(); }).finally(() => { more = null; });
    return more;
  }
  // ── 상태와 움직임
  // note: 고른 운지, at: 지금 손이 있는 운지
  const state = { note: null, at: null, ghost: false, view: 'front', move: null, next: null, fly: null, wait: null, whole: false, speed: 1 };
  const onOf = (note, side) => play.notes[note].on.filter(k => play.side[k] === side);
  const curveAt = (c, s) => { const x = s * (c.length - 1); const i = Math.min(c.length - 2, Math.floor(x)); return c[i] + (c[i + 1] - c[i]) * (x - i); };
  /** 한 손이 두 모양 사이 s 에 있을 때: 키마다 눌린 정도와, 앞뒤 모양의 눌린 살이 남는 정도 */
  function between(side, a, b, A, B, s) {
    const all = new Float32Array(kit.keys.length); const ga = new Float32Array(kit.keys.length).fill(1 - s); const gb = new Float32Array(kit.keys.length).fill(s); // 계속 누르는 키는 두 모양을 섞는다
    if (a === b) { for (const k of B) all[kit.keys.indexOf(k)] = 1; gb.fill(1); return { all, ga, gb }; }
    const turn_ = a > b; const { curves } = road(side, Math.min(a, b), Math.max(a, b));
    for (const k of new Set([...A, ...B])) {
      const n = kit.keys.indexOf(k); const c = curves[k];
      if (c) { const t = curveAt(c, turn_ ? 1 - s : s); all[n] = t; ga[n] = A.includes(k) ? t : 0; gb[n] = B.includes(k) ? t : 0; } else all[n] = 1;
    }
    if (curves['']) { const t = curveAt(curves[''], turn_ ? 1 - s : s); const up = curves[''][curves[''].length - 1] === 1; const rests = turn_ ? !up : up; ga[0] = rests ? 0 : t; gb[0] = rests ? t : 0; } // 왼엄지가 나무에서 옥타브 키로 옮겨 갈 때
    return { all, ga, gb };
  }
  const advance = u => { const { from, to } = state.move; mix(from, to, ease(clamp(u)), u >= 1 || from === to); };
  /** 두 손을 두 운지 사이 s 자리에 놓고, 키를 그만큼 누른다. full: 모양이 바뀌지 않는 손의 피부도 다시 쓴다 */
  function mix(from, to, s, full) {
    const down = new Float32Array(kit.keys.length);
    for (const side of 'RL') {
      const a = play.notes[from][side]; const b = play.notes[to][side]; const hand = hands[side]; const same = a === b;
      const m = between(side, a, b, onOf(from, side), onOf(to, side), s);
      if (same) wear(hand, kit.pose[side][b]); else wear(hand, along(road(side, Math.min(a, b), Math.max(a, b)).poses, s, a > b));
      if (!same || full) dress(hand, skinOf(side, a), skinOf(side, b), same ? 1 : s, m.ga, m.gb);
      hand.press.fill(0); hand.press[0] = HOLD;
      for (const k of KEYS) if (play.side[k] === side) { const t = m.all[kit.keys.indexOf(k)]; const f = play.finger[k]; down[kit.keys.indexOf(k)] = t; if (!SIDEWAYS.includes(k)) hand.press[f] = Math.max(hand.press[f], t * 0.75); }
    }
    shadeBody(from, to, s);
    for (const k of KEYS) kit.look.press(k, down[kit.keys.indexOf(k)]);
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 새 음이 되는 때: 달라지는 키가 모두 반 넘게 옮겨진 때를 움직임의 몇 분의 몇인지로 돌려준다 */
  function settleOf(from, to) {
    const open_ = play.notes[to].half;
    let last = play.notes[from].half === open_ ? 0 : open_ ? 0.5 : 0.85; // 반 구멍은 검지를 굴리는 중간에 열리고, 다 덮이는 것은 거의 끝이다
    for (const side of 'RL') {
      const a = play.notes[from][side]; const b = play.notes[to][side]; if (a === b) continue;
      const A = onOf(from, side); const B = onOf(to, side); const { curves } = road(side, Math.min(a, b), Math.max(a, b)); const turn_ = a > b;
      for (const k of new Set([...A, ...B])) {
        const c = curves[k]; if (!c || A.includes(k) === B.includes(k)) continue;
        const end = B.includes(k) ? 1 : 0;
        for (let i = 32; i >= 0; i -= 1) if (Math.abs(curveAt(c, turn_ ? 1 - i / 32 : i / 32) - end) > 0.5) { last = Math.max(last, Math.min(1, (i + 1) / 32)); break; }
      }
    }
    return 0.5 - Math.sin(Math.asin(1 - 2 * last) / 3); // ease 를 거꾸로 푼다
  }
  function leg() {
    const from = state.at; const to = state.note; const time = MOVE / state.speed;
    mix(from, to, 0, false); last = 0; // 처음 쓰는 손 모양의 셈을 먼저 마친 뒤에 시계를 돌린다. 그래야 움직임의 앞부분이 건너뛰지 않는다
    state.move = { from, to, u: 0, time }; onMove?.({ from, to, time, settle: settleOf(from, to) * time });
  }
  function arrive() {
    state.at = state.move.to; state.move = null; glow.left = GLOW;
    const { next } = state; state.next = null;
    if (next && next !== state.note) setNote(next); else onArrive?.(state.at);
  }
  /** 움직이는 중에 다른 운지를 고르면, 지금 움직임을 마친 뒤 이어서 간다. from: 그 음의 손에서 다시 온다 */
  function setNote(note, { instant = false, from = null } = {}) {
    if (note !== FIRST && !state.whole) { state.wait = note; onWait?.(note); return; } // 아직 받는 중이면 다 받은 뒤에 간다
    state.wait = null;
    if (from && from !== note) { state.move = null; state.next = null; state.at = state.note = from; mix(from, from, 1, true); }
    if (state.move && !instant) { // 뒤에 갈 음이 생기면 지금 움직임을 서두른다
      const { from: a, to, u, time } = state.move; const left = settleOf(a, to) - u;
      if (!state.next && note !== to && left > 0) onHurry?.({ to, settle: (left * time) / HURRY });
      state.next = note; return;
    }
    if (note === state.note && !instant) return;
    const jump = instant || calm || !state.at;
    state.note = note; state.next = null; state.move = null;
    if (jump) { const was = state.at; state.at = note; mix(note, note, 1, true); if (was && !instant) onMove?.({ from: was, to: note, time: 0, settle: 0 }); glow.left = GLOW; onArrive?.(note); } else leg();
    onNote?.(note);
    wake();
  }
  /** 움직임의 빠르기: 1 보통, 0.225 천천히 */
  function setSpeed(speed) { state.speed = speed; }
  // 앞 음에서 달라진 키의 주황색. 다 옮긴 뒤 GLOW 초가 지나면 FADE 초에 걸쳐 사라진다
  const glow = { keys: [], left: 0 };
  const GLOW = 2.4; const FADE = 0.6;
  /** keys: 달라진 키들. keep: 사라지지 않게 둔다 */
  function setChanged(keys, { keep = false } = {}) { glow.keys = keys; glow.left = keep ? Infinity : GLOW; kit.look.mark(keys, 1); wake(); }
  function stepGlow(dt) {
    if (!glow.keys.length || glow.left === Infinity) return false;
    glow.left -= dt; kit.look.mark(glow.keys, clamp((glow.left + FADE) / FADE));
    if (glow.left <= -FADE) glow.keys = [];
    return true;
  }

  // ── 카메라
  const size = { w: 1, h: 1 };
  const shift = { x: 0, y: 0 };
  /** 그림을 오른쪽(x)과 아래(y)로 몇 화소 옮긴다 */
  function setShift(x, y) { if (shift.x === x && shift.y === y) return; shift.x = x; shift.y = y; resize(); }
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.02, 6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.rotateSpeed = 0.9;
  controls.minDistance = 0.1;
  controls.maxDistance = 2.4;
  const goal = { view: null };
  function frameFor(name) {
    const { at, from: dir, w, h, tilt = 0 } = play.views[name];
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const stand = p => V(...p).applyAxisAngle(RIGHT, lean(tilt));
    return { at: stand(at).multiplyScalar(0.001), dir: stand(dir).normalize(), tilt: lean(tilt), far: Math.max((h * 0.001) / tan, (w * 0.001) / (tan * camera.aspect)) };
  }
  function place(f) { world.rotation.x = f.tilt; controls.target.copy(f.at); camera.position.copy(f.at).addScaledVector(f.dir, f.far); controls.update(); }
  function flyTo(f, instant) {
    if (instant || calm) { place(f); state.fly = null; wake(); return; }
    const d = camera.position.clone().sub(controls.target);
    const far = d.length();
    state.fly = { a: { at: controls.target.clone(), dir: d.divideScalar(far), far, tilt: world.rotation.x }, b: f, u: 0 };
    state.fly.angle = state.fly.a.dir.angleTo(f.dir);
    state.fly.length = 0.7 + 0.25 * state.fly.angle / Math.PI;
    wake();
  }
  const twist = new THREE.Spherical();
  function stepFly(dt) {
    const f = state.fly;
    f.u = Math.min(1, f.u + dt / f.length);
    const t = ease(f.u);
    controls.target.lerpVectors(f.a.at, f.b.at, t);
    world.rotation.x = f.a.tilt + (f.b.tilt - f.a.tilt) * t;
    const A = new THREE.Spherical().setFromVector3(f.a.dir); // 위아래가 뒤집히지 않게 각도로 돈다
    const B = new THREE.Spherical().setFromVector3(f.b.dir);
    let by = B.theta - A.theta;
    if (by > Math.PI) by -= 2 * Math.PI; else if (by < -Math.PI) by += 2 * Math.PI;
    twist.set(1, A.phi + (B.phi - A.phi) * t, A.theta + by * t);
    const far = Math.exp(Math.log(f.a.far) * (1 - t) + Math.log(f.b.far) * t) * (1 + 0.12 * Math.sin(Math.PI * t) * f.angle / Math.PI);
    camera.position.setFromSpherical(twist).multiplyScalar(far).add(controls.target);
    if (f.u >= 1) state.fly = null;
  }
  function setView(name, { instant = false } = {}) { state.view = goal.view = name; flyTo(frameFor(name), instant); }

  function zoomBy(factor) {
    goal.view = null;
    state.fly = null;
    const d = camera.position.clone().sub(controls.target);
    d.setLength(clamp(d.length() * factor, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(d);
    controls.update();
    wake();
  }

  function setGhost(on) {
    state.ghost = on;
    for (const hand of Object.values(hands)) {
      hand.skin.userData.ghost.value = on ? 1 : 0;
      hand.nail.transparent = on; hand.nail.opacity = on ? 0.4 : 1; hand.nail.needsUpdate = true;
      for (const m of hand.meshes) m.castShadow = !on;
      for (const s of hand.shells) s.visible = on;
    }
    wake();
  }

  // ── 그리기: 움직일 때만 그린다
  const quality = { step: 0, slow: 0, count: 0 };
  const spin = new THREE.Matrix4();
  const away = V(0, 0, 0);
  function useStep(i, moving = true) {
    const s = STEPS[i];
    const ratio = Math.min(globalThis.devicePixelRatio || 1, moving ? s.ratio : 2);
    if (Math.abs(renderer.getPixelRatio() - ratio) > 0.01) renderer.setPixelRatio(ratio);
    if (sun.shadow.mapSize.x !== s.map) { sun.shadow.mapSize.setScalar(s.map); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  }
  function draw() {
    camera.updateMatrixWorld();
    const far = camera.position.distanceTo(controls.target);
    const cover = clamp(far * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * Math.max(1, camera.aspect) * 1.35, 0.09, 0.3);
    const c = sun.shadow.camera;
    if (Math.abs(c.right - cover) > cover * 0.02) { c.left = c.bottom = -cover; c.right = c.top = cover; c.updateProjectionMatrix(); }
    softness.set(((LIGHT_FAR - LIGHT_NEAR) * LIGHT_SIZE) / (cover * 2), 0.0006 * 0.36 / cover, 0.009 * 0.36 / cover);
    sun.target.position.copy(controls.target);
    sun.position.copy(controls.target).addScaledVector(away.copy(LIGHT).applyQuaternion(camera.quaternion), 1.12);
    turn.setFromRotationMatrix(spin.makeRotationFromQuaternion(camera.quaternion).transpose());
    scene.environmentRotation.copy(turn);
    renderer.shadowMap.needsUpdate = true;
    scene.updateMatrixWorld();
    for (const h of Object.values(hands)) for (const m of h.meshes) m.skeleton.update();
    renderer.render(scene, camera);
  }
  let frame = 0;
  let last = 0;
  let rest = 0;
  function loop(time) {
    frame = 0;
    const dt = last ? Math.min(0.5, (time - last) / 1000) : 1 / 60; // 느린 기기에서도 움직임이 소리와 같은 시각에 끝나게 지난 시간을 그대로 쓴다
    if (last && !still) { // 느린 기기에서는 단계를 낮춘다
      quality.slow += time - last; quality.count += 1;
      if (quality.count >= 24) { if (quality.slow / quality.count > 36 && quality.step < STEPS.length - 1) { quality.step += 1; for (const h of Object.values(hands)) { setShadowQuality(h.skin, STEPS[quality.step].shade); setShadowQuality(h.nail, STEPS[quality.step].shade); } setBodyQuality(kit.look.material, STEPS[quality.step].shade); } quality.slow = quality.count = 0; }
    }
    last = time;
    let busy = false;
    if (state.move) {
      state.move.u = Math.min(1, state.move.u + (dt * (state.next ? HURRY : 1)) / state.move.time);
      advance(state.move.u);
      if (state.move.u >= 1) arrive();
      busy = true;
    } else if (stepGlow(dt)) busy = true;
    if (state.fly) { stepFly(dt); controls.update(); busy = true; } else if (controls.update()) busy = true;
    useStep(quality.step, busy || quality.step === 0);
    draw();
    if (busy) { rest = 0; frame ||= requestAnimationFrame(loop); } else {
      last = 0; quality.slow = quality.count = 0;
      if (quality.step > 0 && !rest) rest = setTimeout(() => { rest = 0; if (!frame) { useStep(quality.step, false); draw(); } }, 160); // 멈추면 한 번 더 또렷하게
    }
  }
  function wake() { if (rest) { clearTimeout(rest); rest = 0; } if (!frame) frame = requestAnimationFrame(loop); }
  controls.addEventListener('change', wake);
  controls.addEventListener('start', () => { onOrbit?.(); state.fly = null; goal.view = null; wake(); });

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect(); if (box.width < 2 || box.height < 2) return; // 숨겨진 동안에는 앞의 크기를 지킨다
    size.w = Math.max(1, box.width); size.h = Math.max(1, box.height);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.setViewOffset(size.w, size.h, -shift.x, -shift.y, size.w, size.h); // 단추가 가리는 만큼 그림을 비킨다
    if (goal.view) { const f = frameFor(goal.view); if (state.fly) state.fly.b = f; else place(f); } // 자리를 옮기는 가운데 화면 크기가 바뀌면 새 크기에 맞는 자리로 간다
    wake();
  }
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas.parentElement);

  // 피부 셰이더를 받지 못하는 기기에서는 기본 재질로 그린다
  renderer.debug.onShaderError = () => {
    if (state.plain) return;
    state.plain = true;
    const plain = createPlainMaterials({ color, normal, surface, nailColor });
    for (const h of Object.values(hands)) for (const m of h.meshes) m.material = m.name === 'nail' ? plain.nail : plain.skin;
    kit.body.mesh.material = new THREE.MeshStandardMaterial({ color: 0x3a3a3c, roughness: 0.4, metalness: 0.3 }); kit.body.mesh.customDepthMaterial = undefined;
    wake();
  };
  canvas.addEventListener('webglcontextrestored', wake);

  /** 쉬는 틈에 나머지 손 모양을 계산해 둔다 */
  function ahead() {
    const todo = [...'RL'].flatMap(side => play.shapes[side].map((_, k) => [side, k]));
    const later = globalThis.requestIdleCallback ?? (f => setTimeout(f, 120));
    const one = () => { if (state.move || state.fly) { setTimeout(() => later(one), 200); return; } const job = todo.shift(); if (!job) return; skinOf(...job); later(one); };
    later(one);
  }

  /** 검사할 때만 쓴다: 한 손을 두 운지 사이 s(0..1) 자리에 놓고, 그때 키가 눌린 정도를 돌려준다 */
  function put(side, from, to, s) {
    const a = play.notes[from][side]; const b = play.notes[to][side]; const same = a === b; const m = between(side, a, b, onOf(from, side), onOf(to, side), same ? 1 : s);
    if (same) wear(hands[side], kit.pose[side][a]); else wear(hands[side], along(road(side, Math.min(a, b), Math.max(a, b)).poses, s, a > b));
    dress(hands[side], skinOf(side, a), skinOf(side, b), same ? 1 : s, m.ga, m.gb);
    const down = Object.fromEntries(KEYS.filter(k => play.side[k] === side).map(k => [k, m.all[kit.keys.indexOf(k)]]));
    for (const k in down) kit.look.press(k, down[k]);
    return down;
  }

  /** 화면에서 뗄 때 */
  function dispose() { cancelAnimationFrame(frame); frame = -1; clearTimeout(rest); watcher.disconnect(); controls.dispose(); renderer.dispose(); }

  resize();
  return { state, renderer, camera, controls, setNote, setView, setGhost, zoomBy, setSpeed, setChanged, setShift, learnRest, settleOf, dispose, draw, wake, play, hands, world, body: kit.body, poke: advance, mix, put, lit: () => Object.fromEntries(KEYS.map(k => [k, kit.look.on(k)])), warm: () => KEYS.filter(k => kit.look.warm(k) > 0) };
}
