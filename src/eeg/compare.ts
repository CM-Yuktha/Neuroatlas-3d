import { taskFeatures, type Features } from "./features.ts";
import model from "./muse-tasks.json" with { type: "json" };

export const taskNames = model.classes;
export const study = model.leaveOneParticipantOut;
export const MIN_SCORE = .8;
export interface Match {
  label: string;
  scores: number[];
  hold?: string;
}

// Multinomial logistic regression on the four public protocol labels.
// These are relative match scores, not calibrated event probabilities.
export function compare(channels: Float32Array[], sensors: Features[]): Match {
  const x = taskFeatures(channels, sensors);
  const z = x?.map((v, i) => (v - model.mean[i]) / model.scale[i]);
  if (!z || z.some(v => Math.abs(v) > 4)) {
    return {label:"Outside model range", scores:[], hold:"Outside model range"};
  }
  const logits = model.weights.map((w, i) =>
    w.reduce((s, weight, j) => s + z[j] * weight, model.intercept[i]));
  const best = Math.max(...logits);
  const exp = logits.map(v => Math.exp(v - best));
  const sum = exp.reduce((a, b) => a + b, 0);
  const scores = exp.map(v => v / sum);
  const winner = logits.indexOf(best);
  if (scores[winner] < MIN_SCORE) return {label:"No clear match", scores};
  const label = taskNames[winner];
  return { label, scores, hold: winner === 0 ? undefined : `Task match: ${label}` };
}
