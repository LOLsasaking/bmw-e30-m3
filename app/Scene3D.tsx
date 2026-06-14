"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, PerspectiveCamera, useGLTF, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { sampleColor, sampleNumber, track } from "./keyframes";

const CAM = "Cam Group_c96d35cd";
const PAINT = "d4cf5fad_d4cf5fad";
const CUBE_TOP = "Cube_3e620812";
const CUBE_MID = "Cube_54d0c78d";
const CUBE_BOT = "Cube_b5376402";

// scroll progress shared between DOM scroll and the r3f frame loop
const scrollState = { target: 0, current: 0 };

// scroll-fraction -> timeline-position, calibrated frame-by-frame against the
// original site (the source maps its Theatre.js timeline non-linearly to scroll)
const SCROLL_MAP: Array<[number, number]> = [
  [0, 0],
  [0.0827, 0.09],
  [0.1655, 0.12],
  [0.4136, 0.18],
  [0.4964, 0.24],
  [0.5791, 0.3],
  [0.6618, 0.45],
  [0.9927, 0.84],
  [1, 0.84],
];

function mapScroll(frac: number): number {
  if (frac <= 0) return 0;
  if (frac >= 1) return SCROLL_MAP[SCROLL_MAP.length - 1][1];
  for (let i = 0; i < SCROLL_MAP.length - 1; i++) {
    const [fa, pa] = SCROLL_MAP[i];
    const [fb, pb] = SCROLL_MAP[i + 1];
    if (frac >= fa && frac <= fb) {
      const t = (frac - fa) / (fb - fa);
      return pa + (pb - pa) * t;
    }
  }
  return SCROLL_MAP[SCROLL_MAP.length - 1][1];
}

function useScrollProgress() {
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollState.target = max > 0 ? mapScroll(window.scrollY / max) : 0;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
}

function Car({ progress }: { progress: React.MutableRefObject<number> }) {
  const gl = useThree((s) => s.gl);
  const ktx2 = useMemo(
    () => new KTX2Loader().setTranscoderPath("/basis/").detectSupport(gl),
    [gl],
  );
  const { scene } = useGLTF(
    "/assets/converted-model-1738406100451.glb",
    true,
    true,
    (loader) => (loader as unknown as GLTFLoader).setKTX2Loader(ktx2),
  );
  const paintMats = useMemo(() => {
    const mats: THREE.MeshStandardMaterial[] = [];
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of list) {
        if (m && m.name && m.name.toUpperCase().includes("PAINT")) {
          mats.push(m as THREE.MeshStandardMaterial);
        }
      }
    });
    return mats;
  }, [scene]);

  const col = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const c = sampleColor(track(PAINT, '["color"]'), progress.current, { r: 0.81, g: 0, b: 0 });
    col.setRGB(c.r, c.g, c.b, THREE.SRGBColorSpace);
    for (const m of paintMats) m.color.copy(col);
  });

  return <primitive object={scene} position={[0, -0.0063503366, 0]} rotation={[0, -Math.PI / 2, 0]} />;
}

function ShadowPlane() {
  const tex = useTexture("/assets/shadow.png");
  return (
    <mesh position={[0, 0.01, 0.036]} rotation={[-Math.PI / 2, 0, 0]} scale={[10.2728, 3.4146, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={tex} transparent opacity={1} depthWrite={false} />
    </mesh>
  );
}

function Stripes({ progress }: { progress: React.MutableRefObject<number> }) {
  const top = useRef<THREE.Mesh>(null);
  const mid = useRef<THREE.Mesh>(null);
  const bot = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const p = progress.current;
    const set = (ref: React.RefObject<THREE.Mesh | null>, key: string, base: [number, number, number]) => {
      if (!ref.current) return;
      ref.current.position.set(
        sampleNumber(track(key, '["position","x"]'), p, base[0]),
        sampleNumber(track(key, '["position","y"]'), p, base[1]),
        sampleNumber(track(key, '["position","z"]'), p, base[2]),
      );
    };
    set(top, CUBE_TOP, [0, 0.15, -0.2]);
    set(mid, CUBE_MID, [0, 0.1, 0]);
    set(bot, CUBE_BOT, [0, 0.05, 0.2]);
  });

  return (
    <group position={[0, -0.5, -2.2307522]} scale={[1, 1, 1.5]}>
      <mesh ref={top} scale={[-192.6368, 1, 0.2]}>
        <boxGeometry />
        <meshStandardMaterial color="#00a1ff" />
      </mesh>
      <mesh ref={mid} scale={[-192.6368, 1, 0.2]}>
        <boxGeometry />
        <meshStandardMaterial color="#1b12ff" />
      </mesh>
      <mesh ref={bot} scale={[-192.6368, 1, 0.2]}>
        <boxGeometry />
        <meshStandardMaterial color="#ff0000" />
      </mesh>
    </group>
  );
}

function Rig({ progress }: { progress: React.MutableRefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    // emulate the site's ~1.2s smooth scroll
    const k = 1 - Math.exp(-3.2 * dt);
    scrollState.current += (scrollState.target - scrollState.current) * k;
    progress.current = scrollState.current;

    const p = progress.current;
    const g = group.current;
    if (!g) return;
    g.position.set(
      sampleNumber(track(CAM, '["position","x"]'), p, -7.5897237),
      sampleNumber(track(CAM, '["position","y"]'), p, 0.6456914),
      sampleNumber(track(CAM, '["position","z"]'), p, 4.6488839),
    );
    g.rotation.set(
      sampleNumber(track(CAM, '["rotation","x"]'), p, 0),
      sampleNumber(track(CAM, '["rotation","y"]'), p, 0),
      sampleNumber(track(CAM, '["rotation","z"]'), p, 0),
    );
    const s = sampleNumber(track(CAM, '["scale","x"]'), p, 1);
    g.scale.set(
      s,
      sampleNumber(track(CAM, '["scale","y"]'), p, 1),
      sampleNumber(track(CAM, '["scale","z"]'), p, 1),
    );
  });

  return (
    <group ref={group} position={[-7.5897237, 0.6456914, 4.6488839]}>
      <PerspectiveCamera makeDefault fov={10} near={0.1} far={1000} />
    </group>
  );
}

function SpotRig() {
  const light = useRef<THREE.SpotLight>(null);
  const { scene } = useThree();
  useEffect(() => {
    if (!light.current) return;
    light.current.target.position.set(0, 0, 0);
    scene.add(light.current.target);
  }, [scene]);
  return (
    <spotLight
      ref={light}
      position={[-2.9815267, 2.8238591, 0]}
      intensity={25}
      angle={Math.PI / 2}
      penumbra={0.5}
      decay={1.2}
      color="#ffffff"
    />
  );
}

export default function Scene3D() {
  useScrollProgress();
  const progress = useRef(0);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 0 }}>
      <Canvas dpr={[1, 2]} gl={{ antialias: true }}>
        <color attach="background" args={["#ffe5e5"]} />
        <fog attach="fog" args={["#ffe5e5", 20, 50]} />
        <ambientLight intensity={0.7} />
        <SpotRig />
        <Rig progress={progress} />
        <Suspense fallback={null}>
          <Environment files="/assets/studio-small-08-2k-1-.hdr" />
          <Car progress={progress} />
          <ShadowPlane />
        </Suspense>
        <mesh position={[0, -0.01, 0]} rotation={[-1.570796326, 0, 0]} scale={[200, 100, 1]}>
          <planeGeometry />
          <meshStandardMaterial color="#ffe5e5" />
        </mesh>
        <Stripes progress={progress} />
      </Canvas>
    </div>
  );
}
