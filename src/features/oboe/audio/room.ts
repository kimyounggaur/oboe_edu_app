/** 작은 방의 울림(잔향). 음이 끝난 뒤에 소리가 뚝 끊기지 않고 짧게 남게 한다.
 *  수식으로 만든 울림이라 받는 파일이 없다. 두 귀에 조금 다르게 들리도록 좌우를 따로 만든다 */
export const ROOM_SECONDS = 0.75;
const DECAY = 0.65; // 60dB 줄어드는 데 걸리는 시간(초)
const DELAY = 0.012; // 첫 울림이 돌아오기까지

export function roomImpulse(rate: number): readonly [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const n = Math.round(ROOM_SECONDS * rate);
  const make = (seed: number): Float32Array<ArrayBuffer> => {
    let x = seed >>> 0;
    const random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2147483648 - 1; };
    const out = new Float32Array(n);
    let low = 0;
    let rumble = 0;
    const cut = 1 - Math.exp((-2 * Math.PI * 250) / rate);
    for (let i = Math.round(DELAY * rate); i < n; i += 1) {
      const t = i / rate - DELAY;
      const bright = 1 - Math.exp((-2 * Math.PI * (6500 * Math.exp(-t / 0.3) + 1500)) / rate); // 높은 소리는 더 빨리 사그라진다
      low += bright * (random() - low);
      rumble += cut * (low - rumble); // 250Hz 아래의 웅웅거림은 뺀다
      out[i] = (low - rumble) * Math.exp((-6.908 * t) / DECAY) * Math.min(1, t / 0.004) * Math.min(1, (n - i) / (0.05 * rate));
    }
    return out;
  };
  const left = make(0x9e3779b9);
  const right = make(0x7f4a7c15);
  let energy = 0;
  for (let i = 0; i < n; i += 1) energy += ((left[i] ?? 0) ** 2 + (right[i] ?? 0) ** 2) / 2;
  const scale = 1 / Math.sqrt(energy); // 울림 전체의 세기를 1 로: 섞는 양은 쓰는 쪽에서 정한다
  for (let i = 0; i < n; i += 1) { left[i] = (left[i] ?? 0) * scale; right[i] = (right[i] ?? 0) * scale; }
  return [left, right];
}
