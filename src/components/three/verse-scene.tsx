"use client";

/*
  The Rabbit Verse in 3D: a low-poly planet with one moon per life area.

  On the Overview the moons are data — a moon's size and brightness is that
  area's score — and tapping one opens the section. On the sign-in page the same
  world carries the running rabbit instead, whose picture is the one texture;
  everything else is primitives.

  Load it only through `verse.tsx`, which keeps Three.js out of every other
  page's bundle and handles missing WebGL.
*/

import { Suspense, useMemo, useRef } from "react";
import { POSES } from "@/components/mascot/poses";
import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

export interface Moon {
  key: string;
  /** 0–100. */
  score: number;
  color: string;
}

export interface VerseSceneProps {
  moons: Moon[];
  /** The area currently pointed at, here or in the list beside the scene. */
  active?: string | null;
  onActive?: (key: string | null) => void;
  onSelect?: (key: string) => void;
  rabbit?: boolean;
  /** False when off-screen, in a hidden tab, or under reduced motion. */
  animate: boolean;
}

const TILT = 0.38;
const noRaycast = () => null;

/** A star field that is identical on every render — no Math.random in React. */
const STARS = (() => {
  const count = 160;
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const d = 5 + ((i * 7919) % 100) / 25;
    out.set([Math.cos(a) * r * d, y * d, Math.sin(a) * r * d - 2], i * 3);
  }
  return out;
})();

function Planet({ rolling, children }: { rolling?: boolean; children?: React.ReactNode }) {
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!spin.current) return;
    // Under a runner facing right, the ground has to move left.
    if (rolling) spin.current.rotation.z += Math.min(dt, 0.05) * 0.55;
    else spin.current.rotation.y += Math.min(dt, 0.05) * 0.14;
  });

  // Push the vertices in and out a little so it reads as land, not a ball. The
  // offset depends only on position, so shared corners move together.
  const geometry = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * 5.1) * Math.cos(v.y * 4.3) * Math.sin(v.z * 4.7 + 1);
      v.multiplyScalar(1 + n * 0.07);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <group>
      <group ref={spin}>
        <mesh geometry={geometry} raycast={noRaycast}>
          <meshStandardMaterial color="#7c5cf0" emissive="#2a1a6b" emissiveIntensity={0.55} roughness={0.75} flatShading />
        </mesh>
      </group>
      <mesh scale={1.16} raycast={noRaycast}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshBasicMaterial color="#8b9bff" transparent opacity={0.09} side={THREE.BackSide} depthWrite={false} />
      </mesh>
      {children}
    </group>
  );
}

/**
 * The rabbit, running on top of the world while it rolls underneath. A sprite of
 * the character artwork, so it matches the mascot everywhere else in the app.
 */
const RUN = POSES.run;
const RUN_HEIGHT = 1.3;

function Rabbit() {
  const sprite = useRef<THREE.Sprite>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const map = useLoader(THREE.TextureLoader, RUN.src);
  const texture = useMemo(() => {
    const t = map.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [map]);

  useFrame(({ clock }) => {
    const hop = Math.abs(Math.sin(clock.elapsedTime * 5.2));
    const s = sprite.current;
    if (s) {
      s.position.y = 0.98 + hop * 0.13;
      s.scale.set((RUN_HEIGHT * RUN.width) / RUN.height * (1.03 - hop * 0.04), RUN_HEIGHT * (0.965 + hop * 0.05), 1);
      s.material.rotation = -0.05 + hop * 0.09;
    }
    shadow.current?.scale.setScalar(1 - hop * 0.3);
  });

  return (
    <>
      <mesh ref={shadow} position={[0, 1.05, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <circleGeometry args={[0.32, 24]} />
        <meshBasicMaterial color="#12082e" transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <sprite ref={sprite} center={[0.5, 0]} position={[0, 0.98, 0]} raycast={noRaycast} renderOrder={2} scale={[(RUN_HEIGHT * RUN.width) / RUN.height, RUN_HEIGHT, 1]}>
        <spriteMaterial map={texture} transparent toneMapped={false} />
      </sprite>
    </>
  );
}

function Orbiter({
  moon,
  index,
  count,
  active,
  onActive,
  onSelect,
}: {
  moon: Moon;
  index: number;
  count: number;
  active: boolean;
  onActive?: (key: string | null) => void;
  onSelect?: (key: string) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const radius = 1.62 + index * 0.27;
  const phase = (index / count) * Math.PI * 2 + 0.5;
  const strength = Math.max(0, Math.min(100, moon.score)) / 100;
  const size = 0.1 + strength * 0.13;

  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const a = phase + clock.elapsedTime * (0.26 - index * 0.035);
    g.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
    const target = active ? 1.45 : 1;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, target, 9, Math.min(dt, 0.05)));
  });

  const interactive = Boolean(onSelect);
  const enter = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onActive?.(moon.key);
  };

  return (
    <>
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <torusGeometry args={[radius, active ? 0.009 : 0.005, 6, 96]} />
        <meshBasicMaterial color={moon.color} transparent opacity={active ? 0.75 : 0.26} />
      </mesh>
      <group ref={ref} position={[Math.cos(phase) * radius, 0, Math.sin(phase) * radius]}>
        <mesh scale={size}>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial
            color={moon.color}
            emissive={moon.color}
            emissiveIntensity={0.12 + strength * 0.5 + (active ? 0.25 : 0)}
            roughness={0.55}
            flatShading
          />
        </mesh>
        {interactive && (
          // A larger invisible target: the moons are small and they move.
          <mesh
            scale={0.34}
            onPointerOver={enter}
            onPointerOut={() => onActive?.(null)}
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(moon.key);
            }}
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}
      </group>
    </>
  );
}

function World({ moons, active, onActive, onSelect, rabbit }: Omit<VerseSceneProps, "animate">) {
  const root = useRef<THREE.Group>(null);
  // The outermost orbit is ~5 units across; shrink to fit rather than clip it.
  const fit = useThree((s) => Math.min(1, s.viewport.width / 5.3));
  // Lean gently toward the pointer.
  useFrame(({ pointer }, dt) => {
    const g = root.current;
    if (!g) return;
    const step = Math.min(dt, 0.05);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, TILT - pointer.y * 0.12, 3, step);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.22, 3, step);
  });
  return (
    <group ref={root} scale={fit} rotation={[TILT, 0, 0]} position={[0, rabbit ? -0.4 : 0, 0]}>
      <Planet rolling={rabbit}>
        {rabbit && (
          <Suspense fallback={null}>
            <Rabbit />
          </Suspense>
        )}
      </Planet>
      {moons.map((m, i) => (
        <Orbiter
          key={m.key}
          moon={m}
          index={i}
          count={moons.length}
          active={active === m.key}
          onActive={onActive}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

export default function VerseScene({ animate, ...world }: VerseSceneProps) {
  return (
    <Canvas
      // Stopping the loop off-screen is what keeps this from costing battery.
      frameloop={animate ? "always" : "demand"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.2, 6.4], fov: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      // Vertical swipes that start on the scene must still scroll the page.
      style={{ touchAction: "pan-y", cursor: world.active && world.onSelect ? "pointer" : "auto" }}
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 5, 4]} intensity={2.4} />
      <pointLight position={[-5, -2, -3]} intensity={26} color="#61d7ff" />
      <points raycast={noRaycast}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[STARS, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#a9a4ff" size={0.045} transparent opacity={0.65} sizeAttenuation />
      </points>
      <World {...world} />
    </Canvas>
  );
}
