import { useEffect, useMemo, useState, Component, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  DoubleSide,
  Vector3,
} from "three";
import type { PlaceholderPart, Structure } from "../types";

const MESH_BASE = `${import.meta.env.BASE_URL}meshes/`;

/**
 * Fetches /meshes/manifest.json. Any structure id listed there is expected to
 * have a real mesh file at /meshes/<id>.glb — the loader uses it instead of the
 * procedural placeholder. A missing/broken manifest simply yields [].
 */
export function useMeshManifest(): string[] {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    fetch(`${MESH_BASE}manifest.json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ structures: string[] }>) : Promise.reject()))
      .then((m) => alive && setIds(m.structures ?? []))
      .catch(() => alive && setIds([]));
    return () => {
      alive = false;
    };
  }, []);
  return ids;
}

/** Error boundary so a corrupt/missing GLB falls back to the placeholder. */
class SafeBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("[mesh] falling back to placeholder:", error);
  }
  render() {
    return this.state.err ? this.props.fallback : this.props.children;
  }
}

/**
 * Renders one real mesh (GLB) from /meshes/<id>.glb, restyled with the
 * structure's material props so hover, selection, the opacity slider and the
 * clipping plane all behave exactly like on placeholder geometry.
 */
function GLBPart({ id, material }: { id: string; material: MaterialProps }) {
  const { scene } = useGLTF(`${MESH_BASE}${id}.glb`);

  // Clone once per loaded scene and swap every mesh's material for one we own.
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    const owned: MeshStandardMaterial[] = [];
    c.traverse((o) => {
      const mesh = o as import("three").Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const m = new MeshStandardMaterial({
        roughness: 0.55,
        metalness: 0.05,
        side: DoubleSide,
        transparent: true,
      });
      mesh.material = m;
      owned.push(m);
    });
    (c.userData as { ownedMaterials?: MeshStandardMaterial[] }).ownedMaterials = owned;
    return c;
  }, [scene]);

  // Push the current material props onto the owned materials.
  useMemo(() => {
    const owned =
      (cloned.userData as { ownedMaterials?: MeshStandardMaterial[] }).ownedMaterials ?? [];
    for (const m of owned) {
      m.color.set(material.color);
      m.emissive.set(material.emissive);
      m.emissiveIntensity = material.emissiveIntensity;
      m.opacity = material.opacity;
      m.depthWrite = material.opacity > 0.85;
      m.needsUpdate = true;
    }
  }, [cloned, material]);

  return <primitive object={cloned} />;
}

export interface MaterialProps {
  color: string;
  opacity: number;
  emissiveIntensity: number;
  emissive: string;
}

function usePartGeometry(part: PlaceholderPart) {
  return useMemo(() => {
    const [a, b, c] = part.size;
    switch (part.shape) {
      case "box":
        return new BoxGeometry(a, b, c);
      case "capsule":
        return new CapsuleGeometry(a, Math.max(b - 2 * a, 0.1), 6, 18);
      case "cylinder":
        return new CylinderGeometry(a, b, c, 24);
      case "tube": {
        const pts = (part.path ?? [part.position]).map((p) => new Vector3(...p));
        const curve = new CatmullRomCurve3(pts, false, "catmullrom", 0.5);
        return new TubeGeometry(curve, Math.max(24, pts.length * 6), a, 8, false);
      }
      case "sphere":
      default:
        return new SphereGeometry(1, 36, 24);
    }
  }, [part]);
}

/** Procedural stand-in geometry for one part of a structure. */
function PlaceholderMesh({ part, material }: { part: PlaceholderPart; material: MaterialProps }) {
  const geometry = usePartGeometry(part);

  const scale: [number, number, number] =
    part.shape === "sphere" ? part.size : [1, 1, 1];
  const rotation: [number, number, number] = (part.rotation ?? [0, 0, 0]).map(
    (d) => (d * Math.PI) / 180,
  ) as [number, number, number];

  return (
    <mesh geometry={geometry} scale={scale} rotation={rotation} castShadow receiveShadow>
      <meshStandardMaterial
        color={material.color}
        emissive={material.emissive}
        emissiveIntensity={material.emissiveIntensity}
        transparent
        opacity={material.opacity}
        roughness={0.55}
        metalness={0.05}
        side={DoubleSide}
        depthWrite={material.opacity > 0.85}
      />
    </mesh>
  );
}

/**
 * Renders a structure from a real GLB (if listed in the manifest) or from its
 * procedural placeholder definition. `material` styles both, so real meshes
 * highlight on hover/selection and respect the opacity slider too.
 */
export function StructureMesh({
  structure,
  hasGLB,
  material,
}: {
  structure: Structure;
  hasGLB: boolean;
  material: MaterialProps;
}) {
  const placeholder = (
    <>
      {structure.placeholder.parts.map((part, i) => (
        <PlaceholderMesh key={i} part={part} material={material} />
      ))}
    </>
  );

  if (!hasGLB) return placeholder;

  return (
    <SafeBoundary fallback={placeholder}>
      <GLBPart id={structure.id} material={material} />
    </SafeBoundary>
  );
}
