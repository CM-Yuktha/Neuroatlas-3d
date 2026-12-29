import Papa from "papaparse";
import { median } from "./muse.ts";
import { BLOCK } from "./features.ts";
import { MUSE, type Signal } from "./signal.ts";

export const MAX_MB = 48;
const MAX_ROWS = 1_000_000;
export interface Mapping {
  timestamp: number;
  channels: number[];
  unit: "µV" | "mV" | "V";
}

export function headerOf(text: string) {
  const first = text.replace(/^\uFEFF/, "").split(/\r?\n|\r/, 1)[0];
  if (!first || first.length > 4096) throw new Error("Expected a CSV header in the first line.");
  const delimiter = [",", ";", "\t"].sort((a,b) => first.split(b).length - first.split(a).length)[0];
  const parsed = Papa.parse<string[]>(first, { delimiter });
  const headers = parsed.data[0].map(s => s.trim());
  if (parsed.errors.length || headers.length < 5 || headers.length > 128 || headers.some(h => !h)) {
    throw new Error("A timestamp and four raw EEG columns are required. Check the file header and delimiter.");
  }
  const clean = headers.map(h => h.toLowerCase().replace(/[µμ]/g,"u").replace(/[^a-z0-9]/g, ""));
  const timestamp = clean.findIndex(h => /^(lsl)?(timestamp|time|seconds)(s|ms)?$/.test(h));
  const channels = MUSE.map((name, i) => clean.findIndex(h =>
    new RegExp(`^(raw|eeg)?${name.toLowerCase()}(uv)?$`).test(h) || h === `${i}` || h === `ch${i}`));
  const mapping: Mapping = { timestamp, channels, unit: "µV" };
  return { headers, delimiter, mapping };
}

export function validMapping(map: Mapping, total: number) {
  const cols = [map.timestamp, ...map.channels];
  return cols.length === 5 && new Set(cols).size === 5 &&
    cols.every(i => Number.isInteger(i) && i >= 0 && i < total);
}

export function parseMuse(text: string, map: Mapping): Signal {
  const { headers, delimiter } = headerOf(text);
  if (!validMapping(map, headers.length)) throw new Error("Select five different columns.");
  const factor = { "µV": 1, mV: 1e3, V: 1e6 }[map.unit];
  const capacity = Math.min(MAX_ROWS, Math.ceil(text.length / 9));
  const time = new Float64Array(capacity);
  const channels = MUSE.map(() => new Float32Array(capacity));
  let rows = 0, n = 0;
  Papa.parse<string[]>(text, { delimiter, skipEmptyLines: true,
    step(result) {
      if (++rows === 1) return;
      if (n >= capacity) throw new Error("Too many samples. Split the recording into shorter files.");
      const row = result.data;
      if (result.errors.length || row.length !== headers.length) throw new Error(`Invalid CSV structure at row ${rows}.`);
      const raw = row[map.timestamp].trim();
      const t = /^\d{4}-\d\d-\d\d[ T]/.test(raw) ? Date.parse(raw) : Number(raw);
      if (!raw || !Number.isFinite(t) || (n && t <= time[n - 1])) {
        throw new Error(`Timestamps must be valid and strictly increasing. Check row ${rows}.`);
      }
      time[n] = t;
      for (let c = 0; c < 4; c++) {
        const cell = row[map.channels[c]].trim();
        const value = Number(cell) * factor;
        if (!cell || !Number.isFinite(value) || Math.abs(value) > 100_000) {
          throw new Error(`Missing or invalid ${MUSE[c]} value at row ${rows}. Check units and channel mapping.`);
        }
        channels[c][n] = value;
      }
      n++;
    },
  });
  if (n < BLOCK) throw new Error(`Only ${n} samples. At least ${BLOCK} raw samples are required.`);
  const steps = Array.from({length: Math.min(n - 1, 8192)}, (_, i) => time[i + 1] - time[i]);
  const divisor = median(steps) > 1 ? 1e3 : 1;
  const base = time[0];
  let span = 0, count = 0;
  for (let i = 0; i < n; i++) {
    time[i] = (time[i] - base) / divisor;
    if (i) {
      const dt = time[i] - time[i - 1];
      if (dt > 60) throw new Error("Gap over 60 seconds. Import each continuous session separately.");
      if (dt < .012) { span += dt; count++; }
    }
  }
  const hz = count / span;
  if (count < .9 * (n - 1) || !Number.isFinite(hz) || hz < 230 || hz > 280) {
    throw new Error("Expected raw Muse EEG near 256 Hz. Check timestamps (seconds or milliseconds). Band summaries are unsupported.");
  }
  return { hz, time: time.slice(0, n), channels: channels.map(a => a.slice(0, n)) };
}
