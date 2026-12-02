import React, { useMemo } from "react";
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from "remotion";
import { orbitKeys, type CamKey3D } from "../lib/camera";
import { standing, vortex, weightRelative } from "../lib/stock";
import { mark, pulse, ramp } from "../lib/timing";
import { Bar } from "../three/Bar";
import { GlowSprite } from "../three/Glow";
import { Plinth } from "../three/Plinth";
import { CableStub, Damper, SPAN, Tower, VibratingCable } from "../three/Powerline";
import { ThreeStage } from "../three/ThreeStage";
import type { SceneProps } from "./types";

// "Why power lines carry dumbbells" (the Stockbridge damper). Sentence numbers refer to script.txt. Camera key times and the
// animation phases come from params.marks (scene-local start of each sentence), so re-timing to the voice moves them too.
// Vibration is shown in slow motion (about 1 Hz); real aeolian vibration is 3 to 150 Hz.

const Y = SPAN.y;
const F = 0.9; // slow-motion vibration frequency (Hz)
const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};
const vis = (t: number, a: number, b: number, fade = 0.35) => ramp(t, a, a + fade) * (1 - ramp(t, b - fade, b));

/** towers + vibrating span + two dampers near each tower */
const Span: React.FC<{ t: number; amp: number; dampers?: boolean; dampAmp?: number }> = ({ t, amp, dampers = true, dampAmp }) => {
  const a = dampAmp ?? amp;
  const xs = [-3.8, 3.8];
  return (
    <>
      <Tower x={-SPAN.half} />
      <Tower x={SPAN.half} />
      <VibratingCable t={t} amp={amp} />
      {dampers
        ? xs.map((x) => {
            const x01 = (x + SPAN.half) / (2 * SPAN.half);
            const yc = standing(x01, t, a, 3, F);
            return <Damper key={x} position={[x, Y + yc, 0]} d={weightRelative(yc)} />;
          })
        : null}
    </>
  );
};

const HOOK_CAM: CamKey3D = { t: 0, pos: [-11, 5.5, 13], look: [0, 2.8, 0], fov: 34 };

