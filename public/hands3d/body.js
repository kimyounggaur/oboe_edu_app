// 오보에 본체 재질. 검은 나무, 은색 키, 패드, 코르크, 리드를 재질 하나로 그린다.
// 정점마다 재질과 키의 번호(aKind = 재질 x 32 + 키), 눌림의 몫(aGive, 키 쪽 1 ~ 축 쪽 0), 트인 정도(aOpen)를 받는다.
// uOn 은 키마다 눌린 정도(0~1)다. 눌린 만큼 uGo 쪽으로 내려가고 청록색이 된다.
import * as THREE from './vendor/three.module.min.js';
import { SOFT_SHADOW, replaceOrThrow, setShadowQuality, withSoftShadow } from './skin.js';

// 가리는 것을 몇 점으로 찾다가 놓친 화소가 흰 점으로 남지 않게, 여유가 있는 기기에서는 놓쳐도 좁게 한 번 더 잰다
const STEADY_SHADOW = replaceOrThrow(
  replaceOrThrow(SOFT_SHADOW, 'if (hits < .5) return 1.;', '\n#if SHADOW_TAPS < 20\n  if (hits < .5) return 1.;\n#endif\n'),
  'clamp((c.z - block / hits) * uShadow.x, uShadow.y, uShadow.z)',
  '(hits < .5 ? uShadow.y : clamp((c.z - block / hits) * uShadow.x, uShadow.y, uShadow.z))',
);

/** 재질마다: 색(선형)과 거칠기 / 금속, 투명 칠, 주변 빛, 스스로 내는 빛 */
const LOOK = {
  wood: [[0.0150, 0.0122, 0.0108, 0.46], [0, 0.16, 0.62, 0]],
  metal: [[0.90, 0.895, 0.88, 0.16], [1, 0, 1.0, 0]],
  pad: [[0.50, 0.42, 0.32, 0.85], [0, 0, 0.6, 0]],
  cork: [[0.36, 0.20, 0.13, 0.9], [0, 0, 0.6, 0]],
  hole: [[0.004, 0.004, 0.004, 0.9], [0, 0, 0.25, 0]],
  thread: [[0.20, 0.022, 0.03, 0.7], [0, 0, 0.6, 0]],
  cane: [[0.62, 0.46, 0.20, 0.5], [0, 0.1, 0.7, 0]],
  steel: [[0.10, 0.17, 0.30, 0.3], [1, 0, 0.8, 0]],
  screw: [[0.50, 0.49, 0.48, 0.34], [1, 0, 0.8, 0]],
};
const MARK = 'vec3( .02, .60, .58 )'; // 누른 키의 색
const BEAT = 'vec3( .86, .33, .02 )'; // 앞 음에서 달라진 키의 색. 뗀 키에도 옅게 남아 어느 키인지 보인다

const VERTEX = /* glsl */`
attribute float aOpen; attribute float aKind; attribute float aGive;
uniform vec4 uTone[ MATS ]; uniform vec4 uKind[ MATS ]; uniform float uOn[ KEYS ]; uniform vec3 uGo[ KEYS ]; uniform float uWarm[ KEYS ];
varying float vOpen; varying vec4 vTone; varying vec4 vKind;
void main() {
  int kind = int( aKind + .5 ); int mat = kind / 32; float on = uOn[ kind - mat * 32 ];
  vOpen = aOpen; vTone = uTone[ mat ]; vKind = uKind[ mat ];
  float beat = uWarm[ kind - mat * 32 ]; on = max( on, beat * .85 );
  vTone = mix( vTone, vec4( mix( ${MARK}, ${BEAT}, beat ), .5 ), on ); vKind = mix( vKind, vec4( 0., .12, .42, .10 ), on );
`;
const DOWN = '#include <begin_vertex>\n  { int k = int( aKind + .5 ); k -= ( k / 32 ) * 32; transformed += uGo[ k ] * ( uOn[ k ] * aGive ); }';

