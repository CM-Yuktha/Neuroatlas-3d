import { pulse, randomSource, simulate, wave } from "./signal.ts";

export const skills = {
  montage: "Montage & polarity",
  context: "Normal variants",
  morphology: "Sharp transients",
  movement: "Eye & muscle activity",
  technical: "Recording quality",
};
export type Skill = keyof typeof skills;
export type Pattern = "reversal" | "posterior" | "wicket" | "sharp" | "blink" | "muscle" | "line" | "rail" | "flat" | "alpha";

export interface Lesson {
  id: string;
  title: string;
  skill: Skill;
  pattern: Pattern;
  hint: string;
  question: string;
  options: [string, string, string];
  answer: number;
  why: string;
  sensor: string;
  lab: number; // example time in the synthetic Muse recording
}

// Original simulations. Each answer concerns an observable feature or a safe
// next step. These are neither patient recordings nor clinical reference labels.
export const lessons: Lesson[] = [
  {
    id: "temporal", title: "Reading the temporal chain", skill: "montage", pattern: "reversal", sensor: "T7", lab: 8,
    hint: "Inspect the highlighted interval. Switch montages to see how the same event appears.",
    question: "What explains the opposite deflections in F7–T7 and T7–P7?",
    options: ["Two independent events", "A shared electrode at T7", "Loss of contact at O1"], answer: 1,
    why: "T7 is subtracted in the first pair and added in the next. For example, −5, −50 and −5 µV give +45 and −45 µV. This phase reversal alone cannot establish an epileptiform discharge or locate a deep source.",
  },
  {
    id: "frontal", title: "A slow frontal transient", skill: "movement", pattern: "blink", sensor: "Fp1", lab: 8,
    hint: "Compare the forehead and posterior leads. Look at the width and repetition of the waves.",
    question: "Which explanation is most consistent with these broad frontal deflections?",
    options: ["A blink-like artifact", "A sustained 50 Hz rhythm", "Posterior alpha activity"], answer: 0,
    why: "The largest smooth shifts are at Fp1, near the eyes, and fade toward the back. Eye movements change the electric field recorded on the forehead. Verify with eye channels or observation when available.",
  },
  {
    id: "arches", title: "A short temporal rhythm", skill: "context", pattern: "wicket", sensor: "T7", lab: 0,
    hint: "Look beyond a single sharp peak. Compare its shape to the neighboring waves.",
    question: "Which feature favors a benign wicket-like pattern in this simulation?",
    options: ["Its temporal location alone", "The height of one wave", "A run of similar arches"], answer: 2,
    why: "Repeated, similar arc-shaped waves without a distinct after-going slow wave or background disruption support this simulated wicket-like rhythm. An isolated sharp contour is easy to overread.",
  },
  {
    id: "field", title: "A sharp transient in context", skill: "morphology", pattern: "sharp", sensor: "T7", lab: 8,
    hint: "Inspect the transient, the slower activity just after it and the distribution across leads.",
    question: "Which feature warrants closer review for a possible epileptiform discharge?",
    options: ["A sharp wave followed by slowing", "A label containing T7", "The display gain"], answer: 0,
    why: "This constructed example pairs a distinct sharp component with a slower wave and a field across nearby leads. A reviewer would inspect background, state, full montage and clinical context. No single feature diagnoses epilepsy.",
  },
  {
    id: "buzz", title: "Interference across leads", skill: "technical", pattern: "line", sensor: "F7", lab: 24,
    hint: "Switch to referential view. Examine the regular, tightly spaced oscillations.",
    question: "What should you check before measuring fast activity here?",
    options: ["Memory performance", "Electrical interference", "Sleep stage alone"], answer: 1,
    why: "A narrow, highly regular 50 Hz oscillation is consistent with mains pickup. Inspect contact, nearby electrical sources and the raw spectrum. A notch filter cannot restore clipped data.",
  },
  {
    id: "jaw", title: "A fast burst at the temple", skill: "movement", pattern: "muscle", sensor: "T7", lab: 16,
    hint: "Pay attention to the irregular texture of the fast activity and where it is strongest.",
    question: "Which source should be checked first?",
    options: ["A missing timestamp", "An occipital rhythm", "Jaw or scalp muscle tension"], answer: 2,
    why: "A broad band of irregular, fast activity near the temples can come from muscle. A brief clench can change spectral feedback. Look for independent movement or EMG evidence before assigning a cause.",
  },
  {
    id: "rear", title: "Finding the shared contact", skill: "montage", pattern: "posterior", sensor: "P7", lab: 0,
    hint: "Find two neighboring channels with opposing deflections, then check the original electrodes.",
    question: "Which contact is shared by T7–P7 and P7–O1?",
    options: ["P7", "T7", "O1"], answer: 0,
    why: "P7 enters these differences with opposite signs. The referential view shows the largest deflection at P7. This describes the sampled scalp potentials, not a unique brain source.",
  },
  {
    id: "rest", title: "A rhythm at the back of the head", skill: "context", pattern: "alpha", sensor: "O1", lab: 0,
    hint: "Count cycles across one second and compare the front and back of the chain.",
    question: "Which description best fits the waxing and waning posterior rhythm?",
    options: ["An amplifier flatline", "An alpha-like rhythm near 10 Hz", "A single spike"], answer: 1,
    why: "About ten cycles per second, strongest posteriorly, fit alpha activity. Eye opening can change this rhythm. Its presence or absence cannot reveal how calm someone feels.",
  },
  {
    id: "ceiling", title: "When a trace hits a limit", skill: "technical", pattern: "rail", sensor: "T7", lab: 32,
    hint: "Use the referential view to inspect the repeated flat peaks. The simulated amplifier has a low limit.",
    question: "What is the safest handling of this interval?",
    options: ["Estimate the lost peaks", "Increase feedback", "Hold feedback and check the input"], answer: 2,
    why: "The peaks repeatedly stop at an identical level. This simulated clipping destroys information. Changing gain on a recorded trace can reveal the plateau but cannot reconstruct the original waveform.",
  },
  {
    id: "caution", title: "How much can one event tell us?", skill: "morphology", pattern: "reversal", sensor: "T7", lab: 0,
    hint: "Examine the sharp contour in both montages. Consider what is missing from this short recording.",
    question: "What conclusion does a phase reversal alone justify?",
    options: ["A confirmed seizure", "A local voltage extremum along the chain", "A specific hippocampal source"], answer: 1,
    why: "This example shows a local extremum of scalp voltage. Benign waves, artifacts and epileptiform patterns can all reverse polarity. A short chain cannot establish a clinical diagnosis.",
  },
  {
    id: "silent", title: "A silent sensor", skill: "technical", pattern: "flat", sensor: "F7", lab: 40,
    hint: "Compare the two views. A missing electrode signal can be hidden by subtraction.",
    question: "Which electrode becomes flat in the referential view?",
    options: ["F7", "P7", "O1"], answer: 0,
    why: "F7 becomes constant. Fp1–F7 and F7–T7 still vary because the other electrodes contribute. Inspect individual channels before assuming a bipolar montage is reliable.",
  },
  {
    id: "subtract", title: "Polarity and subtraction", skill: "montage", pattern: "reversal", sensor: "F7", lab: 0,
    hint: "The bipolar display subtracts the second sensor from the first. Negative voltage is plotted upward.",
    question: "If F7 is −5 µV and T7 is −50 µV, what is F7–T7?",
    options: ["−55 µV", "−45 µV", "+45 µV"], answer: 2,
    why: "Subtracting a negative value gives −5 − (−50) = +45 µV, drawn downward on this display. Swapping the pair reverses the sign without changing the original event.",
  },
  {
    id: "feedback", title: "When feedback changes suddenly", skill: "movement", pattern: "muscle", sensor: "T7", lab: 16,
    hint: "Imagine an alpha-power fraction falling as this fast burst appears.",
    question: "What should a research feedback display do during suspected muscle interference?",
    options: ["Report increased distress", "Pause and flag the interval", "Reward the extra fast power"], answer: 1,
    why: "Added muscle power can lower a relative alpha measure even if the alpha component stays constant. Withholding an unreliable update avoids teaching someone to tense muscles for feedback.",
  },
  {
    id: "repeat", title: "Similar waves in a run", skill: "context", pattern: "wicket", sensor: "T7", lab: 0,
    hint: "Look at the background before and after the highest peak.",
    question: "What helps avoid overreading a single sharp-looking arch?",
    options: ["Compare it with the entire run", "Hide the surrounding activity", "Use amplitude alone"], answer: 0,
    why: "Looking at the neighboring waves shows a consistent rhythm with similar contours. Repeated morphology, vigilance state and the surrounding background all matter.",
  },
  {
    id: "review", title: "From observation to interpretation", skill: "morphology", pattern: "sharp", sensor: "T7", lab: 8,
    hint: "The highlighted interval contains a simulated sharp wave with a slow component.",
    question: "What is the most useful next step after identifying a suspicious waveform?",
    options: ["Infer its exact depth", "Assign an epilepsy diagnosis", "Review the full record and clinical context"], answer: 2,
    why: "Mark the candidate for expert review. Check its spatial field, other occurrences and relevant artifacts. A single synthetic event cannot establish whether a person has epilepsy.",
  },
  {
    id: "verify", title: "Checking a movement hypothesis", skill: "movement", pattern: "blink", sensor: "Fp1", lab: 8,
    hint: "The large slow deflections are strongest over the forehead. Consider an independent reference.",
    question: "What would help verify blink timing in a new study?",
    options: ["The session filename", "A synchronized eye movement channel", "The displayed color"], answer: 1,
    why: "A synchronized electrooculogram (EOG) can help identify ocular activity. Session labels do not establish when a blink happened. Review actual events and check clock alignment.",
  },
];

