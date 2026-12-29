export const RATE = 256;
export const MUSE = ["TP9", "AF7", "AF8", "TP10"];
export const CHAIN = ["Fp1", "F7", "T7", "P7", "O1"];

export interface Signal {
  hz: number;
  time: Float64Array; // elapsed seconds, never the original clock
  channels: Float32Array[]; // microvolts
}

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const wave = (hz: number, t: number) => Math.sin(2 * Math.PI * hz * t);
export const pulse = (t: number, width: number) => Math.exp(-0.5 * (t / width) ** 2);

export function simulate(seconds: number, count: number, value: (t: number, c: number) => number): Signal {
  const time = Float64Array.from({ length: seconds * RATE }, (_, i) => i / RATE);
  return { hz: RATE, time, channels: Array.from({ length: count }, (_, c) =>
    Float32Array.from(time, t => value(t, c))) };
}

export function bipolar(channels: Float32Array[]) {
  return channels.slice(1).map((next, i) => channels[i].map((value, j) => value - next[j]));
}

export function clock(sec: number) {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}
