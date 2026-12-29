import { Component, memo, Suspense, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Line, OrbitControls, useGLTF } from "@react-three/drei";
import { ArrowRight, Brain, Info, RotateCcw, Rotate3D } from "lucide-react";
import { Vector3, type Mesh } from "three";
import { CHAIN, MUSE } from "./signal";
import { Dialog } from "./Dialog";
import { getStructure, useStore } from "../store/useStore";

// Approximate scalp landmarks in atlas display coordinates. The 10–20
// positions use the project's fsaverage transform. No inverse solution.
type Point = [number, number, number];
const landmarks: Record<string, Point> = {
  Fp1: [-23, -1, 78], F7: [-55, -3, 45], T7: [-65, -5, -1], P7: [-57, -5, -48], O1: [-22, -4, -78],
  F3: [-38, 36, 52], C3: [-52, 52, -3], P3: [-40, 36, -54],
  Fz: [0, 54, 56], Cz: [0, 78, -3], Pz: [1, 53, -56],
  TP9: [-66, -28, -26], AF7: [-43, -2, 65], AF8: [43, -2, 65], TP10: [66, -28, -26],
};
const guides = [["Fp1","F3","C3","P3","O1"],["F7","F3","Fz"],["T7","C3","Cz"],["P7","P3","Pz"],["Fz","Cz","Pz"]];
const views: Record<string, Point> = { Left: [-265, 61, 0], Top: [0, 300, .1], Front: [0, 60, 280] };
const template = `${import.meta.env.BASE_URL}meshes/eeg-template.glb`;
let canRender: boolean | undefined;

export function supports3D() {
  if (canRender === undefined) {
    try {
      const test = document.createElement("canvas").getContext("webgl2");
      canRender = !!test;
      test?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { canRender = false; }
  }
  return canRender;
}
if (supports3D()) useGLTF.preload(template, false);

function View({ view, reset }: { view: string; reset: number }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    camera.position.set(...views[view]);
    camera.zoom = Math.min((size.width - 48) / 156,
      view === "Top" ? (size.height - 36) / 156 : size.height / 143);
    camera.lookAt(0, 7, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, view, reset, invalidate]);
  return <OrbitControls key={`${view}-${reset}`} target={[0, 7, 0]} enablePan={false} enableZoom={false}
    enableDamping dampingFactor={.12} rotateSpeed={.65} />;
}

const BrainSurface = memo(function BrainSurface({onReady}: {onReady: (ready: boolean) => void}) {
  const { nodes } = useGLTF(template, false);
  useLayoutEffect(() => { onReady(true); }, [onReady]);
  return <>
    <hemisphereLight args={["#dfeaff","#576186",1.15]} />
    <directionalLight color="#ecf1ff" intensity={2.45} position={[-2, 5, 3]} />
    <directionalLight color="#56e2ed" intensity={1.55} position={[-1, 1, -4]} />
    <directionalLight color="#8998ff" intensity={1.25} position={[4, 1, 1]} />
    {["cortex", "posterior"].map((name, i) => <mesh key={name} geometry={(nodes[name] as Mesh).geometry}>
      <meshStandardMaterial color={i ? "#626f93" : "#909ec7"} roughness={.62} emissive="#111d36" emissiveIntensity={.65} />
    </mesh>)}
  </>;
});

interface MapProps {
  selected: string;
  onSelect: (sensor: string) => void;
  flags?: string[];
}

function ContactNotes({id,close}: {id: string; close: () => void}) {
  const frontal = ["Fp1","F7","AF7","AF8"].includes(id);
  const ear = id === "TP9" || id === "TP10";
  const region = getStructure(frontal ? "frontal-lobe" : id === "O1" ? "occipital-lobe"
    : id === "P7" ? "parietal-lobe" : "temporal-lobe")!;
  const position = frontal ? "near the forehead" : ear ? "behind the ear"
    : id === "O1" ? "at the back of the head" : id === "P7" ? "on the posterior side of the scalp" : "near the temple";
  const side = ["AF8","TP10"].includes(id) ? "right" : "left";
  function openAtlas() {
    useStore.getState().select(region.id);
    location.hash = "atlas";
  }
  return <Dialog title={`Scalp contact · ${id}`} close={close}>
    <p>This schematic places {id} {position} on the {side}. The label stays visible when the contact rotates behind the brain.</p>
    <h3>What to look for</h3>
    <p>{frontal ? "Eye movements can produce large, slow deflections here. Compare them with the other channels and check synchronized eye recordings if available."
      : ear || id === "T7" ? "Muscles around the jaw and scalp can add irregular fast activity. Movement observations or independent muscle recordings can help check the source."
      : "Inspect whether a rhythm repeats over several cycles and changes across neighboring contacts. Posterior rhythms can change with eye opening."}</p>
    <p>{MUSE.includes(id) ? "The four Muse channels use the device's recording reference. They cannot reproduce the tutor’s five-electrode clinical chain."
      : "Highlighted bipolar rows include this electrode. Its voltage is added when it appears first and subtracted when it appears second."}</p>
    <p className="notice">The anatomy link is for orientation. A scalp voltage mixes multiple sources and cannot establish activation in the illustrated lobe.</p>
    <button className="primary" onClick={openAtlas}>Explore {region.name.toLowerCase()} <ArrowRight/></button>
  </Dialog>;
}

