import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, CircleHelp, Library, ListRestart, Microscope, Sparkles, Target, XCircle } from "lucide-react";
import BrainMap from "./BrainMap";
import { Dialog } from "./Dialog";
import { byId, confidence, correct, example, lessons, profile, recommend, ROUND, skills, FOCUS, type Attempt, type Skill } from "./lessons";
import Traces, { usePlayer } from "./Traces";

const KEY = "neuroatlas.practice.v1";
interface State { history: Attempt[]; round: Attempt[]; id: string }
const empty: State = { history: [], round: [], id: lessons[0].id };
function restore(): State {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "null");
    const valid = (a: Attempt) => byId(a.id) && [0,1,2].includes(a.choice) && [0,1,2].includes(a.confidence);
    if (data && byId(data.id) && data.round.length <= ROUND && data.round.every(valid)
      && data.history.every(valid) && (data.round.length < ROUND || data.round.some((a: Attempt) => a.id === data.id))) return data;
  } catch { /* Private browsing or incompatible cached progress. */ }
  return empty;
}

export function usePractice() {
  const [state, set] = useState(restore);
  const [saved, setSaved] = useState(true);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { setSaved(false); }
  }, [state]);
  const { history, round, id } = state;
  const last = round.find(a => a.id === id);
  function choose(id: string) {
    set(s => ({ ...s, id, round: s.round.length === ROUND && !s.round.some(a => a.id === id) ? [] : s.round }));
  }
  function submit(choice: number, level: number) {
    set(s => {
      if (s.round.some(a => a.id === id) || s.round.length === ROUND) return s;
      const entry = { id, choice, confidence: level };
      return { id, history: [...s.history, entry].slice(-500), round: [...s.round, entry] };
    });
  }
  const start = () => {
    set({ history, id: recommend(history, []).id, round: [] });
    setVersion(v => v+1);
  };
  const reset = () => { set({...empty}); setVersion(v => v+1); };
  return { ...state, saved, last, choose, submit, start, reset, version };
}
type Practice = ReturnType<typeof usePractice>;

export function Progress({ practice: p, close, finished }: { practice: Practice; close: () => void; finished?: boolean }) {
  const [confirm, setConfirm] = useState(false);
  const attempts = finished ? p.round : p.history;
  const certain = attempts.filter(a => a.confidence === 2);
  return <Dialog title={finished ? "Round complete" : "Practice progress"} close={close}>
    <div className="stats">
      <div><b>{attempts.length}</b>Answers</div><div><b>{attempts.filter(correct).length}</b>Correct</div>
      <div><b>{certain.filter(a => !correct(a)).length}</b>Confident misses</div>
    </div>
    {Object.entries(skills).map(([key, name]) => {
      const { hits, n } = profile(attempts, key as Skill);
      return <div key={key} className="skill"><span>{name}</span><span>{hits} / {n}</span>
        <div><i style={{width:`${n ? 100*hits/n : 0}%`}}/></div></div>;
    })}
    <p>{finished ? "Your next round prioritizes weaker skills and cases you have seen less often." :
      `Last 500 answers on this browser. Confident misses are incorrect answers marked “Certain.” ${p.saved ? "" : "Storage unavailable; progress will be lost on refresh."}`}</p>
    {finished ? <button className="primary" onClick={() => {p.start(); close();}}>Start another round <ArrowRight /></button> :
      <div className="line">
        <button className="secondary" onClick={() => {p.start(); close();}}><ListRestart />New round</button>
        <button className="linkBtn push" onClick={() => { if (confirm) {p.reset(); close();} else setConfirm(true); }}>
          {confirm ? "Confirm reset" : "Reset all progress"}
        </button>
      </div>}
  </Dialog>;
}

