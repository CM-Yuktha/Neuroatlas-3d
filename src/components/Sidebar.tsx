import { CATEGORIES, STRUCTURES, useStore, getStructure } from "../store/useStore";
import type { Category, Structure } from "../types";

function EyeToggle({
  on,
  onToggle,
  title,
  size = 14,
}: {
  on: boolean;
  onToggle: () => void;
  title: string;
  size?: number;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      title={title}
      className={`rounded p-1 transition-colors ${
        on ? "text-sky-300 hover:bg-ink-700" : "text-ink-600 hover:bg-ink-700 hover:text-ink-300"
      }`}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        {on ? (
          <>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
            <circle cx="12" cy="12" r="3" />
          </>
        ) : (
          <>
            <path d="M2 12s3.5-7 10-7c2 0 3.7.7 5.2 1.7M22 12s-3.5 7-10 7c-2 0-3.7-.7-5.2-1.7" />
            <path d="m3 3 18 18" />
          </>
        )}
      </svg>
    </button>
  );
}

function PhaseBadge({ phase }: { phase: number }) {
  return (
    <span className="ml-2 rounded border border-ink-600 px-1.5 py-px text-[10px] uppercase tracking-wide text-ink-300">
      Phase {phase}
    </span>
  );
}

function StructureRow({ id }: { id: string }) {
  const s = getStructure(id)!;
  const selectedId = useStore((st) => st.selectedId);
  const hoveredId = useStore((st) => st.hoveredId);
  const hover = useStore((st) => st.hover);
  const select = useStore((st) => st.select);
  const isHidden = useStore((st) => !!st.hidden[s.id]);
  const toggleHidden = useStore((st) => st.toggleHidden);

  const active = selectedId === s.id;
  return (
    <div
      className={`group flex w-full items-center gap-1 rounded-md pr-1 text-left text-[13px] transition-colors ${
        active
          ? "bg-ink-700 text-ink-100"
          : hoveredId === s.id
            ? "bg-ink-800 text-ink-100"
            : "text-ink-300 hover:bg-ink-800 hover:text-ink-100"
      } ${isHidden ? "opacity-55" : ""}`}
    >
      <button
        onClick={() => {
          if (isHidden) toggleHidden(s.id); // selecting an invisible part brings it back
          select(s.id);
        }}
        onMouseEnter={() => hover(s.id)}
        onMouseLeave={() => hover(null)}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: s.color, boxShadow: active ? `0 0 8px ${s.color}` : undefined }}
        />
        <span className={`truncate ${isHidden ? "line-through decoration-ink-600" : ""}`}>
          {s.name}
        </span>
      </button>
      <span className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <EyeToggle
          on={!isHidden}
          onToggle={() => toggleHidden(s.id)}
          title={isHidden ? `Show ${s.name}` : `Hide ${s.name}`}
          size={13}
        />
      </span>
    </div>
  );
}

export default function Sidebar() {
  const sidebarOpen = useStore((s) => s.sidebarOpen);
  const hidden = useStore((s) => s.hidden);
  const showAll = useStore((s) => s.showAll);
  const hiddenCount = Object.keys(hidden).length;

  const grouped = CATEGORIES.map((cat: Category) => ({
    cat,
    items: STRUCTURES.filter((s) => s.category === cat.id),
  }));

  return (
    <aside
      className={`${sidebarOpen ? "flex" : "hidden"} absolute inset-y-0 left-0 z-20 w-72 max-w-full shrink-0 flex-col border-r border-ink-700 bg-ink-900/95 backdrop-blur lg:static lg:bg-ink-900`}
    >
      <div className="flex items-center justify-between border-b border-ink-700 px-3 py-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-ink-300">
          Structures
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-ink-300">{STRUCTURES.length} structures</span>
          {hiddenCount > 0 && (
            <button
              onClick={showAll}
              title="Show every hidden structure"
              className="rounded border border-ink-600 px-1.5 py-0.5 text-[10px] text-ink-300 transition-colors hover:bg-ink-700 hover:text-ink-100"
            >
              show all
            </button>
          )}
        </div>
      </div>
      <nav className="scroll-thin flex-1 overflow-y-auto p-2">
        {grouped.map(({ cat, items }) => (
          <div key={cat.id} className="mb-3">
            <LayerHeader cat={cat} items={items} />
            {items.map((s) => (
              <StructureRow key={s.id} id={s.id} />
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}

function LayerHeader({ cat, items }: { cat: Category; items: Structure[] }) {
  const visible = useStore((s) => s.visible[cat.id]);
  const hidden = useStore((s) => s.hidden);
  const toggleLayer = useStore((s) => s.toggleLayer);

  const onToggle = () => {
    // Turning a layer back on also restores any individually hidden parts of
    // that layer, so the eye behaves as a per-layer reset.
    if (!visible) {
      useStore.setState((s) => {
        const hidden = { ...s.hidden };
        items.forEach((it) => delete hidden[it.id]);
        return { visible: { ...s.visible, [cat.id]: true }, hidden };
      });
    } else {
      toggleLayer(cat.id);
    }
  };

  return (
    <div className="flex items-center justify-between px-2 py-1">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-300">
        {cat.name}
      </span>
      {items.length > 0 ? (
        <EyeToggle on={visible} onToggle={onToggle} title={visible ? "Hide layer" : "Show layer"} />
      ) : (
        <PhaseBadge phase={cat.phase} />
      )}
    </div>
  );
}