// Keep the interactive labels in the parent React tree. Projecting on each
// rendered frame keeps keyboard focus and selection intact while rotating.
function Sensors({ names, overlay }: { names: string[]; overlay: RefObject<HTMLDivElement | null> }) {
  const muse = names === MUSE;
  const line = useMemo(() => {
    const points = names.map(id => landmarks[id]);
    if (muse) points.splice(2, 0, [0, 0, 83]);
    return points;
  }, [names, muse]);
  const point = useMemo(() => new Vector3(), []);
  useFrame(({camera, size}) => {
    camera.updateMatrixWorld();
    names.forEach((name, i) => {
      const button = overlay.current?.children[i] as HTMLButtonElement | undefined;
      if (!button) return;
      point.set(...landmarks[name]).project(camera);
      const x = Math.min(size.width - 22, Math.max(22, (1 + point.x) * size.width / 2));
      const y = Math.min(size.height - 17, Math.max(17, (1 - point.y) * size.height / 2));
      button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      button.style.zIndex = `${Math.round((1 - point.z) * 100)}`;
    });
  });
  return <>
    {!muse && guides.map((ids, i) =>
      <Line key={i} points={ids.map(k => landmarks[k])} color="#b0d1fb" opacity={.55}
        transparent dashed dashSize={2.1} gapSize={1.8} lineWidth={1.1} />)}
    {!muse && ["F3","C3","P3","Fz","Cz","Pz"].map(id =>
      <mesh key={id} position={landmarks[id]}>
        <sphereGeometry args={[1.35, 12, 12]} /><meshBasicMaterial color="#bfdbff" />
      </mesh>)}
    <Line points={line} color="#5cedd1" transparent opacity={.88} lineWidth={2.1} />
  </>;
}

class RenderBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Projection({ selected, onSelect, flags }: MapProps) {
  return <div className="flatMap">
    <div className="flatHead">
      {(flags ? MUSE : CHAIN).map((id, i) => {
        const [x,,z] = landmarks[id];
        return <button key={id} className={`electrode ${flags?.[i] ? "warn" : ""}`}
          style={{left:`${50 + .56*x}%`,top:`${50 - .49*z}%`}} aria-pressed={id === selected}
          onClick={() => onSelect(id)}>{id}</button>;
      })}
    </div>
    <small>Top view · Front of head ↑</small>
  </div>;
}

export default memo(function BrainMap(props: MapProps) {
  const initial = props.flags ? "Top" : "Left";
  const [view, setView] = useState(initial);
  const [reset, setReset] = useState(0);
  const [webgl] = useState(supports3D);
  const [ready, setReady] = useState(false);
  const [details, setDetails] = useState(false);
  const overlay = useRef<HTMLDivElement>(null);
  const names = props.flags ? MUSE : CHAIN;
  const fallback = <Projection {...props} />;
  return <section className="panel brainPanel">
    <div className="panelHead">
      <h2><Brain />Electrode map</h2>
      <span className="chip mapType">{props.flags ? "Muse · 4" : "10–20"}</span>
      <button className="linkBtn push" title={`About ${props.selected}`} onClick={() => setDetails(true)}>
        {props.selected}<Info/></button>
      {webgl && <button className="iconBtn" title="Reset rotation" aria-label="Reset rotation"
        onClick={() => { setView(initial); setReset(reset+1); }}><RotateCcw /></button>}
    </div>
    <div className="brainField">
      <RenderBoundary fallback={fallback}>
        {webgl ? <>
          <Canvas orthographic frameloop="demand" dpr={[1, 1.75]}
            camera={{position: views[initial], near: .1, far: 1000}}>
            <View view={view} reset={reset} />
            <Suspense fallback={null}>
              <BrainSurface onReady={setReady}/>
              <Sensors names={names} overlay={overlay}/>
            </Suspense>
          </Canvas>
          {!ready && <span className="rendering" role="status">Loading anatomy…</span>}
          <div className="mapOverlay" ref={overlay} style={{visibility:ready ? "visible" : "hidden"}}>
            {names.map((id, c) => <button key={id} className={`electrode ${props.flags?.[c] ? "warn" : ""}`}
              aria-pressed={id === props.selected} title={`${id} · ${props.flags?.[c] || "Select sensor"}`}
              onClick={() => props.onSelect(id)}>{id}</button>)}
          </div>
        </> : fallback}
      </RenderBoundary>
    </div>
    <div className="panelFoot brainFoot">
      <span className="muted line"><Rotate3D />{webgl ? "Drag to rotate" : "Scalp schematic"}</span>
      {webgl && <div className="segments">
        {[initial, props.flags ? "Front" : "Top"].map(v => <button key={v} aria-pressed={view === v}
          onClick={() => {setView(v); setReset(reset+1);}}>{v}</button>)}
      </div>}
    </div>
    {details && <ContactNotes id={props.selected} close={() => setDetails(false)}/>}
  </section>;
});
