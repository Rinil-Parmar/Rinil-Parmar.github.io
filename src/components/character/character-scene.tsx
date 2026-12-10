"use client";

import { useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, type ThreeElements } from "@react-three/fiber";
import { RoundedBox, ContactShadows } from "@react-three/drei";
import * as THREE from "three";

// Normalized pointer (-1..1) for the decorative hero or standalone lab.
export type PointerState = { x: number; y: number; pressed: boolean };

// Palette (matches the Engineering Studio tokens).
const GRAPHITE = "#1b1e22";
const GRAPHITE_LIGHT = "#2a2f35";
const MINT = "#4adecd";
const VISOR = "#0e0f11";

function Robot({
  pressed,
  reducedMotion,
  external,
}: {
  pressed: boolean;
  reducedMotion: boolean;
  external?: RefObject<PointerState | null>;
}) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const leftEye = useRef<THREE.Mesh>(null);
  const rightEye = useRef<THREE.Mesh>(null);
  const antenna = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    // Use the window-driven pointer when provided (click-through companion),
    // otherwise the canvas's own pointer (standalone /lab).
    // Cursor-follow is user-initiated, so it stays on even under reduced
    // motion; only the autonomous idle bob/pulse below is suppressed.
    const ext = external?.current;
    const px = ext ? ext.x : state.pointer.x;
    const py = ext ? ext.y : state.pointer.y;
    const isPressed = ext ? ext.pressed : pressed;

    // Head turns toward the cursor, clamped and smoothed.
    if (head.current) {
      const targetY = px * 0.6;
      const targetX = -py * 0.4;
      head.current.rotation.y = THREE.MathUtils.lerp(
        head.current.rotation.y,
        targetY,
        1 - Math.pow(0.001, delta),
      );
      head.current.rotation.x = THREE.MathUtils.lerp(
        head.current.rotation.x,
        targetX,
        1 - Math.pow(0.001, delta),
      );
    }

    // Whole body leans slightly and bobs (idle "breathing").
    if (root.current) {
      root.current.rotation.y = THREE.MathUtils.lerp(
        root.current.rotation.y,
        px * 0.18,
        1 - Math.pow(0.01, delta),
      );
      // Idle bob is autonomous motion — skip it under reduced motion.
      root.current.position.y = reducedMotion ? -0.1 : Math.sin(t * 1.1) * 0.025 - 0.1;
    }

    // Eyes brighten and narrow when pressed (a little "focus").
    const targetScaleY = isPressed ? 0.45 : 1;
    const targetEmissive = isPressed ? 3.2 : 1.6;
    for (const eye of [leftEye.current, rightEye.current]) {
      if (!eye) continue;
      eye.scale.y = THREE.MathUtils.lerp(eye.scale.y, targetScaleY, 0.25);
      const mat = eye.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = THREE.MathUtils.lerp(
        mat.emissiveIntensity,
        targetEmissive,
        0.2,
      );
    }

    // Antenna light pulses (autonomous — hold steady under reduced motion).
    if (antenna.current) {
      const mat = antenna.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = reducedMotion ? 1.5 : 1.5 + Math.sin(t * 1.5) * 0.2;
    }
  });

  const eyeMaterial: ThreeElements["meshStandardMaterial"] = {
    color: MINT,
    emissive: MINT,
    emissiveIntensity: 1.6,
    toneMapped: false,
  };

  return (
    <group ref={root} position={[0, -0.1, 0]}>
      <group ref={head} position={[0, 0.55, 0]}>
        {/* Head shell */}
        <RoundedBox args={[1.7, 1.3, 1.1]} radius={0.28} smoothness={6}>
          <meshStandardMaterial color={GRAPHITE} roughness={0.45} metalness={0.3} />
        </RoundedBox>
        {/* Face visor */}
        <RoundedBox args={[1.42, 0.82, 0.18]} radius={0.16} smoothness={5} position={[0, 0.02, 0.5]}>
          <meshStandardMaterial color={VISOR} roughness={0.2} metalness={0.5} />
        </RoundedBox>
        {/* Eyes */}
        <mesh ref={leftEye} position={[-0.32, 0.04, 0.62]}>
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshStandardMaterial {...eyeMaterial} />
        </mesh>
        <mesh ref={rightEye} position={[0.32, 0.04, 0.62]}>
          <sphereGeometry args={[0.16, 24, 24]} />
          <meshStandardMaterial {...eyeMaterial} />
        </mesh>
        {/* Ears / side caps */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.92, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.28, 24]} />
            <meshStandardMaterial color={GRAPHITE_LIGHT} roughness={0.4} metalness={0.4} />
          </mesh>
        ))}
        {/* Antenna */}
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.35, 12]} />
          <meshStandardMaterial color={GRAPHITE_LIGHT} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh ref={antenna} position={[0, 1, 0]}>
          <sphereGeometry args={[0.09, 20, 20]} />
          <meshStandardMaterial color={MINT} emissive={MINT} emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
      </group>

      {/* Body */}
      <group position={[0, -0.72, 0]}>
        <RoundedBox args={[1.25, 0.95, 0.95]} radius={0.24} smoothness={5}>
          <meshStandardMaterial color={GRAPHITE} roughness={0.5} metalness={0.25} />
        </RoundedBox>
        {/* Chest light */}
        <mesh position={[0, 0.05, 0.48]}>
          <circleGeometry args={[0.14, 24]} />
          <meshStandardMaterial color={MINT} emissive={MINT} emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

export default function CharacterScene({
  reducedMotion = false,
  external,
  active = true,
  onReady,
}: {
  reducedMotion?: boolean;
  external?: RefObject<PointerState | null>;
  active?: boolean;
  onReady?: () => void;
}) {
  const [pressed, setPressed] = useState(false);

  return (
    <Canvas
      // Leave breathing room above the antenna and around the turning head.
      camera={{ position: [0, 0.1, 5.4], fov: 36 }}
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 0.1, 0);
        onReady?.();
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      style={{ touchAction: "none" }}
    >
      <ambientLight intensity={1.2} />
      <directionalLight position={[-3, 3, 4]} intensity={1.6} color="#dce8f2" />
      <directionalLight position={[4, 6, 5]} intensity={2.2} />
      <directionalLight position={[-5, 2, -3]} intensity={0.8} color={MINT} />
      <Robot pressed={pressed} reducedMotion={reducedMotion} external={external} />
      <ContactShadows
        frames={1}
        position={[0, -1.6, 0]}
        opacity={0.35}
        scale={6}
        blur={2.6}
        far={3}
      />
    </Canvas>
  );
}
