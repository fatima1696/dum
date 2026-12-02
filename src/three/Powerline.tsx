import React, { useMemo } from "react";
import * as THREE from "three";
import type { Vec3 } from "../lib/camera";
import { messengerAngle, standing } from "../lib/stock";
import { GlowSprite } from "./Glow";
import { strandTexture } from "./textures";

export const SPAN = { half: 5.2, y: 3.6, r: 0.07 };

/** Toy lattice tower on the plinth (top of the plinth is y = 0). */
export const Tower: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0, 0]}>
    {[
      [-0.35, -0.35],
      [0.35, -0.35],
      [-0.35, 0.35],
      [0.35, 0.35],
    ].map(([dx, dz], i) => (
      <mesh key={i} position={[dx, 2.2, dz]} castShadow>
        <boxGeometry args={[0.09, 4.4, 0.09]} />
        <meshStandardMaterial color="#9aa3ad" metalness={0.5} roughness={0.45} />
      </mesh>
    ))}
    {[0.8, 1.8, 2.8, 3.8].map((y, i) => (
      <mesh key={i} position={[0, y, 0]} castShadow>
        <boxGeometry args={[0.8, 0.05, 0.8]} />
        <meshStandardMaterial color="#9aa3ad" metalness={0.5} roughness={0.45} />
      </mesh>
    ))}
    <mesh position={[0, 4.1, 0]} castShadow>
      <boxGeometry args={[0.1, 0.1, 1.8]} />
      <meshStandardMaterial color="#9aa3ad" metalness={0.5} roughness={0.45} />
    </mesh>
    <mesh position={[0, SPAN.y + 0.25, 0]}>
      <cylinderGeometry args={[0.05, 0.05, 0.5, 12]} />
      <meshStandardMaterial color="#e8e2d0" roughness={0.4} />
    </mesh>
  </group>
);

/** The conductor as a tube following a standing wave: amp = peak displacement at the antinodes, f in Hz (slow motion). */
export const VibratingCable: React.FC<{ t: number; amp: number; mode?: number; f?: number; y?: number; r?: number; half?: number }> = ({
  t,
  amp,
  mode = 3,
  f = 0.9,
  y = SPAN.y,
  r = SPAN.r,
  half = SPAN.half,
}) => {
  const tex = useMemo(() => {
    const x = strandTexture();
    x.repeat.set(60, 3);
    return x;
  }, []);
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 49 }, (_, i) => {
      const x01 = i / 48;
      return new THREE.Vector3(-half + 2 * half * x01, y + standing(x01, t, amp, mode, f), 0);
    }),
  );
  return (
    <mesh castShadow>
      <tubeGeometry args={[curve, 96, r, 10, false]} />
      <meshStandardMaterial map={tex} metalness={0.5} roughness={0.4} />
    </mesh>
  );
};

/** Straight stranded cable piece along x (used for macro shots). */
export const CableStub: React.FC<{ x0: number; x1: number; y: number; r?: number; z?: number }> = ({ x0, x1, y, r = SPAN.r, z = 0 }) => {
  const len = Math.abs(x1 - x0);
  const tex = useMemo(() => {
    const x = strandTexture();
    x.repeat.set(3, Math.max(1, len * 6));
    return x;
  }, [len]);
  return (
    <mesh position={[(x0 + x1) / 2, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[r, r, len, 20]} />
      <meshStandardMaterial map={tex} metalness={0.5} roughness={0.4} />
    </mesh>
  );
};

/** Stockbridge damper clamped on the cable at `position`. d = relative displacement of the weights against the clamp
 *  (positive = up); raise lifts the weights into the air (0 = hanging at rest); heat 0..1 lights the bending points. */
export const Damper: React.FC<{
  position: Vec3;
  d?: number;
  l?: number;
  raise?: number;
  heat?: number;
  scale?: number;
  weightColor?: string;
}> = ({ position, d = 0, l = 1.2, raise = 0, heat = 0, scale = 1, weightColor = "#6f7882" }) => {
  const a = messengerAngle(d, l) + raise * 1.0;
  const tex = useMemo(() => {
    const x = strandTexture();
    x.repeat.set(2, 3);
    return x;
  }, []);
  const half = (side: number) => {
    const ang = side > 0 ? a : Math.PI - a; // direction angle of this half in the XY plane
    const dir: [number, number] = [Math.cos(ang), Math.sin(ang)];
    const end: [number, number] = [dir[0] * l, dir[1] * l];
    return (
      <group key={side}>
        <mesh position={[end[0] / 2, end[1] / 2, 0]} rotation={[0, 0, ang - Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, l, 10]} />
          <meshStandardMaterial map={tex} metalness={0.5} roughness={0.4} />
        </mesh>
        <group position={[end[0], end[1], 0]} rotation={[0, 0, ang - Math.PI / 2]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.55, 24]} />
            <meshStandardMaterial color={weightColor} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.5, 0]} castShadow>
            <sphereGeometry args={[0.27, 24, 16]} />
            <meshStandardMaterial color={weightColor} metalness={0.6} roughness={0.35} />
          </mesh>
        </group>
      </group>
    );
  };
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, -0.02, 0]} castShadow>
        <boxGeometry args={[0.26, 0.2, 0.26]} />
        <meshStandardMaterial color="#c9cdd2" metalness={0.7} roughness={0.3} />
      </mesh>
      {half(1)}
      {half(-1)}
      {heat > 0.02 ? <GlowSprite color="#ff8a3a" size={1.6} opacity={Math.min(1, heat)} position={[0, -0.05, 0.2]} /> : null}
    </group>
  );
};