export function createBody(turn, softness, room, { mats, keys, go }) {
  const on = new Float32Array(keys.length);
  const down = go.map(v => new THREE.Vector3(...v).multiplyScalar(0.001));
  const warm = new Float32Array(keys.length);
  const m = new THREE.MeshPhysicalMaterial({ name: 'Body', clearcoat: 1, clearcoatRoughness: 0.2, envMap: room, envMapIntensity: 1 });
  m.envMapRotation = turn;
  setBodyQuality(m, 'full');
  Object.assign(m.defines, { MATS: mats.length, KEYS: keys.length });
  const vec4s = at => mats.map(name => new THREE.Vector4(...LOOK[name][at]));
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uShadow: { value: softness }, uTone: { value: vec4s(0) }, uKind: { value: vec4s(1) }, uOn: { value: on }, uGo: { value: down }, uWarm: { value: warm } });
    shader.vertexShader = replaceOrThrow(replaceOrThrow(shader.vertexShader, 'void main() {', VERTEX), '#include <begin_vertex>', DOWN);
    const edits = [
      ['void main() {', 'varying float vOpen; varying vec4 vTone; varying vec4 vKind; float gSh = 1.;\nvoid main() {'],
      ['#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${STEADY_SHADOW}`],
      ['#include <color_fragment>', 'diffuseColor.rgb = vTone.rgb;'],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = vTone.a;'],
      ['#include <metalnessmap_fragment>', 'float metalnessFactor = vKind.x;'],
      ['#include <emissivemap_fragment>', 'totalEmissiveRadiance += vTone.rgb * vKind.w;'],
      ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n  material.clearcoat = vKind.y;'],
      ['#include <lights_fragment_begin>', withSoftShadow(THREE.ShaderChunk.lights_fragment_begin, ' directLight.color *= gSh;')], // 멀리서 드리운 그림자일수록 부드럽다
      ['#include <aomap_fragment>', /* glsl */`
  { float open = clamp( vOpen, 0., 1. );
    reflectedLight.indirectDiffuse *= vKind.z * mix( vec3( .10, .055, .04 ), vec3( 1. ), pow( open, 1.1 ) ); // 손 가까이에서는 살빛이 돈다
    reflectedLight.indirectSpecular *= vKind.z * mix( .08, 1., open );
    reflectedLight.directDiffuse *= mix( .30, 1., smoothstep( .02, .35, open ) );
    clearcoatSpecularIndirect *= vKind.z * mix( .05, 1., smoothstep( .15, .8, open ) ); }`],
    ];
    for (const [find, replacement] of edits) shader.fragmentShader = replaceOrThrow(shader.fragmentShader, find, replacement);
  };
  m.customProgramCacheKey = () => 'oboe-app';
  // 그림자도 내려간 키로 만든다. 그러지 않으면 누른 키가 제 그림자에 덮인다
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.defines = { KEYS: keys.length };
  depth.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uOn: { value: on }, uGo: { value: down } });
    shader.vertexShader = replaceOrThrow(replaceOrThrow(shader.vertexShader, 'void main() {', 'attribute float aKind; attribute float aGive;\nuniform float uOn[ KEYS ]; uniform vec3 uGo[ KEYS ];\nvoid main() {'), '#include <begin_vertex>', DOWN);
  };
  depth.customProgramCacheKey = () => 'oboe-depth';
  /** 누른 정도(0~1)를 키 이름으로 정한다 */
  const press = (key, amount) => { on[keys.indexOf(key)] = amount; };
  /** 앞 음에서 달라진 키들과, 그 색이 드러난 정도 */
  const mark = (list, amount) => { warm.fill(0); for (const key of list) { const n = keys.indexOf(key); if (n >= 0) warm[n] = amount; } };
  return { material: m, depth, press, mark, on: key => on[keys.indexOf(key)], warm: key => warm[keys.indexOf(key)] };
}

/** 매끈한 겉면에서는 부드러운 그림자의 알갱이가 눈에 띄어, 여유가 있는 기기에서는 더 촘촘하게 잰다 */
export function setBodyQuality(material, quality) {
  setShadowQuality(material, quality);
  if (quality === 'full') Object.assign(material.defines, { SHADOW_SEARCH: 12, SHADOW_TAPS: 32 });
}

/** 은색 키에 비치는 방(보는 쪽 기준: +z 가 카메라 쪽). 앞은 밝고, 뒤는 어두워 가장자리가 또렷하다. 어두운 띠 두 줄이 둥근 겉면에 결을 준다 */
export function createRoom(renderer) {
  const scene = new THREE.Scene();
  const ball = new THREE.SphereGeometry(6, 144, 96);
  const p = ball.attributes.position;
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const band = (x, at, half, soft) => 1 - step(half, half + soft, Math.abs(((x - at + 540) % 360) - 180));
  const tone = [];
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i) / 6; const y = p.getY(i) / 6; const z = p.getZ(i) / 6;
    const az = Math.atan2(x, z) * 180 / Math.PI; const up = 1 - step(0.75, 0.97, Math.abs(y)); // 옆으로 돌아간 각(앞 0, 오른쪽 90)
    let t = 0.64 + 0.30 * step(9, 44, Math.abs(az)) - 0.62 * step(92, 150, Math.abs(az)) - 0.14 * step(140, 170, Math.abs(az));
    t = t * (1 - up) * 0.9 + t * up;
    t *= y < 0 ? 1 - 0.42 * step(0, 0.75, -y) : 1 + 0.35 * step(0.1, 0.8, y);
    t *= 1 - 0.90 * up * band(az, 31, 4, 5) * step(-0.95, -0.5, y);
    t *= 1 - 0.88 * up * band(az, 6.5, 2.2, 3.2);
    t *= 1 - 0.80 * up * band(az, -138, 6, 9);
    t += 4.2 * band(az, -48, 12, 7) * step(-0.62, -0.35, y) * (1 - step(0.55, 0.85, y));
    t += 2.6 * band(az, 78, 4, 4) * step(-0.62, -0.35, y) * (1 - step(0.55, 0.85, y));
    t += 3.0 * step(0.80, 0.90, y) * step(-0.2, 0.3, z);
    tone.push(t, t * 0.995, t * 0.985);
  }
  ball.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  scene.add(new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const generator = new THREE.PMREMGenerator(renderer);
  const texture = generator.fromScene(scene, 0.004).texture;
  generator.dispose();
  scene.traverse(node => { node.geometry?.dispose?.(); node.material?.dispose?.(); });
  return texture;
}
