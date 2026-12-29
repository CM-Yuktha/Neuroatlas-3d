import { useStore, getStructure, STRUCTURE_IDS, CATEGORIES } from "../store/useStore";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-ink-700 px-4 py-3">
      <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-ink-300">
        {title}
      </h3>
      <div className="text-[13px] leading-relaxed text-ink-200">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return <span className="text-ink-300">—</span>;
  return (
    <ul className="list-inside list-disc space-y-1">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

function RelatedChip({ id }: { id: string }) {
  const select = useStore((s) => s.select);
  const known = STRUCTURE_IDS.has(id);
  if (!known) {
    return (
      <span
        title="Coming in a later phase"
        className="cursor-not-allowed rounded-full border border-ink-700 bg-ink-800 px-2.5 py-1 text-[11px] text-ink-300"
      >
        {id} ⏳
      </span>
    );
  }
  return (
    <button
      onClick={() => select(id)}
      className="rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] text-sky-300 transition-colors hover:bg-sky-500/25"
    >
      {getStructure(id)!.name}
    </button>
  );
}

export default function InfoPanel() {
  const panelOpen = useStore((s) => s.panelOpen);
  const selectedId = useStore((s) => s.selectedId);
  const s = getStructure(selectedId);
  const category = s ? CATEGORIES.find((c) => c.id === s.category) : null;

  return (
    <aside
      className={`${panelOpen ? "flex" : "hidden"} absolute inset-y-0 right-0 z-20 w-80 max-w-full shrink-0 flex-col border-l border-ink-700 bg-ink-900/95 backdrop-blur lg:static lg:bg-ink-900`}
    >
      {!s ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
          <div className="text-3xl">🧠</div>
          <p className="text-sm font-medium text-ink-200">No structure selected</p>
          <p className="text-xs leading-relaxed text-ink-300">
            Click a part of the 3D brain (or an item in the left tree) to open its
            anatomy, function and clinical notes here.
          </p>
        </div>
      ) : (
        <>
          <div className="border-b border-ink-700 px-4 py-3">
            <div className="mb-1 flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="text-[11px] uppercase tracking-widest text-ink-300">
                {category?.name}
              </span>
            </div>
            <h2 className="text-lg font-semibold leading-tight text-ink-100">{s.name}</h2>
            <p className="mt-0.5 text-xs italic text-ink-300">{s.latin}</p>
            {s.synonyms.length > 0 && (
              <p className="mt-1 text-[11px] text-ink-300">Also: {s.synonyms.join(", ")}</p>
            )}
            <p className="mt-2 text-[13px] leading-snug text-ink-200">{s.tagline}</p>
          </div>

          <div className="scroll-thin flex-1 overflow-y-auto">
            <Section title="Function — plain language">
              <p>{s.function.summary}</p>
            </Section>
            <Section title="Function — detail">
              <p>{s.function.detailed}</p>
            </Section>
            <Section title="Location & neighbours">
              <p>{s.location.description}</p>
              <div className="mt-2">
                <Bullets items={s.location.neighbours} />
              </div>
            </Section>
            <Section title="Connections">
              <p className="mb-1 text-ink-300">Inputs</p>
              <Bullets items={s.connections.inputs} />
              <p className="mb-1 mt-2 text-ink-300">Outputs</p>
              <Bullets items={s.connections.outputs} />
              <p className="mb-1 mt-2 text-ink-300">Key pathways</p>
              <Bullets items={s.connections.pathways} />
            </Section>
            <Section title="Blood supply">
              <p>{s.bloodSupply}</p>
            </Section>
            {s.innervation && (
              <Section title="Innervation">
                <p>{s.innervation}</p>
              </Section>
            )}
            <Section title="Clinical correlations">
              <div className="space-y-2.5">
                {s.clinical.map((c, i) => (
                  <div key={i} className="rounded-lg border border-ink-700 bg-ink-850 p-2.5">
                    <p className="text-[12px] font-semibold text-rose-300">{c.title}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-200">
                      {c.description}
                    </p>
                  </div>
                ))}
              </div>
            </Section>
            <Section title="Surgical notes (education only)">
              <p>{s.surgicalNotes}</p>
            </Section>
            <Section title="Related structures">
              <div className="flex flex-wrap gap-1.5">
                {s.related.map((r) => (
                  <RelatedChip key={r} id={r} />
                ))}
              </div>
            </Section>
            <Section title="References">
              <ul className="list-inside list-disc space-y-1 text-[12px] text-ink-300">
                {s.references.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
                <li>All wording in this app is original; books are cited as study references only.</li>
              </ul>
            </Section>
          </div>
        </>
      )}
    </aside>
  );
}
