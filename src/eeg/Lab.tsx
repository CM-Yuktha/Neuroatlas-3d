import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ChartNoAxesColumn, CheckCircle2, ChevronLeft, ChevronRight, CirclePause, Download, Eye, FileUp, FlaskConical, Info, LockKeyhole, ScanLine, Trash2 } from "lucide-react";
import BrainMap from "./BrainMap";
import { Dialog } from "./Dialog";
import ImportDialog from "./ImportDialog";
import { assess, demoRecording, exportReview, labels, type Label, type Recording, type Reviews } from "./muse";
import { clock, MUSE } from "./signal";
import Traces, { usePlayer } from "./Traces";
import { MatchDetails, Summary } from "./ReviewDetails";

interface Session { recording: Recording; name: string; notes: Reviews }
export function useLab() {
  const [demo, setDemo] = useState<Session>(() => ({ recording:demoRecording(), name:"Simulated session", notes:{} }));
  const [file, setFile] = useState<Session>();
  const [source, setSource] = useState<"demo"|"file">("demo");
  const [adaptive, setAdaptive] = useState(true);
  const [version, setVersion] = useState(0);
  const pos = useRef({demo:0, file:0});
  const session = source === "file" && file ? file : demo;
  function load(name: string, recording: Recording) {
    pos.current.file = 0;
    setVersion(v => v + 1);
    setFile({name, recording, notes:{}}); setSource("file");
  }
  function remove() {
    setFile(undefined); setSource("demo"); pos.current.file = 0;
  }
  function explore(at: number) { pos.current.demo = at; setSource("demo"); }
  function mark(i: number, label: Label | "") {
    const notes = { ...session.notes };
    if (label) notes[i] = label; else delete notes[i];
    if (source === "file") setFile({...session, notes}); else setDemo({...session, notes});
  }
  return { session, version, source, setSource, load, remove, hasFile:!!file, explore, mark, adaptive, setAdaptive, pos };
}

function related(reason: string) {
  if (/muscle|jaw/i.test(reason)) return "jaw";
  if (/eye|blink/i.test(reason)) return "frontal";
  if (reason.includes("interference")) return "buzz";
  if (reason.includes("clipping")) return "ceiling";
  if (reason.includes("Flat")) return "silent";
  return "feedback";
}