export const FOCUS = 2.875;
export const byId = (id: string) => lessons.find(l => l.id === id)!;

export function example(lesson: Lesson) {
  const rng = randomSource(732 + lessons.indexOf(lesson));
  const pattern = lesson.pattern;
  return simulate(6, 5, (t, c) => {
    const d = t - FOCUS;
    const central = [0, .18, 1, .14, .02][c];
    const background = 5 * wave(9.6, t + .03 * c) + 3 * wave(4 + .24 * c, t)
      + 2 * wave(15 + c, t) + (rng() - .5) * 4;
    switch (pattern) {
      case "reversal": case "posterior":
        return background + (pattern === "reversal" ? central : [0, .01, .15, 1, .18][c])
          * (-54 * pulse(d, .038) + 14 * pulse(d - .09, .046));
      case "sharp":
        return background + central * (-60 * pulse(d, .023) + 28 * pulse(d - .14, .075));
      case "wicket":
        return background * .6 + central * (27 * wave(8, d) + 6 * Math.cos(32 * Math.PI * d)) * pulse(d, .32);
      case "alpha":
        return background * .5 + [1, 1, 3, 12, 26][c] * wave(10, t) * (.7 + .3 * wave(.45, t));
      case "blink":
        return background - [69, 19, 3, 1, 0][c] * (pulse(d, .11) + .8 * pulse(d - .64, .1));
      case "muscle":
        return background + central * (24 * wave(36, d) + 16 * wave(43, d) + 32 * (rng() - .5)) * pulse(d, .27);
      case "line":
        return background + [9, 32, 13, 24, 5][c] * wave(50, t) * pulse(d, .57);
      case "flat":
        return c === 1 && Math.abs(d) < .72 ? 0 : background;
      case "rail":
        return c === 2 ? Math.max(-42, Math.min(42, background + 92 * wave(4, t) * pulse(d, .37))) : background;
    }
  });
}

