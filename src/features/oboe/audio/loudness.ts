/** 귀에 들리는 크기(ITU-R BS.1770 의 K 가중, 문턱 없이) */
export function loudness(x: Float32Array, rate: number): number {
  const shelf = (() => { const K = Math.tan((Math.PI * 1681.974450955533) / rate); const V = 10 ** (3.999843853973347 / 20); const B = V ** 0.4996667741545416; const Q = 0.7071752369554196; const a0 = 1 + K / Q + K * K; return [(V + (B * K) / Q + K * K) / a0, (2 * (K * K - V)) / a0, (V - (B * K) / Q + K * K) / a0, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0] as const; })();
  const high = (() => { const K = Math.tan((Math.PI * 38.13547087602444) / rate); const Q = 0.5003270373238773; const a0 = 1 + K / Q + K * K; return [1, -2, 1, (2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0] as const; })();
  let sum = 0;
  let p1 = 0; let p2 = 0; let q1 = 0; let q2 = 0;
  for (let i = 0; i < x.length; i += 1) {
    const v = (x[i] ?? 0) - shelf[3] * p1 - shelf[4] * p2;
    const y = shelf[0] * v + shelf[1] * p1 + shelf[2] * p2; p2 = p1; p1 = v;
    const u = y - high[3] * q1 - high[4] * q2;
    const z = high[0] * u + high[1] * q1 + high[2] * q2; q2 = q1; q1 = u;
    sum += z * z;
  }
  return 10 * Math.log10(sum / Math.max(1, x.length) + 1e-20);
}
