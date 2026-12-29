// Extract the exact browser features for training, from channel-major f32s.
import {readFileSync} from "node:fs";
import {BLOCK, measure, taskFeatures} from "../src/eeg/features.ts";

const bytes = readFileSync(0);
const samples = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
if (bytes.length % (4 * 4 * BLOCK)) throw new Error("Expected contiguous 4 × 512 float32 blocks");
const features = [];
for (let start = 0; start < samples.length; start += 4 * BLOCK) {
  const channels = Array.from({length: 4}, (_, i) => samples.subarray(start + i * BLOCK, start + (i+1) * BLOCK));
  features.push(taskFeatures(channels, channels.map(x => measure(x, 256))));
}
process.stdout.write(JSON.stringify(features));
