import * as THREE from 'three';
import { useRef, useMemo, forwardRef, useImperativeHandle, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { buildDragonMaterials, type DragonVariant } from './DragonTextures';
import {
  buildSkullGeometry,
  buildJawGeometry,
  buildWingMembraneShape,
  buildHornGeometry,
  buildToothGeometry,
  buildClawGeometry,
} from './DragonGeometry';
import { audioEngine } from '../audio/AudioEngine';

type DragonAPI = {
  breathe: () => void;
  getHeadWorld: () => THREE.Vector3;
  getMouthDirection: () => THREE.Vector3;
};

// Each variant is a different creature, not a recolor: proportions, bones,
// wings, horns and movement timing all change together.
type DragonMorph = {
  name: string;
  rootScale: number;
  bodyScale: [number, number, number];
  chestScale: [number, number, number];
  midScale: [number, number, number];
  hipScale: [number, number, number];
  bellyScale: [number, number, number];
  headScale: [number, number, number];
  jawScale: [number, number, number];
  neckBones: number;
  neckLength: number;
  neckBaseR: number;
  neckTipR: number;
  tailBones: number;
  tailLength: number;
  tailBaseR: number;
  tailTipR: number;
  wingScale: [number, number, number];
  wingFingerScale: number;
  membraneScale: [number, number, number];
  frontLegScale: number;
  hindLegScale: number;
  hornScale: number;
  cheekHornScale: number;
  crestCount: number;
  dorsalCount: number;
  dorsalSize: number;
  lateralSpikeScale: number;
  tailFinScale: number;
  hasTailSpade: boolean;
  hasCrownFrill: boolean;
  frontLegs: boolean;
  anim: {
    pathRadius: number;
    speed: number;
    altitude: number;
    altitudeBob: number;
    flapFreq: number;
    flapAmp: number;
    wingTwist: number;
    neckFlex: number;
    tailAmp: number;
    tailSpeed: number;
    bank: number;
    breath: number;
    gait: number;
  };
};

const dragonMorphs: Record<DragonVariant, DragonMorph> = {
  obsidienne: {
    name: 'Titan cornu',
    rootScale: 1.08,
    bodyScale: [1.18, 1.08, 1.08],
    chestScale: [1.20, 1.12, 1.05],
    midScale: [1.05, 1.00, 1.10],
    hipScale: [1.08, 1.00, 1.04],
    bellyScale: [1.08, 1.0, 1.15],
    headScale: [1.10, 1.06, 1.08],
    jawScale: [1.06, 1.0, 1.08],
    neckBones: 8,
    neckLength: 0.33,
    neckBaseR: 0.46,
    neckTipR: 0.24,
    tailBones: 14,
    tailLength: 0.36,
    tailBaseR: 0.46,
    tailTipR: 0.07,
    wingScale: [1.12, 1.05, 1.08],
    wingFingerScale: 1.05,
    membraneScale: [1.08, 1.10, 1],
    frontLegScale: 1.08,
    hindLegScale: 1.18,
    hornScale: 1.25,
    cheekHornScale: 1.0,
    crestCount: 5,
    dorsalCount: 16,
    dorsalSize: 1.08,
    lateralSpikeScale: 0.72,
    tailFinScale: 0.82,
    hasTailSpade: true,
    hasCrownFrill: false,
    frontLegs: true,
    anim: { pathRadius: 11, speed: 0.145, altitude: 3.0, altitudeBob: 1.15, flapFreq: 1.48, flapAmp: 0.95, wingTwist: 0.30, neckFlex: 0.90, tailAmp: 0.80, tailSpeed: 1.45, bank: 0.26, breath: 0.018, gait: 1.0 }
  },
  embrase: {
    name: 'Wyverne brasier',
    rootScale: 0.96,
    bodyScale: [0.94, 0.92, 1.10],
    chestScale: [0.95, 0.88, 1.0],
    midScale: [0.86, 0.86, 1.08],
    hipScale: [0.86, 0.86, 0.98],
    bellyScale: [0.88, 0.92, 1.12],
    headScale: [0.92, 0.88, 1.20],
    jawScale: [0.90, 0.9, 1.25],
    neckBones: 7,
    neckLength: 0.31,
    neckBaseR: 0.34,
    neckTipR: 0.19,
    tailBones: 12,
    tailLength: 0.34,
    tailBaseR: 0.34,
    tailTipR: 0.055,
    wingScale: [1.28, 0.92, 1.0],
    wingFingerScale: 1.16,
    membraneScale: [1.18, 0.98, 1],
    frontLegScale: 0.72,
    hindLegScale: 0.98,
    hornScale: 0.95,
    cheekHornScale: 1.15,
    crestCount: 7,
    dorsalCount: 20,
    dorsalSize: 1.18,
    lateralSpikeScale: 0.92,
    tailFinScale: 1.05,
    hasTailSpade: true,
    hasCrownFrill: false,
    frontLegs: false,
    anim: { pathRadius: 12.5, speed: 0.22, altitude: 3.45, altitudeBob: 1.55, flapFreq: 2.45, flapAmp: 1.18, wingTwist: 0.45, neckFlex: 1.15, tailAmp: 1.05, tailSpeed: 2.15, bank: 0.46, breath: 0.025, gait: 1.35 }
  },
  verdoyant: {
    name: 'Drake sylvestre',
    rootScale: 1.0,
    bodyScale: [1.0, 0.96, 1.18],
    chestScale: [0.92, 0.92, 1.05],
    midScale: [0.90, 0.90, 1.18],
    hipScale: [1.05, 0.98, 1.10],
    bellyScale: [0.92, 0.95, 1.20],
    headScale: [0.95, 0.92, 1.02],
    jawScale: [0.95, 0.95, 1.0],
    neckBones: 9,
    neckLength: 0.30,
    neckBaseR: 0.38,
    neckTipR: 0.20,
    tailBones: 15,
    tailLength: 0.34,
    tailBaseR: 0.40,
    tailTipR: 0.065,
    wingScale: [0.92, 0.86, 0.95],
    wingFingerScale: 0.82,
    membraneScale: [0.88, 0.90, 1],
    frontLegScale: 1.22,
    hindLegScale: 1.32,
    hornScale: 0.70,
    cheekHornScale: 1.35,
    crestCount: 6,
    dorsalCount: 12,
    dorsalSize: 0.78,
    lateralSpikeScale: 0.55,
    tailFinScale: 0.65,
    hasTailSpade: false,
    hasCrownFrill: true,
    frontLegs: true,
    anim: { pathRadius: 9.5, speed: 0.125, altitude: 2.35, altitudeBob: 0.75, flapFreq: 1.30, flapAmp: 0.70, wingTwist: 0.22, neckFlex: 1.30, tailAmp: 1.20, tailSpeed: 1.20, bank: 0.20, breath: 0.015, gait: 0.82 }
  },
  givre: {
    name: 'Serpent boréal',
    rootScale: 1.02,
    bodyScale: [0.78, 0.78, 1.36],
    chestScale: [0.80, 0.76, 1.05],
    midScale: [0.72, 0.72, 1.28],
    hipScale: [0.70, 0.70, 1.18],
    bellyScale: [0.74, 0.82, 1.40],
    headScale: [0.82, 0.78, 1.28],
    jawScale: [0.82, 0.85, 1.35],
    neckBones: 12,
    neckLength: 0.35,
    neckBaseR: 0.30,
    neckTipR: 0.15,
    tailBones: 20,
    tailLength: 0.38,
    tailBaseR: 0.30,
    tailTipR: 0.035,
    wingScale: [0.80, 0.92, 1.10],
    wingFingerScale: 0.78,
    membraneScale: [0.80, 1.05, 1],
    frontLegScale: 0.62,
    hindLegScale: 0.74,
    hornScale: 0.88,
    cheekHornScale: 0.70,
    crestCount: 9,
    dorsalCount: 24,
    dorsalSize: 0.68,
    lateralSpikeScale: 0.35,
    tailFinScale: 1.40,
    hasTailSpade: true,
    hasCrownFrill: true,
    frontLegs: false,
    anim: { pathRadius: 10.2, speed: 0.135, altitude: 3.1, altitudeBob: 1.35, flapFreq: 1.05, flapAmp: 0.62, wingTwist: 0.16, neckFlex: 1.75, tailAmp: 1.85, tailSpeed: 1.10, bank: 0.18, breath: 0.012, gait: 0.7 }
  },
  aurore: {
    name: 'Dragon-mirage',
    rootScale: 0.92,
    bodyScale: [0.86, 0.82, 1.04],
    chestScale: [0.86, 0.80, 1.0],
    midScale: [0.78, 0.78, 1.08],
    hipScale: [0.76, 0.76, 0.98],
    bellyScale: [0.78, 0.82, 1.12],
    headScale: [0.78, 0.76, 1.08],
    jawScale: [0.78, 0.78, 1.12],
    neckBones: 10,
    neckLength: 0.31,
    neckBaseR: 0.32,
    neckTipR: 0.15,
    tailBones: 16,
    tailLength: 0.35,
    tailBaseR: 0.32,
    tailTipR: 0.045,
    wingScale: [1.55, 0.82, 0.92],
    wingFingerScale: 1.35,
    membraneScale: [1.36, 0.86, 1],
    frontLegScale: 0.72,
    hindLegScale: 0.86,
    hornScale: 0.60,
    cheekHornScale: 0.75,
    crestCount: 8,
    dorsalCount: 10,
    dorsalSize: 0.55,
    lateralSpikeScale: 0.40,
    tailFinScale: 1.55,
    hasTailSpade: true,
    hasCrownFrill: true,
    frontLegs: true,
    anim: { pathRadius: 13.2, speed: 0.19, altitude: 4.2, altitudeBob: 2.0, flapFreq: 1.72, flapAmp: 0.82, wingTwist: 0.62, neckFlex: 1.25, tailAmp: 1.25, tailSpeed: 1.65, bank: 0.58, breath: 0.020, gait: 1.15 }
  }
};

export const Dragon = forwardRef<DragonAPI, { variant: DragonVariant; breathing: boolean; reducedMotion?: boolean }>(function Dragon({ variant, breathing, reducedMotion = false }, ref) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const headPivot = useRef<THREE.Group>(null);   // top of neck
  const jaw = useRef<THREE.Group>(null);
  const leftWing = useRef<THREE.Group>(null);
  const rightWing = useRef<THREE.Group>(null);
  const leftWingFinger1 = useRef<THREE.Group>(null);
  const leftWingFinger2 = useRef<THREE.Group>(null);
  const rightWingFinger1 = useRef<THREE.Group>(null);
  const rightWingFinger2 = useRef<THREE.Group>(null);

  // Bone chains
  const neckBones = useRef<(THREE.Group | null)[]>([]);
  const tailBones = useRef<(THREE.Group | null)[]>([]);
  const spineBones = useRef<(THREE.Group | null)[]>([]);

  const leftFrontLeg = useRef<THREE.Group>(null);
  const rightFrontLeg = useRef<THREE.Group>(null);
  const leftHindLeg = useRef<THREE.Group>(null);
  const rightHindLeg = useRef<THREE.Group>(null);

  // Eye blink reference
  const leftEyelid = useRef<THREE.Mesh>(null);
  const rightEyelid = useRef<THREE.Mesh>(null);

  // Pupil constriction (look at)
  const leftPupil = useRef<THREE.Mesh>(null);
  const rightPupil = useRef<THREE.Mesh>(null);

  const materials = useMemo(() => buildDragonMaterials(variant), [variant]);
  useEffect(() => () => materials.dispose(), [materials]);
  const profile = dragonMorphs[variant];

  // ─── Procedural geometries ───
  const skullGeo = useMemo(() => buildSkullGeometry(), []);
  const jawGeo = useMemo(() => buildJawGeometry(), []);
  const wingShape = useMemo(() => buildWingMembraneShape(), []);
  const wingMembraneGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(wingShape, 64);
    return g;
  }, [wingShape]);

  // Pre-built horn types
  const bigHorn = useMemo(() => buildHornGeometry(1.1, 0.10, 0.45, 14), []);
  const smallHorn = useMemo(() => buildHornGeometry(0.55, 0.055, 0.35, 10), []);
  const tinyHorn = useMemo(() => buildHornGeometry(0.32, 0.035, 0.3, 8), []);
  const spineSpike = useMemo(() => buildHornGeometry(0.42, 0.045, 0.15, 8), []);
  const cheekHorn = useMemo(() => buildHornGeometry(0.48, 0.05, 0.55, 10), []);

  const toothLarge = useMemo(() => buildToothGeometry(0.13, 0.025), []);
  const toothSmall = useMemo(() => buildToothGeometry(0.08, 0.018), []);
  const fang = useMemo(() => buildToothGeometry(0.18, 0.03), []);

  const claw = useMemo(() => buildClawGeometry(0.22, 0.038), []);
  const bigClaw = useMemo(() => buildClawGeometry(0.30, 0.048), []);
  const wingClaw = useMemo(() => buildClawGeometry(0.16, 0.028), []);

  // ─── API exposure ───
  useImperativeHandle(ref, () => ({
    breathe: () => {},
    getHeadWorld: () => {
      const v = new THREE.Vector3();
      headPivot.current?.getWorldPosition(v);
      // Offset to mouth
      const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(headPivot.current?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion());
      v.addScaledVector(dir, 0.55);
      v.y -= 0.05;
      return v;
    },
    getMouthDirection: () => {
      const dir = new THREE.Vector3(0, 0, 1);
      if (headPivot.current) {
        dir.applyQuaternion(headPivot.current.getWorldQuaternion(new THREE.Quaternion()));
      }
      return dir;
    }
  }), []);

  // Audio
  const lastFlap = useRef(0);
  useEffect(() => {
    if (breathing) audioEngine.startFireSound();
    else audioEngine.stopFireSound();
  }, [breathing]);

  // Reset bone refs each render
  neckBones.current = [];
  tailBones.current = [];
  spineBones.current = [];

  // ─── Main animation loop ───
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!root.current) return;
    if (reducedMotion) {
      root.current.position.set(0, 3, 0);
      root.current.rotation.set(0, 0, 0);
      return;
    }

    // ═══ FLIGHT PATH ═══
    // Lemniscate-like figure 8 with breathing altitude
    const speed = profile.anim.speed;
    const tt = t * speed;
    const circleR = profile.anim.pathRadius;
    const x = Math.cos(tt) * circleR;
    const z = Math.sin(tt) * circleR * 0.9 + Math.sin(tt * 2) * 1.8;
    const targetY = profile.anim.altitude + Math.sin(t * 0.45) * profile.anim.altitudeBob + Math.sin(t * 1.6) * 0.32;

    // Velocity tracking for banking
    const dx = -Math.sin(tt) * circleR * speed;
    const dz = (Math.cos(tt) * circleR * 0.9 * speed) + Math.cos(tt * 2) * 1.8 * 2 * speed;
    const heading = Math.atan2(dx, dz);

    root.current.position.set(x, targetY, z);
    root.current.rotation.y = heading + Math.PI;

    // Banking based on turn rate
    const bankAngle = -Math.sin(tt * 2) * profile.anim.bank - Math.cos(tt) * 0.08;
    root.current.rotation.z = bankAngle;

    // Pitch: nose up when ascending, down when descending
    const verticalVel = Math.cos(t * 0.45) * 1.4 * 0.45;
    root.current.rotation.x = -verticalVel * 0.18;

    // ═══ BODY: subtle breathing & undulation ═══
    if (body.current) {
      const breath = 1 + Math.sin(t * 1.8 * profile.anim.gait) * profile.anim.breath;
      body.current.scale.set(
        breath * profile.bodyScale[0],
        breath * profile.bodyScale[1],
        profile.bodyScale[2]
      );
    }

    // ═══ WINGS: realistic powered flight ═══
    // Flap cycle: power stroke down, recovery stroke up
    const flapFreq = profile.anim.flapFreq;
    const flapPhase = t * flapFreq * Math.PI * 2;
    const flapMain = Math.sin(flapPhase);
    const flapSecondary = Math.sin(flapPhase * 2 + 0.7) * 0.15; // membrane wobble

    // Wing position: -1.4 (full up) to +1.2 (full down)
    const wingAngle = -flapMain * profile.anim.flapAmp - 0.15; // negative = down on left side
    // Wing twist (pronation/supination)
    const wingTwist = Math.cos(flapPhase) * profile.anim.wingTwist;

    if (leftWing.current) {
      leftWing.current.rotation.z = wingAngle;
      leftWing.current.rotation.x = 0.18 + Math.sin(flapPhase + Math.PI) * 0.2;
      leftWing.current.rotation.y = -0.18 + wingTwist * 0.4;
    }
    if (rightWing.current) {
      rightWing.current.rotation.z = -wingAngle;
      rightWing.current.rotation.x = 0.18 + Math.sin(flapPhase + Math.PI) * 0.2;
      rightWing.current.rotation.y = 0.18 - wingTwist * 0.4;
    }

    // Wing fingers - secondary motion (membrane curl)
    if (leftWingFinger1.current) leftWingFinger1.current.rotation.z = 0.42 + flapSecondary;
    if (leftWingFinger2.current) leftWingFinger2.current.rotation.z = 0.55 + flapSecondary * 1.4;
    if (rightWingFinger1.current) rightWingFinger1.current.rotation.z = -0.42 - flapSecondary;
    if (rightWingFinger2.current) rightWingFinger2.current.rotation.z = -0.55 - flapSecondary * 1.4;

    // Audio: wing flap on downstroke
    if (flapMain > 0.85 && t - lastFlap.current > 1 / flapFreq * 0.8) {
      lastFlap.current = t;
      audioEngine.playWingFlap(0.7 + Math.random() * 0.3);
    }

    // ═══ SPINE: subtle dorsal undulation ═══
    spineBones.current.forEach((b, i) => {
      if (!b) return;
      const phase = t * 1.5 - i * 0.4;
      b.rotation.y = Math.sin(phase) * 0.02;
      b.rotation.x = Math.sin(phase + 0.5) * 0.01;
    });

    // ═══ NECK: serpentine S-curve, dynamic ═══
    // Look-around direction
    const lookAroundY = Math.sin(t * 0.35) * 0.55 + Math.sin(t * 1.1) * 0.18;
    const lookAroundX = Math.cos(t * 0.42) * 0.18;

    neckBones.current.forEach((b, i) => {
      if (!b) return;
      const k = (i + 1) / profile.neckBones;
      // Distribute the look-around across the chain (more rotation toward head)
      const yMult = k * 0.35;
      const xMult = k * 0.22;
      // Add base S-curve and wave
      const wave = Math.sin(t * 1.3 * profile.anim.gait - i * 0.4) * 0.06 * profile.anim.neckFlex * (1 - k * 0.5);
      b.rotation.y = (lookAroundY * yMult + wave) * profile.anim.neckFlex;
      b.rotation.x = lookAroundX * xMult + Math.sin(t * 0.8 - i * 0.5) * 0.025 * profile.anim.neckFlex - 0.04;
      b.rotation.z = Math.sin(t * 0.6 + i * 0.3) * 0.012;
    });

    // ═══ HEAD: counter-rotate slightly + nodding ═══
    if (headPivot.current) {
      headPivot.current.rotation.y = -lookAroundY * 0.6 + Math.sin(t * 0.9) * 0.08;
      headPivot.current.rotation.x = Math.sin(t * 1.1) * 0.12 - 0.05;
      headPivot.current.rotation.z = Math.sin(t * 0.7) * 0.04;
    }

    // ═══ JAW: organic opening ═══
    if (jaw.current) {
      const baseOpen = 0.04 + Math.max(0, Math.sin(t * 2.3)) * 0.06;
      const breatheOpen = breathing ? 0.62 + Math.sin(t * 8) * 0.04 : 0;
      const target = Math.max(baseOpen, breatheOpen);
      jaw.current.rotation.x = THREE.MathUtils.lerp(jaw.current.rotation.x, target, 0.25);
    }

    // ═══ EYELIDS: blinking ═══
    const blinkPhase = (t * 0.4) % 5;
    const blink = blinkPhase < 0.15 ? Math.sin(blinkPhase / 0.15 * Math.PI) : 0;
    if (leftEyelid.current) leftEyelid.current.scale.y = 1 - blink * 0.95;
    if (rightEyelid.current) rightEyelid.current.scale.y = 1 - blink * 0.95;

    // Pupil tracking : look in flight direction
    const pupilOffset = Math.sin(t * 0.7) * 0.012;
    if (leftPupil.current) leftPupil.current.position.x = -0.245 + pupilOffset;
    if (rightPupil.current) rightPupil.current.position.x = 0.245 + pupilOffset;

    // ═══ TAIL: snake-like wave from base to tip ═══
    tailBones.current.forEach((b, i) => {
      if (!b) return;
      const k = i / profile.tailBones;
      // Wave amplitude increases toward tip
      const amp = (0.18 + k * 0.45) * profile.anim.tailAmp;
      const phase = t * profile.anim.tailSpeed - i * 0.55;
      // Counter-bank with body
      b.rotation.y = Math.sin(phase) * amp + bankAngle * 0.3 * (1 - k);
      b.rotation.x = Math.sin(phase * 0.6 + 0.5) * amp * 0.4;
      b.rotation.z = Math.cos(phase * 0.7) * 0.04;
    });

    // ═══ LEGS: tucked-in flight pose with subtle motion ═══
    const legSway = Math.sin(t * 1.3 * profile.anim.gait) * 0.05;
    if (leftFrontLeg.current) leftFrontLeg.current.rotation.x = 0.95 + legSway;
    if (rightFrontLeg.current) rightFrontLeg.current.rotation.x = 0.95 - legSway;
    if (leftHindLeg.current) leftHindLeg.current.rotation.x = 1.25 - legSway * 0.5;
    if (rightHindLeg.current) rightHindLeg.current.rotation.x = 1.25 + legSway * 0.5;
  });

  // ─── Build the dragon hierarchy ───

  // Helper: create a neck bone segment
  const NeckBone = ({ index, total, length, baseR, tipR }: { index: number; total: number; length: number; baseR: number; tipR: number; }) => {
    const myRef = useRef<THREE.Group>(null);
    useEffect(() => { neckBones.current[index] = myRef.current; });

    const r = THREE.MathUtils.lerp(baseR, tipR, index / total);
    const nextR = THREE.MathUtils.lerp(baseR, tipR, (index + 1) / total);

    // Lathe-based ring profile, much smoother than capsule
    const segGeo = useMemo(() => {
      const pts: THREE.Vector2[] = [];
      const segs = 8;
      for (let i = 0; i <= segs; i++) {
        const tn = i / segs;
        const rr = THREE.MathUtils.lerp(r, nextR, tn);
        pts.push(new THREE.Vector2(rr, tn * length));
      }
      return new THREE.LatheGeometry(pts, 16);
    }, [r, nextR, length]);

    return (
      <group ref={myRef}>
        <mesh geometry={segGeo} material={materials.scaleMaterial} castShadow receiveShadow />
        {/* Belly underside */}
        <mesh position={[0, -r * 0.85, length * 0.5]} rotation={[Math.PI/2, 0, 0]} material={materials.bellyMaterial}>
          <sphereGeometry args={[r * 0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        </mesh>
        {/* Spine spike on top */}
        {index < total - 1 && (
          <mesh geometry={spineSpike} position={[0, r * 0.95, length * 0.5]} rotation={[-Math.PI/2 - 0.15, 0, 0]} scale={0.7 + index * 0.03} material={materials.hornMaterial} castShadow />
        )}
        {/* Render next bone as child */}
        {index < total - 1 && (
          <group position={[0, 0, length]}>
            <NeckBone index={index + 1} total={total} length={length} baseR={baseR} tipR={tipR} />
          </group>
        )}
        {/* Last bone: head */}
        {index === total - 1 && (
          <group position={[0, 0, length]} ref={headPivot}>
            <HeadAssembly />
          </group>
        )}
      </group>
    );
  };

  // ─── Tail bone chain ───
  const TailBone = ({ index, total, length, baseR, tipR }: { index: number; total: number; length: number; baseR: number; tipR: number; }) => {
    const myRef = useRef<THREE.Group>(null);
    useEffect(() => { tailBones.current[index] = myRef.current; });

    const r = THREE.MathUtils.lerp(baseR, tipR, index / total);
    const nextR = THREE.MathUtils.lerp(baseR, tipR, (index + 1) / total);

    const segGeo = useMemo(() => {
      const pts: THREE.Vector2[] = [];
      const segs = 6;
      for (let i = 0; i <= segs; i++) {
        const tn = i / segs;
        const rr = THREE.MathUtils.lerp(r, nextR, tn);
        pts.push(new THREE.Vector2(rr, tn * length));
      }
      return new THREE.LatheGeometry(pts, 14);
    }, [r, nextR, length]);

    const showFin = index === total - 1 && profile.hasTailSpade;

    return (
      <group ref={myRef}>
        <mesh geometry={segGeo} material={materials.scaleMaterial} castShadow receiveShadow />
        {/* Spine spike */}
        {index < total - 2 && (
          <mesh geometry={spineSpike} position={[0, r * 0.85, length * 0.5]} rotation={[-Math.PI/2 - 0.2, 0, 0]} scale={0.6 - index * 0.025} material={materials.hornMaterial} castShadow />
        )}
        {/* Belly */}
        <mesh position={[0, -r * 0.7, length * 0.5]} rotation={[Math.PI/2, 0, 0]} material={materials.bellyMaterial}>
          <sphereGeometry args={[r * 0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
        </mesh>
        {/* Tail fin */}
        {showFin && (
          <group position={[0, 0, length * 0.5]} scale={profile.tailFinScale}>
            {/* Vertical fin */}
            <mesh position={[0, 0.18, 0]} rotation={[0, 0, 0]} material={materials.membraneMaterial} castShadow>
              <planeGeometry args={[0.55, 0.85, 12, 8]} />
            </mesh>
            {/* Bones along fin */}
            <mesh position={[0, 0.42, -0.18]} rotation={[Math.PI * 0.15, 0, 0]} material={materials.hornMaterial}>
              <cylinderGeometry args={[0.012, 0.022, 0.5, 6]} />
            </mesh>
            <mesh position={[0, 0.42, 0.15]} rotation={[-Math.PI * 0.15, 0, 0]} material={materials.hornMaterial}>
              <cylinderGeometry args={[0.012, 0.022, 0.5, 6]} />
            </mesh>
            {/* Side spikes */}
            <mesh geometry={cheekHorn} position={[-r * 0.6, 0, 0]} rotation={[0, 0, -Math.PI * 0.4]} scale={0.65} material={materials.hornMaterial} />
            <mesh geometry={cheekHorn} position={[r * 0.6, 0, 0]} rotation={[0, 0, Math.PI * 0.4]} scale={0.65} material={materials.hornMaterial} />
          </group>
        )}
        {/* Recurse */}
        {index < total - 1 && (
          <group position={[0, 0, length]}>
            <TailBone index={index + 1} total={total} length={length} baseR={baseR} tipR={tipR} />
          </group>
        )}
      </group>
    );
  };

  // ─── Head assembly ───
  const HeadAssembly = () => {
    return (
      <group rotation={[0, 0, 0]} scale={profile.headScale}>
        {/* Skull */}
        <mesh geometry={skullGeo} position={[0, 0, 0.0]} material={materials.scaleMaterial} castShadow receiveShadow />

        {/* Belly of head (under jaw line, between cheeks) */}
        <mesh position={[0, -0.08, 0.45]} rotation={[Math.PI/2, 0, 0]} material={materials.bellyMaterial}>
          <sphereGeometry args={[0.20, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
        </mesh>

        {/* Brow ridge: thick eye sockets */}
        <mesh position={[-0.20, 0.22, 0.10]} rotation={[0, -0.2, 0.45]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.13, 16, 10, 0, Math.PI*2, 0, Math.PI*0.55]} />
        </mesh>
        <mesh position={[0.20, 0.22, 0.10]} rotation={[0, 0.2, -0.45]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.13, 16, 10, 0, Math.PI*2, 0, Math.PI*0.55]} />
        </mesh>

        {/* Eye sockets (dark recess) */}
        <mesh position={[-0.21, 0.12, 0.21]} material={new THREE.MeshStandardMaterial({ color: '#0a0608', roughness: 1 })}>
          <sphereGeometry args={[0.105, 16, 12]} />
        </mesh>
        <mesh position={[0.21, 0.12, 0.21]} material={new THREE.MeshStandardMaterial({ color: '#0a0608', roughness: 1 })}>
          <sphereGeometry args={[0.105, 16, 12]} />
        </mesh>

        {/* Eyeballs */}
        <mesh position={[-0.215, 0.13, 0.27]} ref={leftPupil} material={materials.eyeMaterial}>
          <sphereGeometry args={[0.082, 24, 20]} />
        </mesh>
        <mesh position={[0.215, 0.13, 0.27]} ref={rightPupil} material={materials.eyeMaterial}>
          <sphereGeometry args={[0.082, 24, 20]} />
        </mesh>

        {/* Eyelids (top half-spheres for blinking) */}
        <mesh ref={leftEyelid} position={[-0.215, 0.13, 0.27]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.085, 16, 8, 0, Math.PI*2, 0, Math.PI*0.5]} />
        </mesh>
        <mesh ref={rightEyelid} position={[0.215, 0.13, 0.27]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.085, 16, 8, 0, Math.PI*2, 0, Math.PI*0.5]} />
        </mesh>

        {/* Nostrils (raised) */}
        <mesh position={[-0.085, 0.06, 0.62]} rotation={[0, 0, 0.3]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.045, 12, 10]} />
        </mesh>
        <mesh position={[0.085, 0.06, 0.62]} rotation={[0, 0, -0.3]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.045, 12, 10]} />
        </mesh>
        {/* Nostril holes */}
        <mesh position={[-0.085, 0.07, 0.655]} material={new THREE.MeshStandardMaterial({ color: '#000', roughness: 1 })}>
          <sphereGeometry args={[0.022, 8, 6]} />
        </mesh>
        <mesh position={[0.085, 0.07, 0.655]} material={new THREE.MeshStandardMaterial({ color: '#000', roughness: 1 })}>
          <sphereGeometry args={[0.022, 8, 6]} />
        </mesh>

        {/* Snout ridge bumps */}
        {[0.32, 0.42, 0.52].map((z, i) => (
          <mesh key={i} position={[0, 0.15 - i*0.005, z]} material={materials.scaleMaterial}>
            <sphereGeometry args={[0.04 - i*0.005, 10, 8]} />
          </mesh>
        ))}

        {/* Cheek scales */}
        <mesh position={[-0.27, -0.02, 0.18]} rotation={[0, 0.3, -0.2]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.085, 14, 10]} />
        </mesh>
        <mesh position={[0.27, -0.02, 0.18]} rotation={[0, -0.3, 0.2]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.085, 14, 10]} />
        </mesh>

        {/* Major horns - swept back */}
        <mesh geometry={bigHorn} position={[-0.18, 0.30, -0.25]} rotation={[-1.2, 0.15, 0.32]} scale={profile.hornScale} material={materials.hornMaterial} castShadow />
        <mesh geometry={bigHorn} position={[0.18, 0.30, -0.25]} rotation={[-1.2, -0.15, -0.32]} scale={profile.hornScale} material={materials.hornMaterial} castShadow />

        {/* Second pair (smaller) */}
        <mesh geometry={smallHorn} position={[-0.27, 0.18, -0.18]} rotation={[-0.6, 0.5, 1.0]} scale={profile.hornScale * 0.95} material={materials.hornMaterial} castShadow />
        <mesh geometry={smallHorn} position={[0.27, 0.18, -0.18]} rotation={[-0.6, -0.5, -1.0]} scale={profile.hornScale * 0.95} material={materials.hornMaterial} castShadow />

        {/* Cheek horns (pointing back-down) */}
        <mesh geometry={cheekHorn} position={[-0.30, -0.06, -0.05]} rotation={[0.3, 0.4, 1.6]} scale={profile.cheekHornScale} material={materials.hornMaterial} castShadow />
        <mesh geometry={cheekHorn} position={[0.30, -0.06, -0.05]} rotation={[0.3, -0.4, -1.6]} scale={profile.cheekHornScale} material={materials.hornMaterial} castShadow />

        {/* Tiny spikes around skull */}
        {[
          [-0.1, 0.32, -0.15, -0.8, 0, 0.5],
          [0.1, 0.32, -0.15, -0.8, 0, -0.5],
          [-0.28, 0.05, -0.20, -0.3, 0.6, 1.4],
          [0.28, 0.05, -0.20, -0.3, -0.6, -1.4],
        ].map((p, i) => (
          <mesh key={i} geometry={tinyHorn} position={[p[0], p[1], p[2]]} rotation={[p[3], p[4], p[5]]} material={materials.hornMaterial} />
        ))}

        {/* Crest of small spikes along center top */}
        {Array.from({ length: profile.crestCount }).map((_, i) => {
          const z = -0.22 + i * (0.45 / Math.max(1, profile.crestCount - 1));
          return (
          <mesh key={`crest${i}`} geometry={tinyHorn} position={[0, 0.32, z]} rotation={[-0.5 + i*0.08, 0, 0]} scale={(0.52 + i*0.035) * profile.dorsalSize} material={materials.hornMaterial} castShadow />
        );})}

        {/* Crown frill for serpent / forest / mirage morphs */}
        {profile.hasCrownFrill && [-1, 1].map(side => (
          <group key={`frill${side}`} position={[side * 0.18, 0.18, -0.08]} rotation={[0.2, 0, side * 0.75]}>
            <mesh material={materials.membraneMaterial} castShadow>
              <planeGeometry args={[0.36, 0.58, 8, 8]} />
            </mesh>
            <mesh geometry={smallHorn} position={[0, 0.22, 0]} rotation={[-0.6, 0, 0]} scale={0.45} material={materials.hornMaterial} />
          </group>
        ))}

        {/* Upper teeth : fixed to skull */}
        {[0, 1, 2, 3, 4, 5].map(i => {
          const angle = (i - 2.5) * 0.18;
          const z = 0.55 - Math.abs(i - 2.5) * 0.05;
          const x = Math.sin(angle) * 0.15;
          return (
            <mesh key={`ut${i}`} geometry={i === 1 || i === 4 ? fang : (i === 0 || i === 5 ? toothSmall : toothLarge)}
              position={[x, -0.09, z]}
              rotation={[Math.PI, angle, 0]}
              material={materials.toothMaterial} />
          );
        })}

        {/* Lower jaw */}
        <group ref={jaw} position={[0, -0.14, 0.12]} scale={profile.jawScale}>
          <mesh geometry={jawGeo} material={materials.scaleMaterial} castShadow receiveShadow />
          {/* Jaw underside */}
          <mesh position={[0, -0.05, 0.35]} rotation={[Math.PI/2, 0, 0]} material={materials.bellyMaterial}>
            <sphereGeometry args={[0.17, 16, 8, 0, Math.PI*2, 0, Math.PI * 0.42]} />
          </mesh>
          {/* Chin spikes */}
          <mesh geometry={tinyHorn} position={[0, -0.10, 0.50]} rotation={[Math.PI*0.6, 0, 0]} scale={0.7} material={materials.hornMaterial} />
          <mesh geometry={tinyHorn} position={[-0.07, -0.10, 0.32]} rotation={[Math.PI*0.65, 0, 0]} scale={0.55} material={materials.hornMaterial} />
          <mesh geometry={tinyHorn} position={[0.07, -0.10, 0.32]} rotation={[Math.PI*0.65, 0, 0]} scale={0.55} material={materials.hornMaterial} />
          {/* Lower teeth */}
          {[0, 1, 2, 3, 4, 5].map(i => {
            const angle = (i - 2.5) * 0.18;
            const z = 0.42 - Math.abs(i - 2.5) * 0.05;
            const x = Math.sin(angle) * 0.13;
            return (
              <mesh key={`lt${i}`} geometry={i === 1 || i === 4 ? fang : (i === 0 || i === 5 ? toothSmall : toothLarge)}
                position={[x, 0.04, z]}
                rotation={[0, angle, 0]}
                material={materials.toothMaterial} />
            );
          })}
          {/* Tongue */}
          <mesh position={[0, 0.02, 0.30]} rotation={[Math.PI*0.05, 0, 0]} material={new THREE.MeshStandardMaterial({ color: '#7a2a3a', roughness: 0.5 })}>
            <capsuleGeometry args={[0.06, 0.30, 4, 12]} />
            <primitive object={new THREE.Matrix4().makeRotationX(Math.PI/2)} attach="matrix" />
          </mesh>
        </group>

        {/* Mouth glow when breathing */}
        <pointLight position={[0, -0.05, 0.55]} intensity={breathing ? 6 : 0.5} distance={4.5} color={materials.palette.emissive} decay={2} />
        {/* Internal glow sphere visible while breathing */}
        <mesh position={[0, -0.05, 0.50]} visible={breathing}>
          <sphereGeometry args={[0.22, 16, 12]} />
          <meshBasicMaterial color={materials.palette.emissive} transparent opacity={0.65} />
        </mesh>
        {/* Light leak from beneath scales (ambient occlusion glow) */}
        <pointLight position={[0, -0.15, 0.15]} intensity={breathing ? 1.5 : 0.1} distance={1.5} color={materials.palette.emissive} decay={2} />
      </group>
    );
  };

  // ─── Wing assembly ───
  const Wing = ({ side, fingerRef1, fingerRef2 }: { side: 1 | -1; fingerRef1: React.RefObject<THREE.Group | null>; fingerRef2: React.RefObject<THREE.Group | null>; }) => {
    return (
      <group>
        {/* Shoulder hump */}
        <mesh position={[side * 0.05, 0, 0]} material={materials.scaleMaterial} castShadow>
          <sphereGeometry args={[0.32, 18, 14]} />
        </mesh>

        {/* Humerus (upper arm) */}
        <mesh position={[side * 1.0, -0.05, 0.05]} rotation={[0, 0, side * 0.3]} material={materials.scaleMaterial} castShadow>
          <capsuleGeometry args={[0.13, 1.85 * profile.wingFingerScale, 6, 14]} />
          <primitive object={new THREE.Matrix4().makeRotationZ(Math.PI/2)} attach="matrix" />
        </mesh>

        {/* Elbow joint */}
        <mesh position={[side * 2.0, -0.25, 0.1]} material={materials.scaleMaterial} castShadow>
          <sphereGeometry args={[0.16, 16, 14]} />
        </mesh>

        {/* Forearm group (for finger animation) */}
        <group position={[side * 2.0, -0.25, 0.1]} ref={fingerRef1}>
          {/* Forearm/radius */}
          <mesh position={[side * 0.90, -0.18, 0.05]} rotation={[0, 0, side * 0.5]} material={materials.scaleMaterial} castShadow>
            <capsuleGeometry args={[0.105, 1.70 * profile.wingFingerScale, 6, 12]} />
            <primitive object={new THREE.Matrix4().makeRotationZ(Math.PI/2)} attach="matrix" />
          </mesh>

          {/* Wrist & wing claw */}
          <mesh position={[side * 1.85, -0.42, 0.10]} material={materials.scaleMaterial}>
            <sphereGeometry args={[0.10, 14, 12]} />
          </mesh>
          <mesh geometry={wingClaw} position={[side * 1.95, -0.45, 0.13]} rotation={[0, 0, side * 0.4 + Math.PI * 0.5]} material={materials.clawMaterial} />

          {/* Fingers - 4 phalanges spreading out */}
          <group ref={fingerRef2}>
            {[
              { length: 4.8 * profile.wingFingerScale, angle: 0.18, baseR: 0.075, taper: 0.85 },
              { length: 4.3 * profile.wingFingerScale, angle: 0.42, baseR: 0.065, taper: 0.82 },
              { length: 3.6 * profile.wingFingerScale, angle: 0.68, baseR: 0.058, taper: 0.78 },
              { length: 2.8 * profile.wingFingerScale, angle: 0.95, baseR: 0.05, taper: 0.75 },
            ].map((f, i) => {
              const dx = side * Math.cos(f.angle) * f.length * 0.5;
              const dy = -Math.sin(f.angle) * f.length * 0.5;
              return (
                <group key={i} position={[side * 0.05, 0, 0]}>
                  <mesh
                    position={[dx, dy, 0.04 + i * 0.025]}
                    rotation={[0, 0, side * (Math.PI / 2 + f.angle)]}
                    material={materials.scaleMaterial}
                    castShadow
                  >
                    <capsuleGeometry args={[f.baseR * f.taper, f.length * 0.9, 5, 10]} />
                  </mesh>
                  {/* Finger tip claw */}
                  <mesh
                    geometry={wingClaw}
                    position={[dx * 2.0 + side * 0.05, dy * 2.0 - 0.05, 0.04 + i * 0.025]}
                    rotation={[0, 0, side * (Math.PI / 2 + f.angle) + (side === 1 ? 0.3 : -0.3)]}
                    scale={0.7}
                    material={materials.clawMaterial}
                  />
                </group>
              );
            })}

            {/* Wing membrane */}
            <mesh
              geometry={wingMembraneGeo}
              position={[side * 0.1, -0.05, -0.02]}
              rotation={[Math.PI/2 - 0.02, 0, side === 1 ? -Math.PI/2 : Math.PI/2]}
              scale={[side * profile.membraneScale[0], profile.membraneScale[1], profile.membraneScale[2]]}
              material={materials.membraneMaterial}
              castShadow
              receiveShadow
            />
          </group>
        </group>
      </group>
    );
  };

  // ─── Leg assembly ───
  const Leg = ({ position, rotation, isHind = false, scale = 1 }: { position: [number, number, number]; rotation: [number, number, number]; isHind?: boolean; scale?: number; }) => {
    return (
      <group position={position} rotation={rotation} scale={scale}>
        {/* Hip/shoulder */}
        <mesh material={materials.scaleMaterial} castShadow>
          <sphereGeometry args={[0.20, 16, 12]} />
        </mesh>
        {/* Upper leg */}
        <mesh position={[0, -0.42, 0]} rotation={[isHind ? 0.3 : -0.1, 0, 0]} material={materials.scaleMaterial} castShadow>
          <capsuleGeometry args={[0.16, 0.62, 6, 14]} />
        </mesh>
        {/* Knee */}
        <mesh position={[0, -0.78, isHind ? 0.18 : -0.1]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.14, 14, 12]} />
        </mesh>
        {/* Lower leg */}
        <mesh position={[0, -1.10, isHind ? 0.05 : -0.05]} rotation={[isHind ? -0.5 : 0.2, 0, 0]} material={materials.scaleMaterial} castShadow>
          <capsuleGeometry args={[0.115, 0.55, 5, 12]} />
        </mesh>
        {/* Ankle */}
        <mesh position={[0, -1.40, isHind ? 0.18 : 0]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.105, 14, 10]} />
        </mesh>
        {/* Foot */}
        <mesh position={[0, -1.45, isHind ? 0.32 : 0.10]} rotation={[isHind ? 0.5 : 0.25, 0, 0]} material={materials.scaleMaterial} castShadow>
          <boxGeometry args={[0.22, 0.085, 0.30]} />
        </mesh>
        {/* Claws (3 forward + 1 back for hind) */}
        {[-0.08, 0, 0.08].map((cx, i) => (
          <mesh
            key={i}
            geometry={isHind ? bigClaw : claw}
            position={[cx, -1.48, isHind ? 0.45 : 0.22]}
            rotation={[Math.PI - 0.2 - i * 0.05, 0, (i - 1) * 0.18]}
            material={materials.clawMaterial}
            castShadow
          />
        ))}
        {/* Hind: extra dewclaw */}
        {isHind && (
          <mesh geometry={claw} position={[0, -1.45, 0.18]} rotation={[Math.PI - 0.6, 0, 0]} scale={0.7} material={materials.clawMaterial} />
        )}
      </group>
    );
  };

  return (
    <group ref={root} position={[0, 3, 0]} scale={profile.rootScale}>
      {/* Shadow blob underneath */}
      <mesh position={[0, -4, 0]} rotation={[-Math.PI/2, 0, 0]}>
        <circleGeometry args={[3.5, 32]} />
        <meshBasicMaterial color="#000" transparent opacity={0.18} />
      </mesh>

      <group ref={body}>
        {/* ═══ Main torso ═══ */}
        {/* Chest */}
        <mesh position={[0, 0, 0.5]} rotation={[Math.PI/2, 0, 0]} scale={profile.chestScale} material={materials.scaleMaterial} castShadow receiveShadow>
          <sphereGeometry args={[0.95, 28, 22]} />
        </mesh>
        {/* Mid body */}
        <mesh position={[0, -0.05, -0.4]} rotation={[Math.PI/2, 0, 0]} scale={profile.midScale} material={materials.scaleMaterial} castShadow receiveShadow>
          <sphereGeometry args={[0.88, 26, 20]} />
        </mesh>
        {/* Hips */}
        <mesh position={[0, -0.08, -1.20]} rotation={[Math.PI/2, 0, 0]} scale={profile.hipScale} material={materials.scaleMaterial} castShadow receiveShadow>
          <sphereGeometry args={[0.78, 24, 20]} />
        </mesh>

        {/* Belly : single elongated capsule under chest+mid */}
        <mesh position={[0, -0.55, -0.2]} rotation={[Math.PI/2, 0, 0]} scale={profile.bellyScale} material={materials.bellyMaterial} castShadow>
          <capsuleGeometry args={[0.62, 1.75, 8, 24]} />
        </mesh>

        {/* Back muscle definition (slight rise above shoulders) */}
        <mesh position={[0, 0.55, 0.30]} rotation={[Math.PI/2, 0, 0]} material={materials.scaleMaterial}>
          <sphereGeometry args={[0.42, 18, 12, 0, Math.PI*2, 0, Math.PI*0.5]} />
        </mesh>

        {/* ═══ Dorsal crest of spikes along back ═══ */}
        {Array.from({ length: profile.dorsalCount }).map((_, i) => {
          const z = 0.85 - i * 0.22;
          const size = (1.0 - Math.abs(i - profile.dorsalCount * 0.35) * 0.045) * profile.dorsalSize;
          return (
            <mesh
              key={`dorsal${i}`}
              geometry={spineSpike}
              position={[0, 0.65 - i * 0.018, z]}
              rotation={[-Math.PI/2 - 0.1 + i * 0.015, 0, 0]}
              scale={Math.max(0.25, size)}
              material={materials.hornMaterial}
              castShadow
            />
          );
        })}

        {/* Lateral ridges on flanks */}
        {Array.from({ length: 6 }).map((_, i) => {
          const z = 0.5 - i * 0.32;
          return (
            <group key={`flank${i}`}>
              <mesh geometry={tinyHorn} position={[-0.78, -0.05, z]} rotation={[0, 0, 1.4]} scale={profile.lateralSpikeScale} material={materials.hornMaterial} />
              <mesh geometry={tinyHorn} position={[0.78, -0.05, z]} rotation={[0, 0, -1.4]} scale={profile.lateralSpikeScale} material={materials.hornMaterial} />
            </group>
          );
        })}

        {/* ═══ Neck: chain of bones ═══ */}
        <group position={[0, 0.45, 1.20]} rotation={[-0.35, 0, 0]}>
          <NeckBone index={0} total={profile.neckBones} length={profile.neckLength} baseR={profile.neckBaseR} tipR={profile.neckTipR} />
        </group>

        {/* ═══ Tail: chain of bones ═══ */}
        <group position={[0, -0.05, -1.85]} rotation={[0.08, 0, 0]}>
          <TailBone index={0} total={profile.tailBones} length={profile.tailLength} baseR={profile.tailBaseR} tipR={profile.tailTipR} />
        </group>

        {/* ═══ Wings ═══ */}
        <group position={[-0.85, 0.40, 0.30]} scale={profile.wingScale} ref={leftWing}>
          <Wing side={-1} fingerRef1={leftWingFinger1} fingerRef2={leftWingFinger2} />
        </group>
        <group position={[0.85, 0.40, 0.30]} scale={profile.wingScale} ref={rightWing}>
          <Wing side={1} fingerRef1={rightWingFinger1} fingerRef2={rightWingFinger2} />
        </group>

        {/* ═══ Legs ═══ */}
        {/* Front legs */}
        {profile.frontLegs && (
          <>
            <group ref={leftFrontLeg}>
              <Leg position={[-0.62, -0.30, 0.65]} rotation={[0.95, 0.20, 0.10]} scale={profile.frontLegScale} />
            </group>
            <group ref={rightFrontLeg}>
              <Leg position={[0.62, -0.30, 0.65]} rotation={[0.95, -0.20, -0.10]} scale={profile.frontLegScale} />
            </group>
          </>
        )}
        {/* Hind legs (larger, more powerful) */}
        <group ref={leftHindLeg}>
          <Leg position={[-0.58, -0.22, -1.05]} rotation={[1.25, 0.15, 0.05]} isHind scale={profile.hindLegScale} />
        </group>
        <group ref={rightHindLeg}>
          <Leg position={[0.58, -0.22, -1.05]} rotation={[1.25, -0.15, -0.05]} isHind scale={profile.hindLegScale} />
        </group>
      </group>
    </group>
  );
});

export type { DragonAPI };