interface Props { practice: Practice; explore: (seconds: number) => void }
export default function Tutor({ practice: p, explore }: Props) {
  const [dialog, setDialog] = useState<"library" | "finish" | null>(null);
  const [sensor, setSensor] = useState(byId(p.id).sensor);
  const [choice, setChoice] = useState<number | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const lesson = byId(p.id);
  const signal = useMemo(() => example(lesson), [lesson]);
  const player = usePlayer(6, FOCUS);
  const actions = useRef<HTMLDivElement>(null);
  const submitted = useRef(false);
  useLayoutEffect(() => {
    setChoice(null);
    setLevel(null);
    setSensor(lesson.sensor);
    player.stop();
    player.seek(FOCUS);
    actions.current?.closest(".scrollPage")?.scrollTo(0, 0);
  }, [lesson]);
  useLayoutEffect(() => {
    if (submitted.current && p.last) {
      actions.current?.scrollIntoView({block:"nearest"});
      submitted.current = false;
    }
  }, [p.last]);
  const index = p.last ? p.round.indexOf(p.last) : p.round.length;
  const picked = p.last?.choice ?? choice;
  const confidenceIndex = p.last?.confidence ?? level;
  const answered = !!p.last;
  const end = p.round.length === ROUND;
  function next() {
    if (!answered) {
      if (choice !== null && level !== null) {
        submitted.current = true;
        player.stop();
        p.submit(choice, level);
      }
    } else if (end) setDialog("finish");
    else p.choose(recommend(p.history, p.round).id);
  }
  return <main className="workspace tutor">
    <div className="pageTitle">
      <div>
        <div className="kicker"><Sparkles/>Adaptive practice <span> / </span> {skills[lesson.skill]}</div>
        <h1>{lesson.title}</h1>
        <p>{lesson.hint}</p>
      </div>
      <div className="sessionTools">
        <div className="caseSteps">
          <div>Case <b>{index+1}</b> of {ROUND}</div>
          <div className="dots">{Array.from({length:ROUND},(_,i) =>
            <i key={i} className={p.round[i] ? correct(p.round[i]) ? "good" : "miss" : i === index ? "now" : ""}/>)}</div>
        </div>
        <button className="secondary" onClick={() => setDialog("library")}><Library/>Case library</button>
      </div>
    </div>
    <div className="instrumentGrid">
      <BrainMap selected={sensor} onSelect={setSensor} />
      <Traces key={lesson.id} signal={signal} selected={sensor} select={setSensor} player={player} />
    </div>
    <section className="panel questionPanel">
      <div className="questionHead">
        <h2><CircleHelp/>{lesson.question}</h2>
        <span className="chip synthetic">Synthetic case</span>
      </div>
      <div className="answers">
        {lesson.options.map((text,i) => {
          const status = !answered ? "" : lesson.answer === i ? "right" : picked === i ? "wrong" : "";
          return <button key={i} disabled={answered} className={status} aria-pressed={picked === i} onClick={() => setChoice(i)}>
            <span>{status === "right" ? <Check/> : "ABC"[i]}</span>{text}
          </button>;
        })}
      </div>
      {p.last && <div role="status" className={`explain ${correct(p.last) ? "" : "review"}`}>
        {correct(p.last) ? <CheckCircle2/> : <XCircle/>}
        <p><b>{correct(p.last) ? "Correct. " : "Review this distinction. "}</b>{lesson.why}</p>
      </div>}
      <div className="questionActions" ref={actions}>
        {!answered ? <div className="confidence">
          <span>How confident are you?</span>
          <div className="segments">{confidence.map((c,i) => <button key={c} onClick={() => setLevel(i)}
            aria-pressed={confidenceIndex === i}>{c}</button>)}</div>
        </div> : <button className="linkBtn" onClick={() => explore(lesson.lab)}><Microscope/>Explore a Muse simulation<ChevronRight/></button>}
        <button className="primary" disabled={!answered && (choice === null || level === null)} onClick={next}>
          {answered ? end ? "Round results" : "Next case" : "Check answer"} <ArrowRight />
        </button>
      </div>
    </section>
    <div className="pageNote"><BookOpen/> Synthetic training signals · Scalp positions are illustrative · No clinical interpretation</div>
    {dialog === "library" && <Dialog title="Case library" close={() => setDialog(null)}>
      <p>Choose a synthetic case or revisit a completed answer. Check marks indicate cases answered this round.</p>
      <div className="caseList">{lessons.map((l,i) => <button key={l.id} onClick={() => {p.choose(l.id);setDialog(null);}}>
        <span>{String(i + 1).padStart(2,"0")}</span><div>{l.title}<small>{skills[l.skill]}</small></div>
        {p.round.some(a => a.id === l.id) ? <CheckCircle2/> : p.id === l.id ? <Target/> : <ChevronRight/>}
      </button>)}</div>
    </Dialog>}
    {dialog === "finish" && <Progress practice={p} close={() => setDialog(null)} finished/>}
  </main>;
}
