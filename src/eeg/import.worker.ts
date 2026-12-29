import { MAX_MB, parseMuse, type Mapping } from "./csv.ts";
import { analyze } from "./muse.ts";

self.onmessage = async ({ data }: MessageEvent<{ file: File; map: Mapping }>) => {
  try {
    if (data.file.size > MAX_MB * 1024 ** 2) throw new Error(`Choose a file under ${MAX_MB} MB.`);
    const signal = parseMuse(await data.file.text(), data.map);
    const recording = analyze(signal);
    self.postMessage({ recording }, { transfer: [signal.time.buffer, ...signal.channels.map(x => x.buffer)] });
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : "Could not read this recording." });
  }
};
