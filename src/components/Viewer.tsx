import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { STRUCTURES, useStore, getStructure } from "../store/useStore";
import { StructureMesh, useMeshManifest } from "../loaders/meshLoader";
import type { PlaceholderPart, Structure } from "../types";

const FOCUS_DISTANCE = 110;

type ClippingMaterial = THREE.Material & { clippingPlanes?: THREE.Plane[] };

/** Centre point of one placeholder part (position, or path midpoint for tubes). */
function partCenter(part: PlaceholderPart): THREE.Vector3 {
  if (part.path && part.path.length > 0) {
    const v = new THREE.Vector3();
    part.path.forEach((p) => v.add(new THREE.Vector3(...p)));
    return v.divideScalar(part.path.length);
  }
  return new THREE.Vector3(...part.position);
}

/** Centroid of a structure's placeholder parts — used for explode + focus. */
function centroidOf(s: Structure): THREE.Vector3 {
  const parts = s.placeholder.parts;
  if (parts.length === 0) return new THREE.Vector3();
  const c = new THREE.Vector3();
  parts.forEach((p) => c.add(partCenter(p)));
  return c.divideScalar(parts.length);
}

function BrainStructure({ structure, hasGLB }: { structure: Structure; hasGLB: boolean }) {
  const selectedId = useStore((s) => s.selectedId);
  const hoveredId = useStore((s) => s.hoveredId);
  const opacity = useStore((s) => s.opacity);
  const explode = useStore((s) => s.explode);
  const hover = useStore((s) => s.hover);
  const select = useStore((s) => s.select);

  const isSelected = selectedId === structure.id;
  const isHovered = hoveredId === structure.id;
  const active = isSelected || isHovered;

  const centroid = useMemo(() => centroidOf(structure), [structure]);
  const explodeOffset = useMemo(() => {
    const dir = centroid.clone();
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    return dir.normalize().multiplyScalar(explode * 70);
  }, [centroid, explode]);

  return (
    <group position={explodeOffset}>
      <group
        onPointerOver={(e) => {
          e.stopPropagation();
          hover(structure.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hover(null);
          document.body.style.cursor = "auto";
        }}
        onClick={(e) => {
          e.stopPropagation();
          select(structure.id);
        }}
      >
        <StructureMesh
          structure={structure}
          hasGLB={hasGLB}
          material={{
            color: structure.color,
            opacity: active ? 1 : opacity,
            emissive: active ? structure.color : "#000000",
            emissiveIntensity: isSelected ? 0.5 : isHovered ? 0.28 : 0,
          }}
        />
      </group>
    </group>
  );
}

/**
 * Animates the camera target/distance when the selection changes or a reset is
 * requested, then leaves the controls alone so the user orbits freely.
 */
function CameraRig() {
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const camera = useThree((s) => s.camera);
  const selectedId = useStore((s) => s.selectedId);
  const resetRequested = useStore((s) => s.resetViewRequested);

  const anim = useRef<{
    t: number;
    fromTarget: THREE.Vector3;
    fromPos: THREE.Vector3;
    toTarget: THREE.Vector3;
    toPos: THREE.Vector3;
  } | null>(null);
  const lastSel = useRef<string | null | undefined>(undefined);
  const lastReset = useRef(resetRequested);

  useEffect(() => {
    if (!controls) return;
    const isReset = resetRequested !== lastReset.current;
    lastReset.current = resetRequested;
    if (selectedId === lastSel.current && !isReset) return;
    lastSel.current = selectedId;

    const structure = getStructure(selectedId);
    const toTarget = structure ? centroidOf(structure) : new THREE.Vector3(0, 0, 0);
    const dist = structure ? FOCUS_DISTANCE : 260;

    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 1e-6) dir.set(0, 0.25, 1);
    dir.normalize();

    anim.current = {
      t: 0,
      fromTarget: controls.target.clone(),
      fromPos: camera.position.clone(),
      toTarget,
      toPos: toTarget.clone().add(dir.multiplyScalar(dist)),
    };
  }, [selectedId, resetRequested, controls, camera]);

  useFrame((_, dt) => {
    const a = anim.current;
    if (!a || !controls) return;
    a.t = Math.min(1, a.t + dt / 0.8);
    const e = 1 - Math.pow(1 - a.t, 3); // easeOutCubic
    controls.target.lerpVectors(a.fromTarget, a.toTarget, e);
    camera.position.lerpVectors(a.fromPos, a.toPos, e);
    controls.update();
    if (a.t >= 1) anim.current = null;
  });

  return null;
}