type Props = { lab: ReturnType<typeof useLab>; study: (id:string) => void };
export default function Lab({ lab, study }: Props) {
  const {session, adaptive, source} = lab;
  const { recording, notes } = session;
  const { frames, signal } = recording;
  const [dialog,setDialog] = useState<"import"|"policy"|"clear"|"summary"|"match"|null>(null);
  const [sensor, select] = useState("AF7");
  const length = frames[frames.length-1].end;
  const player = usePlayer(length, lab.pos.current[source]);
  useEffect(() => { lab.pos.current[source] = player.time; }, [player.time, source, lab.pos]);
  const base = useMemo(() => assess(frames, false, notes), [frames,notes]);
  const personal = useMemo(() => assess(frames, true, notes), [frames,notes]);
  const { decisions, coverage, limits } = adaptive ? personal : base;
  const markers = useMemo(() => frames.map((f,i) => <rect key={i} x={f.start} y={0} height={1}
    width={f.end-f.start} fill={decisions[i].held ? "#efb66a" : "#49d4b9"}/>), [frames,decisions]);
  const found = frames.findIndex(f => f.end > player.time);
  const index = found < 0 ? frames.length-1 : found;
  const frame = frames[index];
  const result = decisions[index];
  const warning = result.held;
  const move = (i:number) => { player.stop(); player.seek(frames[i].start); };
  const jump = () => {
    for (let n = 1; n < frames.length; n++) {
      const i = (index + n) % frames.length;
      if (decisions[i].held) { move(i); break; }
    }
  };
  function download() {
    const text = exportReview(recording, decisions, notes, adaptive ? "adaptive" : "fixed");
    const a = document.createElement("a");
    a.download = `neuroatlas-${source === "demo" ? "simulation" : "muse"}-review.csv`;
    a.href = URL.createObjectURL(new Blob([text], {type:"text/csv;charset=utf-8"}));
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const label = notes[index] || "";
  const model = personal.model;
  return <main className="workspace lab">
    <div className="pageTitle">
      <div>
        <div className="kicker"><FlaskConical/>Muse Lab <span> / </span>{source === "demo" ? "Simulation" : "Local CSV"}</div>
        <h1>Signal quality review</h1>
        <p className="fileName" title={session.name}>{session.name} · {signal.time.length.toLocaleString()} samples · {clock(length)}</p>
      </div>
      <div className="fileTools">
        {lab.hasFile && <button className="linkBtn" onClick={() => lab.setSource(source === "demo" ? "file" : "demo")}>
          {source === "demo" ? "My CSV" : "Try demo"}</button>}
        {source === "file" && <button aria-label="Clear CSV" title="Clear CSV" className="iconBtn" onClick={() => setDialog("clear")}><Trash2/></button>}
        <button className="secondary" onClick={download}><Download/>Export review</button>
        <button className="primary" onClick={() => {player.stop();setDialog("import");}}><FileUp/>Open CSV</button>
      </div>
    </div>
    <section className="panel timeline">
      <div className="timelineHead">
        <div className={`feedback ${warning ? "flag" : ""}`} aria-live="polite">
          {warning ? <CirclePause/> : <CheckCircle2/>}
          <div><strong>{warning ? "Feedback paused" : `${result.share!.toFixed(1)}% relative alpha`}</strong>
            <small>{result.reason || "No flags · 8–13 Hz / 4–30 Hz"}</small>
          </div>
        </div>
        <div className="coverage"><strong>{coverage.toFixed(1)}%</strong><small>Time retained</small></div>
        <div className="policyTools line push">
          <button className="linkBtn" onClick={() => {player.stop();setDialog("summary");}}><ChartNoAxesColumn/>Summary</button>
          <div className="segments">
            <button aria-pressed={!adaptive} onClick={() => lab.setAdaptive(false)}>Fixed</button>
            <button aria-pressed={adaptive} onClick={() => lab.setAdaptive(true)}>Personalized</button>
          </div>
          <button className="iconBtn" aria-label="Explain quality policy" title="Explain quality policy" onClick={() => {player.stop();setDialog("policy");}}><Info/></button>
        </div>
      </div>
      <div className="ribbon">
        <svg viewBox={`0 0 ${length} 1`} preserveAspectRatio="none" aria-hidden="true">{markers}</svg>
        <span style={{left:`${player.time/length*100}%`}}/>
        <input type="range" min="0" max={length} step=".001" value={player.time} aria-label="Quality timeline"
          onChange={e => player.seek(+e.target.value)} />
      </div>
      <div className="timelineBottom">
        <span className="key">Shown</span><span className="key held">Held</span>
        <button className="linkBtn push" onClick={jump} disabled={!decisions.some((d,i) => d.held && i !== index)}>Next flag <ArrowRight/></button>
        <div className="line">
          <button className="iconBtn" disabled={index === 0} onClick={() => move(index-1)} aria-label="Previous block"><ChevronLeft/></button>
          <span>{index+1} / {frames.length}</span>
          <button className="iconBtn" disabled={index === frames.length-1} onClick={() => move(index+1)} aria-label="Next block"><ChevronRight/></button>
        </div>
      </div>
    </section>
    <div className="instrumentGrid">
      <BrainMap flags={result.channelReasons} selected={sensor} onSelect={select}/>
      <Traces signal={signal} selected={sensor} select={select} player={player} frame={frame}/>
    </div>
    <div className="reviewGrid">
      <section className="panel inspect">
        <div className="panelHead"><h2><ScanLine/>Sensor checks</h2>
          <span className="chip push">{frame.start.toFixed(2)}–{frame.end.toFixed(2)} s</span></div>
        <div className="tableScroll"><table>
          <thead><tr><th>Sensor</th><th>1–4 Hz</th><th>30–44 Hz</th><th>Mains</th><th>Flag</th></tr></thead>
          <tbody>{frame.sensors.map((f,c) => <tr key={c} className={sensor === MUSE[c] ? "selected" : ""}>
            <td><button onClick={() => select(MUSE[c])}>{MUSE[c]}</button></td>
            <td>{frame.fault ? "—" : f.slow.toFixed(1)}</td>
            <td>{frame.fault ? "—" : f.fast.toFixed(1)}</td>
            <td>{frame.fault ? "—" : `${(f.line * 100).toFixed(1)}%`}</td>
            <td className={result.channelReasons[c] ? "flag" : ""}>{result.channelReasons[c] || "—"}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="subtle">Bands in µV RMS. Mains shows the stronger of the 50 and 60 Hz bands. <button className="linkBtn" onClick={() => {player.stop();setDialog("policy");}}>View thresholds</button></p>
        {source === "file" && <div className="matchLine">
          <span>Public task match: <strong>{frame.match?.label ?? "Skipped · technical hold"}</strong></span>
          <button className="linkBtn" onClick={() => {player.stop();setDialog("match");}}>Model details <ArrowRight/></button>
        </div>}
      </section>
      <section className="panel reviewPanel">
        <div className="panelHead"><h2><Eye/>Manual review</h2><span className="chip push">{Object.keys(notes).length} marked</span></div>
        <div className="reviewBody">
          <label>Block {index+1} · reviewer label
            <select value={label} onFocus={player.stop} onChange={e => {player.stop();lab.mark(index, e.target.value as Label|"");}}>
              <option value="">Unreviewed</option>{labels.map(l => <option key={l}>{l}</option>)}
            </select>
          </label>
          <p className="subtle">{!adaptive ? "Fixed rules active. Review flags still pause feedback." : frame.fault || frame.sensors.some(s => s.fault)
            ? "Technical hold. You can annotate this block, but the local model skips it during training."
            : model.predict
            ? `Local review model fitted to ${model.good+model.bad} marks. ${result.learned !== undefined ? `Alert score ${result.learned.toFixed(2)} / 1.` : "Scoring reserved for unmarked, technically eligible blocks."}`
            : `To train a local model, mark ${Math.max(0,3-model.good)} more usable and ${Math.max(0,3-model.bad)} more interference blocks without technical holds.`}</p>
          <button className="linkBtn" onClick={() => study(related(result.reason))}>Practice a related synthetic case <ArrowRight/></button>
        </div>
      </section>
    </div>
    <div className="pageNote"><LockKeyhole/>Local review · Export before reloading · Alpha share does not measure relaxation</div>
    {dialog === "summary" && <Summary decisions={decisions} frames={frames} seek={move} close={() => setDialog(null)}/>}
    {dialog === "match" && <MatchDetails match={frame.match} close={() => setDialog(null)}/>}
    {dialog === "import" && <ImportDialog close={() => setDialog(null)} load={(name, rec) => {setDialog(null);lab.load(name,rec);}}/>}
    {dialog === "clear" && <Dialog title="Clear this recording?" close={() => setDialog(null)}>
      <p>This removes the recording and its marks from the current tab. Your original CSV stays on disk.</p>
      <button className="primary" onClick={() => {setDialog(null);lab.remove();}}>Clear recording</button></Dialog>}
    {dialog === "policy" && <Dialog title="When feedback pauses" close={() => setDialog(null)}>
      <p>Fixed rules retain <b>{base.coverage.toFixed(1)}%</b> of this recording. Personalized rules retain <b>{personal.coverage.toFixed(1)}%</b>. Both respect manual holds. More retained time alone does not prove better quality.</p>
      <h3>Technical checks</h3>
      <p>Any sensor can pause the entire 512-sample update. Checks include flat signals (&lt;0.5 µV range), ≥1% of samples at |724.9| µV or above, range above 450 µV, or ≥50% of 1–100 Hz power around 50 or 60 Hz (±3 Hz). Gaps, severe jitter and partial blocks also pause updates.</p>
      <h3>Current thresholds · µV RMS</h3>
      {limits.map((l,c) => <div className="threshold" key={c}><b>{MUSE[c]}</b>
        <span>{c === 1 || c === 2 ? `Slow > ${l.slow.toFixed(1)}` : "Behind ear"}</span>
        <span>Fast &gt; {l.fast.toFixed(1)}</span></div>)}
      <p>Slow frontal power suggests possible eye activity. Fast bursts can include muscle. Other holds: slow RMS &gt;32 µV, range &gt;240 µV or too little 4–30 Hz power. These heuristics cannot identify a specific movement.</p>
      <p>Personalized limits use the recording's median + 5 scaled median absolute deviations, bounded to 12–20 µV slow and 6–10 µV fast. Fewer than eight technically eligible blocks per sensor falls back to fixed limits.</p>
      <h3>Public task model · CSV only</h3>
      <p>Personalized mode also holds blocks with strong matches to movement tasks or features outside the reference range. These matches can be wrong. The synthetic demo uses only quality rules and your review marks.</p>
      {source === "file" && <button className="linkBtn" onClick={() => setDialog("match")}>View model details <ArrowRight/></button>}
      <h3>Local learning</h3>
      <p>Mark three usable and three interference blocks without technical holds. “Uncertain” pauses feedback and is excluded from training. A regularized logistic model uses spectral, amplitude and mains features to add holds on unmarked blocks at a score of 0.70. These scores are experimental, uncalibrated and specific to this recording. A usable mark cannot clear technical, spectral or public task warnings.</p>
    </Dialog>}
  </main>;
}
