import FFT from "fft.js";

export const BLOCK = 512;
const fft = new FFT(BLOCK);
const hann = Float64Array.from({ length: BLOCK }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / BLOCK));
const normalization = 2 / (BLOCK * hann.reduce((v, w) => v + w * w, 0));

export interface Features {
  line: number;
  mains: number;
  slow: number;
  fast: number;
  alpha: number;
  total: number;
  range: number;
  fault?: string;
}

export function measure(x: Float32Array, hz: number): Features {
  const input = new Float64Array(BLOCK);
  const mean = x.reduce((a, b) => a + b, 0) / x.length;
  let low = Infinity, high = -Infinity, rails = 0;
  for (let i = 0; i < x.length; i++) {
    low = Math.min(low, x[i]);
    high = Math.max(high, x[i]);
    if (Math.abs(x[i]) >= 724.9) rails++;
    input[i] = (x[i] - mean) * hann[i];
  }
  const spectrum = fft.createComplexArray();
  fft.realTransform(spectrum, input);
  let broad = 0, fifty = 0, sixty = 0, slow = 0, fast = 0, alpha = 0, total = 0;
  for (let k = 1; k <= BLOCK / 2; k++) {
    const f = k * hz / BLOCK;
    const p = normalization * (spectrum[k * 2] ** 2 + spectrum[k * 2 + 1] ** 2);
    if (f >= 1 && f < 100) broad += p;
    if (f >= 47 && f < 53) fifty += p;
    if (f >= 57 && f < 63) sixty += p;
    if (f >= 1 && f < 4) slow += p;
    if (f >= 30 && f < 44) fast += p;
    if (f >= 8 && f < 13) alpha += p;
    if (f >= 4 && f < 30) total += p;
  }
  const line = Math.max(fifty, sixty) / (broad || 1);
  const mains = sixty > fifty ? 60 : 50;
  const range = high - low;
  const fault = range < .5 ? "Flat signal" : rails >= x.length * .01 ? "Possible clipping"
    : line >= .5 ? `${mains} Hz interference` : range > 450 ? "Large voltage swing" : undefined;
  return { line, mains, slow: Math.sqrt(slow), fast: Math.sqrt(fast), alpha, total, range, fault };
}

// Shared with the public-data training script. The EDFs lack a physical unit
// declaration. Compare shapes and ratios only, never absolute voltages.
export function taskFeatures(channels: Float32Array[], sensors: Features[]) {
  if (sensors.some(s => s.line >= .5 || !s.range || !s.total)) return null;
  const means = channels.map(x => x.reduce((v, a) => v + a, 0) / BLOCK);
  const rms = channels.map((x, c) => Math.sqrt(x.reduce((v, a) => v + (a - means[c]) ** 2, 0) / BLOCK));
  const log = (v: number) => Math.log(Math.max(v, 1e-8));
  const perChannel = channels.map((x, c) => {
    const s = sensors[c];
    const mid = Math.sqrt(s.total);
    let diff = 0, peak = 0, segment = 0;
    for (let i = 0; i < BLOCK; i++) {
      if (i > 0) diff += (x[i] - x[i - 1]) ** 2;
      segment += (x[i] - means[c]) ** 2;
      if ((i + 1) % 64 === 0) { peak = Math.max(peak, segment); segment = 0; }
    }
    return [log(s.slow / mid), log(s.fast / mid), log(s.range / rms[c]),
      log(Math.sqrt(diff / (BLOCK - 1)) / rms[c]), log(Math.sqrt(peak / 64) / rms[c])];
  });
  function pair(a: number, b: number) {
    const correlation = channels[a].reduce((v, x, i) =>
      v + (x - means[a]) * (channels[b][i] - means[b]), 0) / (BLOCK * rms[a] * rms[b]);
    return [...perChannel[a].map((v, i) => .5 * (v + perChannel[b][i])), correlation,
      Math.abs(log(rms[a] / rms[b]))];
  }
  const result = [...pair(1, 2), ...pair(0, 3), .5 * log((rms[1] * rms[2]) / (rms[0] * rms[3]))];
  return result.every(Number.isFinite) ? result : null;
}