/** Applies the slice/clipping plane to every material in the scene. */
function SliceController() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const mode = useStore((s) => s.sliceMode);
  const pos = useStore((s) => s.slicePos);

  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  useEffect(() => {
    const plane = new THREE.Plane();
    if (mode === "axial") {
      // Keep y <= pos (slice down from the top)
      plane.normal.set(0, -1, 0);
      plane.constant = pos;
    } else if (mode === "sagittal") {
      // Keep x >= pos (view the cut from the right side)
      plane.normal.set(1, 0, 0);
      plane.constant = -pos;
    } else if (mode === "coronal") {
      // Keep z <= pos (view the cut from the front)
      plane.normal.set(0, 0, -1);
      plane.constant = pos;
    } else {
      return;
    }

    const planes = [plane];
    const apply = (list: THREE.Plane[] | null) => {
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || mesh.name === "slice-guide") return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const cm = m as ClippingMaterial;
          cm.clippingPlanes = list ?? [];
        });
      });
    };
    apply(planes);
    return () => apply(null);
  }, [mode, pos, scene]);

  return null;
}

/** Translucent guide plane shown at the cut position. */
function SliceGuide() {
  const mode = useStore((s) => s.sliceMode);
  const pos = useStore((s) => s.slicePos);
  if (mode === "none") return null;

  const rotation: [number, number, number] =
    mode === "axial"
      ? [-Math.PI / 2, 0, 0]
      : mode === "sagittal"
        ? [0, -Math.PI / 2, 0]
        : [0, 0, 0];
  const position: [number, number, number] =
    mode === "axial" ? [0, pos, 0] : mode === "sagittal" ? [pos, 0, 0] : [0, 0, pos];

  return (
    <mesh name="slice-guide" position={position} rotation={rotation}>
      <planeGeometry args={[260, 260]} />
      <meshBasicMaterial
        color="#7dd3fc"
        transparent
        opacity={0.08}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function Viewer() {
  const background = useStore(s => s.dark ? "#0b0e14" : "#d9e5f2");
  const manifest = useMeshManifest();
  const glbSet = useMemo(() => new Set(manifest), [manifest]);
  const visible = useStore((s) => s.visible);
  const hidden = useStore((s) => s.hidden);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);

  const shownStructures = useMemo(
    () => STRUCTURES.filter((s) => visible[s.category] && !hidden[s.id]),
    [visible, hidden],
  );

  return (
    <div
      className="relative h-full w-full"
      onPointerMove={(e) => {
        const hovered = getStructure(useStore.getState().hoveredId);
        setTip(hovered ? { x: e.clientX, y: e.clientY, text: hovered.name } : null);
      }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 55, 250], fov: 45, near: 1, far: 2000 }}
      >
        <color attach="background" args={[background]} />
        <fog attach="fog" args={[background, 700, 1500]} />

        <ambientLight intensity={0.55} />
        <hemisphereLight args={["#bcd0ff", "#2a1f1a", 0.5]} />
        <directionalLight position={[120, 180, 120]} intensity={1.4} castShadow />
        <directionalLight position={[-140, -40, -120]} intensity={0.4} />

        <Suspense fallback={null}>
          {shownStructures.map((s) => (
            <BrainStructure key={s.id} structure={s} hasGLB={glbSet.has(s.id)} />
          ))}
        </Suspense>

        <SliceController />
        <SliceGuide />

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={40}
          maxDistance={700}
        />
        <CameraRig />
      </Canvas>

      {tip && (
        <div
          className="pointer-events-none fixed z-40 -translate-x-1/2 -translate-y-[130%] rounded-md border border-ink-600 bg-ink-900/90 px-2.5 py-1 text-xs font-medium text-ink-100 shadow-lg backdrop-blur"
          style={{ left: tip.x, top: tip.y - 12 }}
        >
          {tip.text}
        </div>
      )}
    </div>
  );
}
