import * as THREE from 'three';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

export function FireBreath({
  active,
  originRef,
  color = '#ff9b45'
}: {
  active: boolean;
  originRef: React.RefObject<{ getHeadWorld: () => THREE.Vector3; getMouthDirection: () => THREE.Vector3; } | null>;
  color?: string;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const sparksRef = useRef<THREE.Points>(null);
  const count = 1200;
  const sparkCount = 300;

  const { positions, seeds, sparkPos, sparkSeeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      positions[i*3] = 0; positions[i*3+1] = 0; positions[i*3+2] = 0;
      seeds[i*4] = Math.random();
      seeds[i*4+1] = Math.random() * Math.PI * 2;
      seeds[i*4+2] = 0.7 + Math.random() * 0.65;
      seeds[i*4+3] = 0.32 + Math.random() * 0.9;
    }
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkSeeds = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      sparkPos[i*3] = 0; sparkPos[i*3+1] = 0; sparkPos[i*3+2] = 0;
      sparkSeeds[i*3] = Math.random();
      sparkSeeds[i*3+1] = Math.random() * Math.PI * 2;
      sparkSeeds[i*3+2] = 0.85 + Math.random() * 0.8;
    }
    return { positions, seeds, sparkPos, sparkSeeds };
  }, []);

  useFrame((state) => {
    const pts = pointsRef.current;
    const sparks = sparksRef.current;
    if (!pts) return;
    const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
    const time = state.clock.elapsedTime;
    const origin = originRef.current?.getHeadWorld() ?? new THREE.Vector3(0, 2.8, 2.8);
    const dir = originRef.current?.getMouthDirection() ?? new THREE.Vector3(0, -0.08, 1);

    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0,1,0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();

    const life = active ? 1 : Math.max(0, 1 - (state.clock.elapsedTime % 5) * 0.7);
    (pts.material as THREE.PointsMaterial).opacity = active ? 1 : life * 0.45;
    if (sparks) (sparks.material as THREE.PointsMaterial).opacity = active ? 0.9 : life * 0.3;

    for (let i=0;i<count;i++) {
      const seed = seeds[i*4];
      const ang = seeds[i*4+1];
      const speed = seeds[i*4+2];
      const offset = seeds[i*4+3];
      const t = ((time * 1.15 + offset) % 2.2);
      const progress = t / 2.2;

      const spread = 0.21 + progress * 0.48;
      const r = Math.sqrt(seed) * spread;
      const a = ang + progress * 1.9;

      const radialX = Math.cos(a) * r;
      const radialY = Math.sin(a) * r;
      const forward = progress * (7.2 * speed);

      const px = origin.x + dir.x * forward + right.x * radialX + up.x * radialY + Math.sin(time*8+i)*0.04;
      const py = origin.y + dir.y * forward + right.y * radialX + up.y * radialY + Math.sin(time*6.2+i*0.8) * 0.03 + progress * 0.15;
      const pz = origin.z + dir.z * forward + right.z * radialX + up.z * radialY;

      pos.setXYZ(i, px, py, pz);
    }
    pos.needsUpdate = true;

    // Sparks
    if (sparks) {
      const sp = sparks.geometry.attributes.position as THREE.BufferAttribute;
      for (let i=0;i<sparkCount;i++) {
        const seed = sparkSeeds[i*3];
        const ang = sparkSeeds[i*3+1];
        const speed = sparkSeeds[i*3+2];
        const t = ((time * 1.4 + seed * 2) % 1.6);
        const progress = t / 1.6;
        const spread = 0.12 + progress * 0.35;
        const r = Math.sqrt(seed) * spread;
        const forward = progress * (5.5 * speed);
        const px = origin.x + dir.x * forward + Math.cos(ang)*r + Math.sin(time*12+i)*0.02;
        const py = origin.y + dir.y * forward + Math.sin(ang)*r + progress * 0.25;
        const pz = origin.z + dir.z * forward;
        sp.setXYZ(i, px, py, pz);
      }
      sp.needsUpdate = true;
    }
  });

  return (
    <group>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.195}
          color={color}
          transparent
          opacity={1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
      <points ref={sparksRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sparkPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.095}
          color="#ffeebb"
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

export function FireCone({ active, originRef }: { active: boolean; originRef: React.RefObject<any> }) {
  const coneRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!coneRef.current || !originRef.current) return;
    const p = originRef.current.getHeadWorld();
    const dir = originRef.current.getMouthDirection();
    const target = p.clone().addScaledVector(dir, 2.55);
    coneRef.current.position.copy(target);
    coneRef.current.lookAt(p.clone().addScaledVector(dir, 8));
    coneRef.current.rotateX(Math.PI/2);
    const sc = active ? 1 : 0.001;
    coneRef.current.scale.setScalar(THREE.MathUtils.lerp(coneRef.current.scale.x, sc, 0.21));
    if (innerRef.current) {
      innerRef.current.position.copy(target);
      innerRef.current.lookAt(p.clone().addScaledVector(dir, 8));
      innerRef.current.rotateX(Math.PI/2);
      innerRef.current.scale.setScalar(THREE.MathUtils.lerp(innerRef.current.scale.x, sc * 0.65, 0.21));
    }
  });
  return (
    <group>
      <mesh ref={coneRef} visible>
        <coneGeometry args={[1.35, 5.8, 48, 1, true]} />
        <meshBasicMaterial color="#ffb567" transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={innerRef} visible>
        <coneGeometry args={[0.85, 4.2, 36, 1, true]} />
        <meshBasicMaterial color="#ff8844" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
