import { MUSE, pulse, randomSource, simulate, wave, type Signal } from "./signal.ts";
import { BLOCK, measure, type Features } from "./features.ts";
import { compare, type Match } from "./compare.ts";
export interface Frame {
  from: number;
  to: number;
  start: number;
  end: number;
  sensors: Features[];
  fault?: string;
  match?: Match;
}
export interface Recording { signal: Signal; frames: Frame[] }

export function analyze(signal: Signal, source: "csv" | "simulation" = "csv"): Recording {
  const { time, channels, hz } = signal;
  const frames: Frame[] = [];
  for (let from = 0; from < time.length; from += BLOCK) {
    const to = Math.min(time.length, from + BLOCK);
    let fault = to - from === BLOCK ? undefined : "Incomplete block";
    for (let i = Math.max(from, 1); i <= Math.min(to, time.length - 1); i++) {
      const dt = time[i] - time[i - 1];
      if (dt > 1.8 / hz || dt < .2 / hz) fault = "Timing gap or jitter";
    }
    const data = channels.map(ch => ch.subarray(from, to));
    const sensors = data.map(ch => measure(ch, hz));
    const match = source === "csv" && !fault && !sensors.some(s => s.fault)
      ? compare(data, sensors) : undefined;
    frames.push({ from, to, start: time[from], end: time[to] ?? time[to - 1] + 1 / hz, fault, sensors, match });
  }
  return { signal, frames };
}

export function demoRecording() {
  const rng = randomSource(1819);
  return analyze(simulate(64, 4, (t, c) => {
    const front = c === 1 || c === 2;
    const block = Math.floor(t / 2);
    const x = t % 2 - 1;
    const baseline = (5 + 2 * wave(.1, t)) * wave(10, t + .03 * c)
      + 3 * wave(5.6 + c / 4, t) + 2 * wave(17, t) + 7 * (rng() - .5);
    if (block === 16 && c === 3) return Math.max(-725, Math.min(725, 950 * wave(6, x)));
    if (block === 20 && c === 0) return 0;
    if ((block === 12 || block === 13) && c === 0) return 75 * wave(50, t) + baseline;
    const eye = [4, 5, 14, 23, 27].includes(block) && front
      ? -112 * (pulse(x + .24, .085) + .82 * pulse(x - .33, .075)) : 0;
    const jaw = [8, 9, 18, 23, 30].includes(block) && !front
      ? pulse(x, .27) * (38 * wave(35, x) + 23 * wave(42, x) + (rng() - .5) * 45) : 0;
    return baseline + eye + jaw;
  }), "simulation");
}

export function median(values: number[]) {
  const x = [...values].sort((a, b) => a - b);
  return (x[Math.floor(x.length / 2)] + x[Math.floor((x.length - 1) / 2)]) / 2;
}

export const labels = ["Usable", "Eye movement", "Muscle activity", "Mixed", "Technical issue", "Uncertain"] as const;
export type Label = typeof labels[number];
export type Reviews = Partial<Record<number, Label>>;
export interface Decision {
  reason: string;
  held: boolean;
  channelReasons: string[];
  share: number | null;
  learned?: number;
}

// A recording-specific logistic model, trained only on explicit reviewer
// annotations. Exclude technical failures; its only power is to add a pause.
function fitReviews(frames: Frame[], notes: Reviews) {
  const training: { x: number[]; y: number }[] = [];
  function vector(frame: Frame) {
    const s = frame.sensors;
    return [Math.max(s[1].slow, s[2].slow), Math.max(...s.map(f => f.fast)),
      Math.max(...s.map(f => f.range)), Math.max(...s.map(f => f.line)) * 100].map(Math.log1p);
  }
  frames.forEach((frame, i) => {
    const label = notes[i];
    if (!label || label === "Uncertain" || frame.fault || frame.sensors.some(s => s.fault)) return;
    training.push({ x: vector(frame), y: Number(label !== "Usable") });
  });
  const bad = training.filter(t => t.y).length;
  const good = training.length - bad;
  const counts = { good, bad };
  if (Math.min(good, bad) < 3) return { ...counts, predict: undefined };

  const n = training.length;
  const mean = training[0].x.map((_, j) => training.reduce((a, t) => a + t.x[j], 0) / n);
  const sd = mean.map((m, j) => Math.max(.1, Math.sqrt(training.reduce((a, t) => a + (t.x[j] - m) ** 2, 0) / n)));
  const scale = (x: number[]) => [1, ...x.map((v, i) => (v - mean[i]) / sd[i])];
  const w = Array(mean.length + 1).fill(0) as number[];
  const score = (x: number[]) => 1 / (1 + Math.exp(-x.reduce((s, v, j) => s + v * w[j], 0)));
  const examples = training.map(t => ({ ...t, x: scale(t.x) }));
  for (let i = 0; i < 100; i++) {
    const gradient = w.map((v, j) => j ? v * .1 : 0);
    for (const t of examples) {
      const e = (score(t.x) - t.y) / (2 * (t.y ? bad : good));
      t.x.forEach((v, j) => gradient[j] += v * e);
    }
    gradient.forEach((g, j) => w[j] -= .2 * g);
  }
  return { ...counts, predict: (f: Frame) => score(scale(vector(f))) };
}

