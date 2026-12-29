import { useEffect, useRef, useState } from "react";
import { ArrowRight, FileSpreadsheet, LoaderCircle, ShieldCheck, Upload } from "lucide-react";
import { headerOf, MAX_MB, validMapping, type Mapping } from "./csv";
import { MUSE } from "./signal";
import type { Recording } from "./muse";
import { Dialog } from "./Dialog";

interface Props { close: () => void; load: (name: string, data: Recording) => void }

export default function ImportDialog({close, load}: Props) {
  const worker = useRef<Worker | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [file, setFile] = useState<File>();
  const [columns, setColumns] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Mapping>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => () => { request.current++; worker.current?.terminate(); }, []);
  async function read(f?: File) {
    if (!f || busy) return;
    const id = ++request.current;
    setError(""); setFile(undefined); setConfirmed(false);
    try {
      if (!/\.csv$/i.test(f.name)) throw new Error("Select a CSV file.");
      if (f.size > MAX_MB * 1024 ** 2) throw new Error(`Maximum file size is ${MAX_MB} MB. Split this recording before import.`);
      const preview = headerOf(await f.slice(0,8192).text());
      if (request.current !== id) return;
      setFile(f); setColumns(preview.headers); setMapping(preview.mapping);
    } catch (e) {
      if (request.current === id) setError(e instanceof Error ? e.message : "Could not read file.");
    }
  }
  function analyze() {
    if (!file || !mapping || busy || !confirmed) return;
    setBusy(true); setError("");
    const fail = (message: string) => {
      worker.current?.terminate(); setError(message); setBusy(false);
    };
    try {
      const w = new Worker(new URL("./import.worker.ts", import.meta.url), { type: "module" });
      worker.current = w;
      w.onmessage = ({data}) => {
        if (data.error) fail(data.error);
        else { w.terminate(); load(file.name, data.recording); }
      };
      w.onerror = () => fail("Local analysis failed. Check that the browser supports Web Workers.");
      w.postMessage({ file, map: mapping });
    } catch { fail("Could not start the local CSV reader."); }
  }
  const valid = mapping && validMapping(mapping, columns.length);
  return <Dialog title="Open Muse CSV" close={close}>
    <p className="line"><ShieldCheck/>Local processing only. Files stay in this browser tab.</p>
    <input hidden ref={input} type="file" accept=".csv" aria-label="Choose EEG CSV"
      onChange={e => { void read(e.target.files?.[0]); e.target.value = ""; }}/>
    <button className="drop" disabled={busy} onClick={() => input.current?.click()}
      onDragOver={e => e.preventDefault()} onDrop={e => {e.preventDefault();void read(e.dataTransfer.files[0]);}}>
      {file ? <FileSpreadsheet/> : <Upload/>}
      <strong>{file?.name ?? "Drop a CSV here or choose a file"}</strong>
      <small>{file ? "Click to choose a different file" : `Raw EEG · ~256 Hz · Up to ${MAX_MB} MB`}</small>
    </button>
    {file && mapping ? <>
      <p>Check the recorder's channel order, reference and units. Numbered columns are guesses. Map original raw signals only.</p>
      <fieldset disabled={busy} className="mapping">
        {["Timestamp", ...MUSE].map((name,i) =>
          <label key={name}>{name}<select value={i === 0 ? mapping.timestamp : mapping.channels[i-1]}
            onChange={e => {
              const v = Number(e.target.value);
              setMapping(i === 0 ? {...mapping, timestamp:v} : {...mapping, channels:mapping.channels.map((x,j) => j === i-1 ? v : x)});
              setConfirmed(false);
            }}>
            <option value={-1}>Select column…</option>
            {columns.map((h,j) => <option key={j} value={j}>{h}</option>)}
          </select></label>)}
        <label>Voltage units<select value={mapping.unit} onChange={e => {
          setMapping({...mapping,unit:e.target.value as Mapping["unit"]}); setConfirmed(false);
        }}><option>µV</option><option>mV</option><option>V</option></select></label>
      </fieldset>
      {!valid && <small>Select five distinct columns to continue.</small>}
      <label className="verify"><input type="checkbox" checked={confirmed} disabled={busy}
        onChange={e => setConfirmed(e.target.checked)}/>I have permission to use this de-identified file and have checked the mapping. Opening it replaces the previous CSV and its review marks.</label>
    </> : <p>Use increasing timestamps in seconds, milliseconds or ISO dates, plus TP9, AF7, AF8 and TP10. Numeric columns 0–3 and ch0–ch3 are supported. Band summaries cannot substitute for raw data.</p>}
    {error && <div role="alert" className="notice">{error}</div>}
    <div className="line">
      <button className="secondary" onClick={close}>Cancel</button>
      <button className="primary push" disabled={!valid || !file || !confirmed || busy} onClick={analyze}>
        {busy ? <>Analyzing locally<LoaderCircle className="spin"/></> : <>Analyze recording<ArrowRight/></>}
      </button>
    </div>
  </Dialog>;
}