export const ROUND = 8;
export const confidence = ["Unsure", "Fairly sure", "Certain"];
export interface Attempt { id: string; choice: number; confidence: number }
export const correct = (a: Attempt) => byId(a.id).answer === a.choice;

// Beta(1,1) prior per skill; confident errors count more for review priority.
export function profile(history: Attempt[], skill: Skill) {
  const trials = history.filter(a => byId(a.id).skill === skill);
  const hits = trials.filter(correct).length;
  const risk = trials.reduce((v, a) => v + (correct(a) ? 0 : 1 + a.confidence * .25), 1);
  return { hits, n: trials.length, priority: risk / (risk + hits + 1) };
}

export function recommend(history: Attempt[], round: Attempt[]) {
  const available = lessons.filter(l => !round.some(a => a.id === l.id));
  const last = history[history.length - 1];
  function score(l: Lesson) {
    const seen = history.filter(a => a.id === l.id).length;
    const same = last && byId(last.id).skill === l.skill;
    const used = round.filter(a => byId(a.id).skill === l.skill).length;
    return profile(history, l.skill).priority + (same && !correct(last) && used < 2 ? .22 : 0)
      - .16 * used - .23 * seen - (last?.id === l.id ? 1 : 0);
  }
  return available.sort((a, b) => score(b) - score(a))[0];
}
