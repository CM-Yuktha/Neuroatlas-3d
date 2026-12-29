import { useState } from "react";
import Fuse from "fuse.js";
import { Search, Sun, Moon } from "lucide-react";
import { STRUCTURES, useStore } from "../store/useStore";

const search = new Fuse(STRUCTURES, { keys:["name","latin","synonyms","keywords"], threshold:.32 });

export default function TopBar({ onOpenDisclaimer }: { onOpenDisclaimer: () => void }) {
  const toggleDark = useStore((s) => s.toggleDark);
  const dark = useStore((s) => s.dark);
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  const togglePanel = useStore((s) => s.togglePanel);
  const [query, setQuery] = useState("");
  const results = search.search(query.trim(), {limit:6});
  const choose = (id:string) => {
    useStore.getState().select(id);
    setQuery("");
  };

  return (
    <header className="z-30 flex h-12 shrink-0 items-center gap-1 border-b border-ink-700 bg-ink-900 px-2 sm:gap-3 sm:px-3">
      <button
        onClick={toggleSidebar}
        aria-label="Toggle structures"
        title="Toggle structure tree (B)"
        className="rounded-md p-1.5 text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M9 4v16" />
        </svg>
      </button>

      <h1 className="hidden text-sm font-semibold tracking-tight text-ink-100 sm:block">Anatomy explorer</h1>
      <div className="relative mr-auto flex min-w-0 max-w-xs flex-1 items-center gap-2 rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5 text-xs text-ink-300"
        onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget)) setQuery("");}}>
        <Search size={14} className="shrink-0"/>
        <input aria-label="Search anatomy" type="search" placeholder="Search anatomy" value={query}
          className="w-full min-w-0 bg-transparent text-ink-100" onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Escape") setQuery("");
            if (e.key === "Enter" && results.length) choose(results[0].item.id);
          }}/>
        {query.trim() && <div className="absolute left-0 top-full mt-1 w-56 overflow-hidden rounded-md border border-ink-700 bg-ink-900 shadow-lg sm:w-full">
          {!results.length && <p className="p-3">No matching structure</p>}
          {results.map(({item}) => <button key={item.id} onClick={() => choose(item.id)}
            className="block w-full px-3 py-2 text-left text-ink-100 hover:bg-ink-700">{item.name}</button>)}
        </div>}
      </div>

      <button
        onClick={onOpenDisclaimer}
        className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-300 transition-colors hover:bg-amber-500/20"
      >
        Disclaimer
      </button>
      <button
        onClick={toggleDark}
        title="Toggle viewer background"
        aria-label="Toggle viewer background"
        className="rounded-md p-1.5 text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100"
      >
        {dark ? <Sun size={17}/> : <Moon size={17}/>}
      </button>
      <button
        onClick={togglePanel}
        aria-label="Toggle anatomy notes"
        title="Toggle info panel (I)"
        className="rounded-md p-1.5 text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M15 4v16" />
        </svg>
      </button>
    </header>
  );
}
