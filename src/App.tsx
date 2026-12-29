import { lazy, Suspense, useEffect, useState } from "react";
import { Activity, BookOpen, Box, BrainCircuit, ChartNoAxesColumn, GraduationCap, ShieldCheck } from "lucide-react";
import TopBar from "./components/TopBar";
import Sidebar from "./components/Sidebar";
import InfoPanel from "./components/InfoPanel";
import ViewControls from "./components/ViewControls";
import Disclaimer from "./components/Disclaimer";
import { CATEGORIES, useStore } from "./store/useStore";
import Tutor, { Progress, usePractice } from "./eeg/Tutor";
import Lab, { useLab } from "./eeg/Lab";
import { Guide } from "./eeg/Dialog";
import { supports3D } from "./eeg/BrainMap";
import "./eeg/eeg.css";

const Viewer = lazy(() => import("./components/Viewer"));

function useKeyboardShortcuts() {
  const select = useStore((s) => s.select);
  const requestResetView = useStore((s) => s.requestResetView);
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  const togglePanel = useStore((s) => s.togglePanel);
  const toggleLayer = useStore((s) => s.toggleLayer);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return;
      // Digits 1–9 toggle the layer categories in sidebar order.
      const digit = /^[1-9]$/.exec(e.key);
      if (digit) {
        const cat = CATEGORIES[parseInt(digit[0], 10) - 1];
        if (cat) toggleLayer(cat.id);
        return;
      }
      switch (e.key.toLowerCase()) {
        case "r":
          requestResetView();
          break;
        case "escape":
          select(null);
          break;
        case "b":
          toggleSidebar();
          break;
        case "i":
          togglePanel();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [select, requestResetView, toggleSidebar, togglePanel, toggleLayer]);
}

function Anatomy() {
  const [disclaimerOpen, setDisclaimerOpen] = useState(false);
  const [webgl] = useState(supports3D);
  useKeyboardShortcuts();

  return (
    <div className="flex h-full flex-col">
      <TopBar onOpenDisclaimer={() => setDisclaimerOpen(true)} />
      <div className="relative flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative min-w-0 flex-1">
          {webgl ? <Suspense fallback={<p className="p-5">Loading 3D viewer…</p>}><Viewer /><ViewControls /></Suspense> :
            <p className="p-6 text-sm">WebGL 2 is unavailable. Select a structure to explore its study notes.</p>}
        </main>
        <InfoPanel />
      </div>
      <Disclaimer forceOpen={disclaimerOpen} onClose={() => setDisclaimerOpen(false)} />
    </div>
  );
}

const pages = [
  { id: "tutor", title: "EEG Tutor", icon: GraduationCap },
  { id: "lab", title: "Muse Lab", icon: Activity },
  { id: "atlas", title: "Anatomy", icon: Box },
] as const;
const currentPage = () => pages.find(p => `#${p.id}` === location.hash)?.id ?? "tutor";

export default function App() {
  const [page, changePage] = useState(currentPage);
  const [modal, show] = useState<"guide" | "progress" | null>(null);
  const practice = usePractice();
  const lab = useLab();
  useEffect(() => {
    const changed = () => { changePage(currentPage()); show(null); };
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  useEffect(() => {
    document.title = `${pages.find(p => p.id === page)?.title} · NeuroAtlas`;
  }, [page]);
  return <div className="atlasApp">
    <header className="appBar">
      <div className="topInner">
        <a className="wordmark" href="#tutor"><span><BrainCircuit/></span>NeuroAtlas <em>3D</em></a>
        <nav aria-label="Workspace">
          {pages.map(({id,title,icon:Icon}) => <a key={id} href={`#${id}`} aria-current={id === page ? "page" : undefined}>
            <Icon/>{title}</a>)}
        </nav>
        <div className="topTools">
          <button onClick={() => show("progress")} aria-label="Progress" title="Practice progress"><ChartNoAxesColumn/><span>Progress</span></button>
          <button onClick={() => show("guide")} aria-label="Guide" title="Guide and limitations"><BookOpen/><span>Guide</span></button>
        </div>
      </div>
    </header>
    {page === "atlas" ? <div className="min-h-0 flex-1"><Anatomy/></div> :
      <div className="scrollPage" key={page === "tutor" ? `practice-${practice.version}` : `${lab.source}-${lab.version}`}>
        {page === "tutor" ?
          <Tutor practice={practice} explore={t => { lab.explore(t); location.hash = "lab"; }} /> :
          <Lab lab={lab} study={id => { practice.choose(id); location.hash = "tutor"; }} />}
        <footer className="appFooter"><button onClick={() => show("guide")}><ShieldCheck/>Education &amp; research only</button></footer>
      </div>}
    {modal === "guide" && <Guide close={() => show(null)}/>}
    {modal === "progress" && <Progress practice={practice} close={() => show(null)}/>}
  </div>;
}