/* ---------------------------------------------------------------- 1. hook (sentences 0-1) */
export const StockHook: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const m1 = mark(params.marks, 1, 3);
  const m2 = mark(params.marks, 2, 5.5);
  const keys: CamKey3D[] = [
    HOOK_CAM,
    { t: m1, pos: [-3.0, 3.7, 6.2], look: [-3.8, 3.1, 0], fov: 26 },
    { t: m2, pos: [-3.6, 3.4, 3.8], look: [-3.8, 3.1, 0], fov: 20 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        <Span t={t} amp={0.04} />
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 2. wind, swirls, pushes, shaking (sentences 2-5) */
export const StockWind: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const m = (i: number, f: number) => mark(params.marks, i, f);
  const m1 = m(1, 3); // swirls
  const m2 = m(2, 7); // each swirl pushes
  const m3 = m(3, 9); // starts to shake
  const m4 = m(4, 12);
  const CY = 2.3;
  const amp = 0.015 + 0.13 * ramp(t, m2 + 0.4, m3 + 1.2);
  const cy = CY + amp * Math.sin(2 * Math.PI * (1 / 1.2) * t);
  const dots = useMemo(
    () => Array.from({ length: 46 }, (_, i) => ({ y: 0.6 + random(`wy-${i}`) * 3.4, x0: random(`wx-${i}`) * 13, s: 2.2 + random(`ws-${i}`) * 1.2, z: (random(`wz-${i}`) - 0.5) * 0.8 })),
    [],
  );
  const windOn = ramp(t, 0.1, 0.8);
  const vortices = Array.from({ length: 12 }, (_, k) => vortex(k, t - m1, 0.6, 3)).map((v, k) => ({ v, k }));
  const push = pulse(t, 1.2);
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 2.7, 8.5], look: [0, 2.3, 0], fov: 30 },
    { t: m1, pos: [1.4, 2.6, 6.4], look: [1.2, 2.3, 0], fov: 26 },
    { t: m3, pos: [0, 2.5, 5.4], look: [0.5, 2.3, 0], fov: 22 },
    { t: m4, pos: [0.4, 2.8, 8], look: [0.8, 2.3, 0], fov: 28 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        {/* the conductor seen end-on */}
        <mesh position={[0, cy, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.35, 1.2, 40]} />
          <meshStandardMaterial color="#9aa3ad" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* steady wind, left to right */}
        {dots.map((d, i) => {
          const x = ((d.x0 + t * d.s) % 13) - 6.5;
          const near = Math.abs(x) < 0.8 && Math.abs(d.y - CY) < 0.6; // skip dots that would sit inside the cable
          return near ? null : (
            <mesh key={i} position={[x, d.y, d.z]} scale={[1.8, 1, 1]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color="#d8f0ff" transparent opacity={0.7 * windOn} />
            </mesh>
          );
        })}
        {/* alternating swirls shed from the back of the cable */}
        {vortices.map(({ v, k }) =>
          v ? (
            <group key={k} position={[0.7 + 1.0 * v.age, CY + v.side * 0.5 * (1 + 0.3 * v.u), 0.05]} rotation={[0, 0, -v.side * v.age * 3]}>
              <mesh>
                <torusGeometry args={[0.2 + 0.25 * v.u, 0.035, 8, 40]} />
                <meshBasicMaterial color={v.side > 0 ? "#53affa" : "#fc9131"} transparent opacity={0.9 * (1 - v.u)} />
              </mesh>
              <mesh position={[0.2 + 0.25 * v.u, 0, 0]}>
                <sphereGeometry args={[0.06, 10, 10]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.9 * (1 - v.u)} />
              </mesh>
            </group>
          ) : null,
        )}
        {/* the push on the cable, away from the swirl being shed */}
        {t > m2 ? (
          <>
            <Bar from={[0, cy + 0.45, 0.2]} to={[0, cy + 0.45 + 0.55 * push, 0.2]} color="#fdbe42" thickness={0.07} opacity={ramp(t, m2, m2 + 0.4) * (1 - ramp(t, m3, m3 + 0.6))} />
            <Bar from={[0, cy - 0.45, 0.2]} to={[0, cy - 0.45 - 0.55 * (1 - push), 0.2]} color="#fdbe42" thickness={0.07} opacity={ramp(t, m2, m2 + 0.4) * (1 - ramp(t, m3, m3 + 0.6))} />
          </>
        ) : null}
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 3. small but millions of times (sentences 6-7) */
export const StockSmall: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const m1 = mark(params.marks, 1, 4);
  const m2 = mark(params.marks, 2, 7);
  const d = 0.5; // cable width in this macro shot
  const ppk = 0.6 * d; // peak-to-peak amplitude: less than the width
  const macro = 1 - ramp(t, m1 - 0.2, m1 + 0.4);
  const wide = ramp(t, m1 - 0.1, m1 + 0.5);
  const y = 2.4 + 0.5 * ppk * Math.sin(2 * Math.PI * 1.1 * t);
  const bars = ramp(t, 0.8, 1.4) * macro;
  const keys: CamKey3D[] = [
    { t: 0, pos: [0, 2.6, 6.5], look: [1, 2.4, 0], fov: 26 },
    { t: m1, pos: [0, 3.2, 8], look: [0, 2.8, 0], fov: 32 },
    { t: m2, pos: [-9, 5, 14], look: [0, 2.8, 0], fov: 34 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        {macro > 0.01 ? (
          <group scale={[macro, macro, macro]} position={[0, 2.4 * (1 - macro), 0]}>
            <mesh position={[-1, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[d / 2, d / 2, 6, 28]} />
              <meshStandardMaterial color="#9aa3ad" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* width of the cable (blue) vs how far it moves peak to peak (gold) */}
            <Bar from={[2.6, 2.4 - d / 2, 0.2]} to={[2.6, 2.4 + d / 2, 0.2]} color="#53affa" thickness={0.07} opacity={bars} />
            <Bar from={[3.05, 2.4 - ppk / 2, 0.2]} to={[3.05, 2.4 + ppk / 2, 0.2]} color="#fdbe42" thickness={0.07} opacity={bars} />
          </group>
        ) : null}
        {wide > 0.01 ? (
          <group scale={[wide, wide, wide]} position={[0, 2.8 * (1 - wide), 0]}>
            <Span t={t} amp={0.35} dampers={false} />
          </group>
        ) : null}
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 4. strands crack near the tower (sentence 8) */
export const StockCrack: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const end = mark(params.marks, 1, 4);
  const prog = ramp(t, 0.5, end - 0.3);
  const shake = 0.012 * Math.sin(2 * Math.PI * 2 * t) * (0.4 + prog);
  const keys: CamKey3D[] = [
    { t: 0, pos: [-2.6, 3.9, 3.4], look: [-4.2, 3.6, 0], fov: 24 },
    { t: end, pos: [-3.7, 3.8, 1.7], look: [-4.3, 3.6, 0], fov: 15 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        <Tower x={-SPAN.half} />
        <group position={[0, shake, 0]}>
          <CableStub x0={-SPAN.half} x1={-2.6} y={Y} r={0.1} />
          {/* suspension clamp on the cable at the tower */}
          <mesh position={[-4.75, Y, 0]} castShadow>
            <boxGeometry args={[0.5, 0.34, 0.34]} />
            <meshStandardMaterial color="#c9cdd2" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* fatigue crack growing round the strands just outside the clamp */}
          {prog > 0.01 ? (
            <mesh position={[-4.38, Y, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.103, 0.014, 8, 40, Math.PI * 2 * prog * 0.8]} />
              <meshBasicMaterial color="#140a08" />
            </mesh>
          ) : null}
          {prog > 0.05 ? <GlowSprite color="#ff6a3a" size={0.9} opacity={0.55 * prog} position={[-4.38, Y, 0.12]} /> : null}
        </group>
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 5. weights clamped tight did almost nothing (sentences 9-10) */
export const StockClamped: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const m1 = mark(params.marks, 1, 3);
  const m2 = mark(params.marks, 2, 5.5);
  const AMP = 0.3;
  const x01 = (-1.7 + SPAN.half) / (2 * SPAN.half);
  const yc = standing(x01, t, AMP, 3, F);
  const drop = ramp(t, 0.5, 1.4); // the weight arrives and is clamped on
  const before = ramp(t, 1.2, 1.8);
  const after = ramp(t, m1, m1 + 0.6);
  const keys: CamKey3D[] = [
    { t: 0, pos: [-6, 4, 9], look: [-1, 3, 0], fov: 32 },
    { t: m1, pos: [0, 3.4, 6.5], look: [-1.7, 3.5, 0], fov: 26 },
    { t: m2, pos: [4, 4.5, 10], look: [0, 3, 0], fov: 34 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        <Span t={t} amp={AMP} dampers={false} />
        {/* a rigid block clamped to the cable: it just moves with it */}
        <mesh position={[-1.7, Y + yc - 0.28 + 1.4 * (1 - drop), 0]} castShadow>
          <boxGeometry args={[0.5, 0.42, 0.5]} />
          <meshStandardMaterial color="#6f7882" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* amplitude before (grey) and after (gold): the same */}
        <Bar from={[-0.6, Y - AMP, 0.5]} to={[-0.6, Y + AMP, 0.5]} color="#aab4bf" thickness={0.06} opacity={before} />
        <Bar from={[-0.2, Y - AMP, 0.5]} to={[-0.2, Y + AMP, 0.5]} color="#fdbe42" thickness={0.06} opacity={after} />
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 6. the question (sentence 11) */
export const StockQuestion: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const end = mark(params.marks, 1, 3.5);
  const keys: CamKey3D[] = [
    { t: 0, pos: [3, 4, 9], look: [0, 3.4, 0], fov: 32 },
    { t: end, pos: [0.8, 4.2, 5.2], look: [0, 3.9, 0], fov: 24 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        <Span t={t} amp={0.3} dampers={false} />
        {/* a lone weight hovering over the cable, waiting for an idea */}
        <Damper position={[0, Y + 1.5 + 0.1 * Math.sin(t * 2), 0]} d={0.1 * Math.sin(t * 2)} raise={0.5} />
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 7. the damper at work (sentences 12-16) */
export const StockDamper: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const m = (i: number, f: number) => mark(params.marks, i, f);
  const m1 = m(1, 5); //  swing out of step
  const m2 = m(2, 9); //  pushes back
  const m3 = m(3, 11); // heat
  const m4 = m(4, 14); // the name
  const m5 = m(5, 17);
  const hang = ramp(t, 0.3, m1 - 0.8); // weights are hung on the short flexible cable
  const A = 0.18 * (1 - 0.65 * ramp(t, m2, m3 + 1.5)); // the shaking dies down once the damper works
  const w = 2 * Math.PI * F;
  const yc = A * Math.sin(w * t);
  const vc = A * w * Math.cos(w * t); // cable velocity
  const swing = ramp(t, m1 - 0.3, m1 + 0.5);
  const d = weightRelative(yc) * swing;
  const ycs = yc * swing; // the cable at the clamp moves only once the line starts to shake
  const heat = ramp(t, m3, m3 + 0.6) * Math.min(1, Math.abs(d) * 2.4);
  const arrowC = Math.sign(vc) * Math.min(0.9, Math.abs(vc) * 1.2);
  const arrowW = -arrowC;
  const push = ramp(t, m2, m2 + 0.5) * (1 - ramp(t, m3, m3 + 0.5));
  const keys: CamKey3D[] = [
    { t: 0, pos: [-3, 3.5, 5.5], look: [0, Y, 0], fov: 26 },
    { t: m1, pos: [0, 3.8, 6.8], look: [0, Y, 0], fov: 24 },
    { t: m2, pos: [1.6, 3.5, 5.2], look: [0, Y, 0], fov: 22 },
    { t: m3, pos: [0.4, 3.2, 4.4], look: [0, Y - 0.1, 0], fov: 20 },
    { t: m4, pos: [-2.5, 3.6, 5.5], look: [0, Y, 0], fov: 24 },
    { t: m5, pos: [3, 4, 6], look: [0, Y, 0], fov: 26 },
  ];
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        <group position={[0, ycs, 0]}>
          {/* the cable piece at the clamp moves with the line */}
          <CableStub x0={-6} x1={6} y={Y} r={0.1} />
          <Damper position={[0, Y, 0]} d={d} raise={(1 - hang) * 0.9} heat={heat} />
        </group>
        {/* arrows: cable motion (blue), weights (orange): opposite */}
        {swing > 0.01 && t < m2 + 0.2 ? (
          <>
            <Bar from={[-0.9, Y + ycs, 0.35]} to={[-0.9, Y + ycs + arrowC, 0.35]} color="#53affa" thickness={0.07} opacity={swing} />
            <Bar from={[-1.6, Y + ycs + 0.4, 0.35]} to={[-1.6, Y + ycs + 0.4 + arrowW, 0.35]} color="#fc9131" thickness={0.07} opacity={swing} />
          </>
        ) : null}
        {/* the push back: opposite to the cable's motion */}
        {push > 0.01 ? <Bar from={[0.9, Y + ycs, 0.35]} to={[0.9, Y + ycs - arrowC * 1.3, 0.35]} color="#fd695e" thickness={0.1} opacity={push} /> : null}
      </ThreeStage>
    </AbsoluteFill>
  );
};

/* ---------------------------------------------------------------- 8. next time you pass a power line (sentence 17): orbit ends on the first frame */
export const StockToday: React.FC<SceneProps> = ({ meta, params }) => {
  const t = useT();
  const end = mark(params.marks, 1, 4.5);
  const keys = useMemo(() => orbitKeys(0, end, [0, 2.8, 0], 17.03, 2.7, 0, 319.8, 9, 34), [end]); // last key = hook pose [-11, 5.5, 13]
  return (
    <AbsoluteFill>
      <ThreeStage keys={keys} lights="toy">
        <Plinth plaque={meta.plaque} />
        <Span t={t} amp={0.04} />
      </ThreeStage>
    </AbsoluteFill>
  );
};

