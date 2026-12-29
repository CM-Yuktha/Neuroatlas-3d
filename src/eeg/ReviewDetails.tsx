import { ArrowRight } from "lucide-react";
import { MIN_SCORE, study, taskNames, type Match } from "./compare";
import { Dialog } from "./Dialog";
import type { Decision, Frame } from "./muse";

interface SummaryProps {
  frames: Frame[];
  decisions: Decision[];
  close: () => void;
  seek: (i: number) => void;
}

export function Summary({frames, decisions, close, seek}: SummaryProps) {
  const groups = new Map<string, {first: number; n: number; seconds: number}>();
  decisions.forEach(({reason}, i) => {
    const item = groups.get(reason) ?? {first:i, n:0, seconds:0};
    item.n++;
    item.seconds += frames[i].end - frames[i].start;
    groups.set(reason, item);
  });
  const shown = groups.get("")?.n ?? 0;
  return <Dialog title="Recording summary" close={close}>
    <div className="stats">
      <div><b>{frames.length}</b>Blocks</div><div><b>{shown}</b>Shown</div>
      <div><b>{frames.length - shown}</b>Held</div>
    </div>
    {!shown && <p className="notice">Every block triggered a hold. Raw signals and sensor checks are still available. Check the file mapping, units and recording setup.</p>}
    <p>Each block counts once, under the first reason for holding feedback. Choose a row to inspect its first example.</p>
    <div className="summaryRows">
      {[...groups].sort((a,b) => b[1].seconds - a[1].seconds).map(([why,g]) =>
        <button key={why || "shown"} onClick={() => {seek(g.first);close();}}>
          <span className={why ? "flag" : ""}>{why || "Feedback shown"}</span>
          <small>{g.n} {g.n === 1 ? "block" : "blocks"} · {g.seconds.toFixed(1)} s</small><ArrowRight/>
        </button>)}
    </div>
    {groups.has("Possible clipping") && <p><b>Repeated extremes:</b> Check units, placement and amplifier limits before another recording. A filter cannot restore lost peaks.</p>}
    {(groups.has("50 Hz interference") || groups.has("60 Hz interference")) &&
      <p><b>Mains pickup:</b> Check contact quality, nearby powered equipment and the reference. Inspect all four channels before interpreting changes.</p>}
    <p>Time retained describes this display policy. It cannot establish clinical signal quality.</p>
  </Dialog>;
}

export function MatchDetails({match, close}: {match?: Match; close: () => void}) {
  const resting = study.confusion[0].reduce((a,b) => a+b, 0);
  return <Dialog title="Public task comparison" close={close}>
    <div className="notice">These scores compare signals with study tasks. They cannot confirm that a person blinked, clenched their jaw or moved their head.</div>
    <h3>{match?.label ?? "Skipped because of a technical hold"}</h3>
    {match?.scores.map((score, i) => <div key={i} className="skill">
      <span>{taskNames[i]}</span><span>{score.toFixed(3)}</span>
      <div><i style={{width:`${score*100}%`}}/></div>
    </div>)}
    <p>A logistic regression compares 15 signal features with four tasks in the public Muse 2 data. Scores sum to 1 and are uncalibrated. Below {MIN_SCORE.toFixed(2)}, the model reports no clear match.</p>
    <p>Personalized mode adds a hold for strong movement matches or features outside the reference range (more than four training standard deviations). Fixed mode ignores this model. A rest match never overrides another warning.</p>
    <h3>What was tested</h3>
    <p>In {study.windows.toLocaleString()} eligible two-second intervals from {study.subjects} participants, the model achieved {(100*study.balancedAccuracy).toFixed(1)}% balanced accuracy at predicting protocol labels. All sessions of each test participant were excluded from training. Some noisy recordings and windows were excluded.</p>
    <p>The public model rule alone would have paused {study.referenceHoldsByTask[0]} of {resting.toLocaleString()} rest intervals. Rest periods can include unobserved movement.</p>
    <p>Task cues may differ from actual movement times. Performance on your recording, the hold thresholds and the effect on feedback have not been independently validated.</p>
    <p><a href="https://doi.org/10.6084/m9.figshare.30162868.v1" target="_blank" rel="noreferrer">Yeeun Lee &amp; Minkyu Ahn · Figshare v1</a> · CC BY 4.0</p>
  </Dialog>;
}
