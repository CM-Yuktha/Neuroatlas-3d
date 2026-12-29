import { create } from "zustand";
import rawStructures from "../data/structures.json";
import type { Category, CategoryId, SliceMode, Structure } from "../types";

export const STRUCTURES = rawStructures as Structure[];
export const STRUCTURE_IDS = new Set(STRUCTURES.map((s) => s.id));

export const CATEGORIES: Category[] = [
  { id: "lobes", name: "Lobes", phase: 1 },
  { id: "gyri", name: "Gyri & sulci", phase: 2 },
  { id: "brodmann", name: "Brodmann areas", phase: 2 },
  { id: "deep", name: "Deep structures", phase: 1 },
  { id: "brainstem-cerebellum", name: "Brainstem & cerebellum", phase: 1 },
  { id: "ventricles", name: "Ventricles & CSF", phase: 2 },
  { id: "tracts", name: "White matter tracts", phase: 3 },
  { id: "vessels", name: "Blood supply", phase: 4 },
  { id: "cranial-nerves", name: "Cranial nerves", phase: 4 },
];

interface AtlasState {
  selectedId: string | null;
  hoveredId: string | null;
  opacity: number;
  explode: number;
  /** Per-layer (category) visibility toggles. */
  visible: Record<CategoryId, boolean>;
  /** Per-structure hidden overrides (win over the layer toggle). */
  hidden: Record<string, boolean>;
  sliceMode: SliceMode;
  slicePos: number;
  sidebarOpen: boolean;
  panelOpen: boolean;
  dark: boolean;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setOpacity: (v: number) => void;
  setExplode: (v: number) => void;
  toggleLayer: (id: CategoryId) => void;
  /** Show/hide one structure; returns true if now visible. */
  toggleHidden: (id: string) => void;
  /** Clear every per-structure hidden flag. */
  showAll: () => void;
  setSliceMode: (m: SliceMode) => void;
  setSlicePos: (v: number) => void;
  toggleSidebar: () => void;
  togglePanel: () => void;
  toggleDark: () => void;
  /** Reset selection-dependent view state (used by the reset button / R key). */
  resetViewRequested: number;
  requestResetView: () => void;
}

const DEFAULT_VISIBLE: Record<CategoryId, boolean> = {
  lobes: true,
  gyri: false,
  brodmann: false,
  deep: true,
  "brainstem-cerebellum": true,
  ventricles: false,
  tracts: false,
  vessels: false,
  "cranial-nerves": false,
};
const compact = () => window.matchMedia("(max-width: 1023px)").matches;

export const useStore = create<AtlasState>((set) => ({
  selectedId: null,
  hoveredId: null,
  opacity: 0.9,
  explode: 0,
  visible: DEFAULT_VISIBLE,
  hidden: {},
  sliceMode: "none",
  slicePos: 0,
  sidebarOpen: !compact(),
  panelOpen: !compact(),
  dark: true,
  resetViewRequested: 0,
  select: (id) => set((s) => {
    const entry = getStructure(id);
    if (!entry) return { selectedId:null, panelOpen:compact() ? false : s.panelOpen };
    const hidden = {...s.hidden};
    delete hidden[entry.id];
    return {
      selectedId: entry.id, panelOpen:true, hidden,
      visible:{...s.visible, [entry.category]:true}, sidebarOpen:compact() ? false : s.sidebarOpen,
    };
  }),
  hover: (id) =>
    set({ hoveredId: id && STRUCTURE_IDS.has(id) ? id : null }),
  setOpacity: (v) => set({ opacity: v }),
  setExplode: (v) => set({ explode: v }),
  toggleLayer: (id) =>
    set((s) => ({ visible: { ...s.visible, [id]: !s.visible[id] } })),
  toggleHidden: (id) =>
    set((s) => {
      if (!STRUCTURE_IDS.has(id)) return s;
      const hidden = { ...s.hidden };
      if (hidden[id]) delete hidden[id];
      else hidden[id] = true;
      return { hidden };
    }),
  showAll: () => set({ hidden: {} }),
  setSliceMode: (m) => set({ sliceMode: m, slicePos: 0 }),
  setSlicePos: (v) => set({ slicePos: v }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen, panelOpen:compact() ? false : s.panelOpen })),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen, sidebarOpen:compact() ? false : s.sidebarOpen })),
  toggleDark: () =>
    set((s) => {
      const dark = !s.dark;
      document.documentElement.classList.toggle("dark", dark);
      return { dark };
    }),
  requestResetView: () =>
    set((s) => ({ resetViewRequested: s.resetViewRequested + 1 })),
}));

export function getStructure(id: string | null): Structure | null {
  if (!id) return null;
  return STRUCTURES.find((s) => s.id === id) ?? null;
}
