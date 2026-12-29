import { useEffect, useMemo, useState } from "react";
import { Activity, Calculator, Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { Dialog } from "./Dialog";
import { CHAIN, MUSE, bipolar, clock, type Signal } from "./signal";
import { FOCUS } from "./lessons";
import type { Frame } from "./muse";
import { BLOCK } from "./features";

export function usePlayer(length: number, initial = 0) {
  const [time, setTime] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  useEffect(() => {
    if (!playing) return;
    let prev = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - prev) * .001 * speed;
      prev = now;
      setTime(t => Math.min(length, t + delta));
    }, 50);
    return () => window.clearInterval(timer);
  }, [playing, length, speed]);
  useEffect(() => { if (time >= length) setPlaying(false); }, [time, length]);
  return {
    time, playing, speed, length,
    stop: () => setPlaying(false),
    seek: (t: number) => setTime(Math.max(0, Math.min(t, length))),
    toggle: () => { if (time >= length) setTime(0); setPlaying(!playing); },
    cycle: () => setSpeed(speed === 1 ? 2 : speed === 2 ? .5 : 1),
  };
}
export type Player = ReturnType<typeof usePlayer>;
export function Transport({player}: {player: Player}) {
  const {time, length, playing, toggle, seek, speed, cycle} = player;
  return <div className="transport">
    <button className="play" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
      {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button>
    <button className="iconBtn" aria-label="Replay from start" title="Replay from start"
      onClick={() => { seek(0); if (!playing) toggle(); }}><RotateCcw /></button>
    <span className="timer">{clock(time)} <span>/ {clock(length)}</span></span>
    <input type="range" aria-label="Playback time" min={0} max={length} step={.001} value={time}
      style={{background:`linear-gradient(to right, var(--mint) ${time / length * 100}%, #334254 0)`}}
      onChange={e => seek(Number(e.target.value))} />
    <button className="speed" onClick={cycle} title="Change playback speed">{speed}×</button>
  </div>;
}

interface TraceProps {
  signal: Signal;
  selected: string;
  select: (sensor: string) => void;
  player: Player;
  frame?: Frame;
}

function plot(signal: Signal, paired: boolean, from: number, to: number, end: number) {
  const data = paired ? bipolar(signal.channels) : signal.channels;
  const start = signal.time[from];
  let peak = 0;
  const paths = data.map(channel => {
    let d = "";
    for (let i = from; i < to; i++) {
      const x = (signal.time[i] - start) * 1000 / (end - start);
      const v = channel[i];
      const move = i === from || signal.time[i] - signal.time[i-1] > 1.8 / signal.hz;
      d += `${move ? "M" : "L"}${x.toFixed(2)},${v.toFixed(2)}`;
      peak = Math.max(peak, Math.abs(v));
    }
    return d;
  });
  return { peak, paths, data };
}

export default function Traces({ signal, selected, select, player, frame }: TraceProps) {
  const [mono, setMono] = useState(false);
  const [calculate, setCalculate] = useState(false);
  const [gain, setGain] = useState(1);
  const paired = !mono && !frame;
  const names = frame ? MUSE : CHAIN;
  const from = frame?.from ?? 0;
  const to = frame?.to ?? signal.time.length;
  const start = frame?.start ?? 0;
  const end = frame?.end ?? player.length;
  const { paths, peak, data } = useMemo(() => plot(signal, paired, from, to, end), [signal, paired, from, to, end]);
  const range = (frame ? Math.max(10, Math.ceil(peak * 1.08 / 10) * 10) : 80) / gain;
  const span = end - start;
  const cursor = Math.min(1, Math.max(0, (player.time - start) / span));
  let sample = from;
  while (sample < to - 1 && signal.time[sample+1] <= player.time) sample++;
  const absent = player.time - signal.time[sample] > 1.8 / signal.hz;
  const ticks = frame ? 4 : 6;
  return <section className="panel tracePanel">
    <div className="panelHead">
      <h2><Activity />{frame ? "Raw EEG" : "EEG tracing"}</h2>
      {frame ? <span className="chip push">{signal.hz.toFixed(1)} Hz</span> :
        <div className="segments push" aria-label="Montage">
          <button aria-pressed={!mono} onClick={() => setMono(false)}>Bipolar</button>
          <button aria-pressed={mono} onClick={() => setMono(true)}>Referential</button>
        </div>}
    </div>
    <div className="traceArea">
      <div className="plotMeta">
        <span>{frame ? `Block ${Math.floor(from / BLOCK) + 1} · ` : ""}Negative up · ±{range} µV</span>
        {!frame && <button className="linkBtn calculation" title="Show voltage differences" aria-label="Show voltage differences"
          onClick={() => {player.stop();setCalculate(true);}}><Calculator/><span>Show math</span></button>}
        <div className="gain"><button aria-label="Decrease gain" disabled={gain <= .5} onClick={() => setGain(gain/2)}><Minus /></button>
          <span>{gain}× gain</span>
          <button aria-label="Increase gain" disabled={gain >= 4} onClick={() => setGain(gain*2)}><Plus /></button></div>
      </div>
      <div className="plotRows">
        <div className="plotSheet" style={{backgroundSize:`${100/ticks}% 100%, ${100/(ticks*5)}% 100%, 100% ${100/(paths.length*4)}%`}}>
          {!frame && <div className="focusSpan" style={{left:`${(FOCUS-.48)/span*100}%`, width:`${.96/span*100}%`}} />}
          <div className="cursor" style={{left:`${cursor*100}%`}} />
        </div>
        {paths.map((d,i) => {
          const pair = paired ? [names[i], names[i+1]] : [names[i]];
          const active = pair.includes(selected);
          const label = pair.join("–");
          const next = pair[0] === selected && paired ? pair[1] : pair[0];
          return <div key={label} className={`traceRow ${active ? "active" : ""}`}>
            <button className="leadName" aria-pressed={active} title={`Select ${next}`} onClick={() => select(next)}>{label}</button>
            <svg className="wave" viewBox={`0 ${-range} 1000 ${range*2}`} preserveAspectRatio="none"
              aria-label={`${label} signal`} onClick={e => {
                const rect = e.currentTarget.getBoundingClientRect();
                player.seek(start + span * (e.clientX - rect.x) / rect.width);
                if (!active) select(next);
              }}>
              <path d={d} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" strokeWidth={active ? 1.6 : 1.3}/>
            </svg>
            <span className="sample">{absent ? "—" : data[i][sample].toFixed(1)}</span>
          </div>;
        })}
      </div>
      <div className="axis">
        {Array.from({length:ticks+1}, (_,i) => <span key={i}>{(start+span*i/ticks).toFixed(frame ? 2 : 0)}s</span>)}
      </div>
    </div>
    <div className="panelFoot"><Transport player={player} /></div>
    {calculate && <Dialog title="Bipolar voltage differences" close={() => setCalculate(false)}>
      <p>At {signal.time[sample].toFixed(3)} s, subtract the second contact’s voltage from the first. The result is plotted upward if negative. Values are in µV, rounded for display.</p>
      {CHAIN.slice(1).map((name,j) => {
        const a = signal.channels[j][sample], b = signal.channels[j+1][sample];
        return <div className={`threshold ${[CHAIN[j],name].includes(selected) ? "paired" : ""}`} key={name}>
          <b>{CHAIN[j]}–{name}</b><span>{a.toFixed(2)} − ({b.toFixed(2)}) ≈ <b>{(a-b).toFixed(2)}</b></span>
        </div>;
      })}
      <p>Highlighted rows use {selected}. Click another time in the trace, then reopen this calculation to compare.</p>
    </Dialog>}
  </section>;
}