export function assess(frames: Frame[], personalized: boolean, notes: Reviews = {}) {
  const model = fitReviews(frames, personalized ? notes : {});
  const limits = MUSE.map((_, c) => {
    const usable = frames.filter(f => !f.fault && !f.sensors[c].fault).map(f => f.sensors[c]);
    function limit(key: "slow" | "fast", min: number, max: number) {
      if (!personalized || usable.length < 8) return max;
      const values = usable.map(v => v[key]);
      const m = median(values);
      const mad = median(values.map(x => Math.abs(x - m)));
      return Math.min(max, Math.max(min, m + 5 * 1.4826 * mad));
    }
    return { slow: limit("slow", 12, 20), fast: limit("fast", 6, 10), n: usable.length };
  });
  const decisions: Decision[] = frames.map((frame, i) => {
    const s = frame.sensors;
    const channelReasons = s.map((f, c) => {
      if (frame.fault || f.fault) return frame.fault || f.fault!;
      const eye = (c === 1 || c === 2) && f.slow > limits[c].slow;
      const fast = f.fast > limits[c].fast;
      if (eye && fast) return "Mixed activity";
      if (eye) return "Possible eye activity";
      if (fast) return "Possible muscle activity";
      if (f.slow > 32 || f.range > 240) return "Unusual amplitude";
      return "";
    });
    const causes = [...new Set(channelReasons.filter(Boolean))];
    const technical = frame.fault || s.find(f => f.fault)?.fault;
    const learned = !technical && !notes[i] ? model.predict?.(frame) : undefined;
    const reviewed = notes[i] && notes[i] !== "Usable" ? `Review: ${notes[i]}` : "";
    const total = s.reduce((a, f) => a + f.total, 0);
    const reason = technical || (causes.length > 1 ? "Mixed activity" : causes[0]) ||
      reviewed || (personalized && frame.match?.hold) ||
      (learned !== undefined && learned >= .7 ? "Review model alert" : "") ||
      (total < .01 ? "Insufficient band power" : "");
    return { channelReasons, reason, held: !!reason, learned,
      share: reason ? null : 100 * s.reduce((a, f) => a + f.alpha, 0) / total };
  });
  const duration = frames.reduce((sec, f, i) => sec + (decisions[i].held ? 0 : f.end - f.start), 0);
  return { decisions, limits, model, coverage: 100 * duration / frames[frames.length - 1].end };
}

export function exportReview(rec: Recording, decisions: Decision[], notes: Reviews, mode: string) {
  // All string fields are bounded internal labels; omit filenames, absolute
  // times, raw samples and free text from exported data.
  const columns = ["start_s","end_s","rate_hz","policy","feedback","reason","review","alpha_percent","review_model_score",
    "task_match","rest_score","blink_score","jaw_score","head_score",
    ...MUSE.flatMap(k => ["flag","slow_rms_uv","fast_rms_uv","line_percent","range_uv"].map(v => `${k}_${v}`))];
  return [columns.join(","), ...rec.frames.map((f, i) => {
    const d = decisions[i];
    return [f.start.toFixed(4), f.end.toFixed(4), rec.signal.hz.toFixed(2), mode, d.held ? "held" : "shown",
      d.reason, notes[i] || "", d.share?.toFixed(2), d.learned?.toFixed(4),
      f.match?.label, ...[0,1,2,3].map(j => f.match?.scores[j]?.toFixed(4)),
      ...f.sensors.flatMap((s, c) => [d.channelReasons[c], ...(f.fault ? ["","","",""] :
        [s.slow, s.fast, 100 * s.line, s.range].map(x => x.toFixed(3)))])].join(",");
  })].join("\r\n");
}
