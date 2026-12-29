import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog className="eegDialog" ref={ref} aria-label={title} onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div>
      <header><h2>{title}</h2><button className="iconBtn" onClick={close} aria-label="Close dialog"><X /></button></header>
      <div className="dialogBody">{children}</div>
    </div>
  </dialog>;
}

export function Guide({close}: {close: () => void}) {
  return <Dialog title="Using NeuroAtlas" close={close}>
    <div className="notice">Education and research only. Never use these simulations, sensor flags or anatomy models for diagnosis, treatment or emergency decisions.</div>
    <h3>EEG Tutor · synthetic examples</h3>
    <p>Rotate the brain or select a contact to highlight its channels. The bipolar view subtracts neighboring sensors. Referential traces use one common reference. Negative voltages point up. Click a trace to move the cursor; values are in µV.</p>
    <p>Answer eight cases per round. The next case depends on your skill history, confidence and recent errors. Only practice responses are stored in this browser. Reset them in Progress. The teaching content has not undergone clinical validation.</p>
    <h3>Muse Lab · local replay</h3>
    <p>Try the simulated session, or open a CSV with timestamps and four raw, referenced Muse channels near 256 Hz. Confirm the actual channel order and voltage units. Use only consented, de-identified files.</p>
    <p>Every 512 samples, a quality check can pause the relative alpha display. Personalized review also compares eligible CSV blocks with public Muse 2 task examples. A match suggests what to inspect. Task cues do not confirm an actual movement.</p>
    <p>Review marks stay in memory until you clear the recording, replace it or reload. Export the review to keep it. No EEG is sent to a server.</p>
    <h3>What the maps show</h3>
    <p>Sensor locations are schematic on average anatomy. Labels stay visible as you rotate, including on the far side. The Muse layout differs from the clinical 10–20 teaching chain. Neither map locates a seizure source or measures mental state.</p>
    <h3>Further reading</h3>
    <p><a href="https://doi.org/10.1007/s00415-024-12440-y" target="_blank" rel="noreferrer">EEG interpretation pitfalls</a> · <a href="https://doi.org/10.1002/epd2.20229" target="_blank" rel="noreferrer">Resident training study</a> · <a href="https://doi.org/10.1093/brain/awaa009" target="_blank" rel="noreferrer">Neurofeedback research guidance</a></p>
    <p>Model derived from <a href="https://doi.org/10.6084/m9.figshare.30162868.v1" target="_blank" rel="noreferrer">Lee &amp; Ahn, consumer and research EEG recordings</a> (CC BY 4.0). Atlas surfaces: FreeSurfer fsaverage. <a href="./credits.txt" target="_blank" rel="noreferrer">Credits and licenses</a></p>
  </Dialog>;
}
