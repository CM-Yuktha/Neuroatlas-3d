import * as THREE from "three";

/** Layer/category ids — one per "view mode" in the roadmap. */
export type CategoryId =
  | "lobes"
  | "gyri"
  | "brodmann"
  | "deep"
  | "brainstem-cerebellum"
  | "ventricles"
  | "tracts"
  | "vessels"
  | "cranial-nerves";

export interface Category {
  id: CategoryId;
  name: string;
  /** Phase in which this category gets a full 3D layer + toggles. */
  phase: 1 | 2 | 3 | 4;
}

/** One primitive part of a placeholder mesh. */
export interface PlaceholderPart {
  /**
   * Supported procedural shapes. "tube" draws a smooth curve through `path`
   * (used for tracts, vessels and cranial nerves).
   */
  shape: "sphere" | "box" | "capsule" | "cylinder" | "tube";
  /** Position of the part centre, model units (≈ mm, see README). */
  position: [number, number, number];
  /**
   * sphere: ellipsoid radii [x,y,z]; box: size [x,y,z];
   * capsule/cylinder: [radius, length]; cylinder uses [radiusTop, radiusBottom, length];
   * tube: [radius, 0, 0]
   */
  size: [number, number, number];
  /** Euler rotation in degrees (not used by "tube"). */
  rotation?: [number, number, number];
  /** For "tube": Catmull-Rom waypoints [[x,y,z], …]. */
  path?: [number, number, number][];
}

export interface ClinicalNote {
  title: string;
  description: string;
}

/** One entry in /data/structures.json (shape documented in README + data/TEMPLATE.md). */
export interface Structure {
  id: string;
  name: string;
  synonyms: string[];
  latin: string;
  category: CategoryId;
  color: string;
  /** Short one-liner shown in tooltips/tree. */
  tagline: string;
  function: { summary: string; detailed: string };
  location: { description: string; neighbours: string[] };
  connections: { inputs: string[]; outputs: string[]; pathways: string[] };
  bloodSupply: string;
  innervation?: string;
  clinical: ClinicalNote[];
  surgicalNotes: string;
  related: string[];
  references: string[];
  /** Extra keywords for the phase-3 search index. */
  keywords: string[];
  /** Procedural stand-in geometry, used until a real mesh is dropped in /public/meshes. */
  placeholder: { parts: PlaceholderPart[] };
}

/** Manifest file at /public/meshes/manifest.json — list real GLB files here. */
export interface MeshManifest {
  structures: string[];
}

export const AXES_DOC =
  "Model axes: +X = anatomical right, +Y = superior, +Z = anterior (front of the brain).";

/** Cut-plane modes for the slice tool. */
export type SliceMode = "none" | "axial" | "coronal" | "sagittal";

/** Slider ranges per slice mode ([min, max] in model units). */
export const SLICE_RANGES: Record<Exclude<SliceMode, "none">, [number, number]> = {
  axial: [-60, 60],
  coronal: [-80, 80],
  sagittal: [-60, 60],
};
