import { useStore, getStructure } from "../store/useStore";
import { SLICE_RANGES, type SliceMode } from "../types";

const SLICE_MODES: { id: SliceMode; label: string }[] = [
  { id: "none", label: "Off" },
  { id: "axial", label: "Axial" },
  { id: "coronal", label: "Coronal" },
  { id: "sagittal", label: "Sagittal" },
];

function SliceControl() {
  const sliceMode = useStore((s) => s.sliceMode);
  const setSliceMode = useStore((s) => s.setSliceMode);
  const slicePos = useStore((s) => s.slicePos);
  const setSlicePos = useStore((s) => s.setSlicePos);
  const range = sliceMode === "none" ? null : SLICE_RANGES[sliceMode];

  return (
    <div className="flex items-center gap-2">
      <div className="flex overflow-hidden rounded-md border border-ink-600">
        {SLICE_MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setSliceMode(m.id)}
            className={`px-2 py-1 text-[10px] font-medium transition-colors ${
              sliceMode === m.id
                ? "bg-sky-500/80 text-ink-950"
                : "bg-ink-800 text-ink-300 hover:bg-ink-700 hover:text-ink-100"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      {range && (
        <input
          type="range"
          min={range[0]}
          max={range[1]}
          step={1}
          value={slicePos}
          onChange={(e) => setSlicePos(parseInt(e.target.value, 10))}
          className="w-28"
          title="Cut position"
        />
      )}
    </div>
  );
}

export default function ViewControls() {
  const opacity = useStore((s) => s.opacity);
  const setOpacity = useStore((s) => s.setOpacity);
  const explode = useStore((s) => s.explode);
  const setExplode = useStore((s) => s.setExplode);
  const requestResetView = useStore((s) => s.requestResetView);
  const selectedId = useStore((s) => s.selectedId);
  const s = getStructure(selectedId);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
      <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-ink-700 bg-ink-900/85 px-4 py-2.5 shadow-xl backdrop-blur">
        {s && (
          <span
            className="flex items-center gap-1.5 text-xs font-medium text-ink-100"
            key={s.id}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.name}
          </span>
        )}
        <SliceControl />
        <label className="flex items-center gap-2 text-[11px] text-ink-300">
          Opacity
          <input
            type="range"
            min={0.15}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(parseFloat(e.target.value))}
            className="w-24"
          />
        </label>
        <label className="flex items-center gap-2 text-[11px] text-ink-300">
          Explode
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={explode}
            onChange={(e) => setExplode(parseFloat(e.target.value))}
            className="w-20"
          />
        </label>
        <button
          onClick={requestResetView}
          title="Reset view (R)"
          className="rounded-md border border-ink-600 bg-ink-800 px-2.5 py-1 text-[11px] font-medium text-ink-200 transition-colors hover:bg-ink-700 hover:text-ink-100"
        >
          Reset view
        </button>
      </div>
    </div>
  );
}
