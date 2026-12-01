import * as THREE from 'three';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

export function AmbientDust({ count = 800, color = '#ffe8c4', area = 35, reducedMotion = false }: { count?: number; color?: string; area?: number; reducedMotion?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i*3] = (Math.random() - 0.5) * area;
      positions[i*3+1] = Math.random() * 18 - 3;
      positions[i*3+2] = (Math.random() - 0.5) * area;
      seeds[i] = Math.random() * Math.PI * 2;
    }
    return { positions, seeds };
  }, [count, area]);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i) + Math.sin(t * 0.15 + seeds[i]) * 0.003;
      const y = pos.getY(i) + Math.cos(t * 0.11 + seeds[i] * 1.3) * 0.004;
      const z = pos.getZ(i) + Math.sin(t * 0.09 + seeds[i] * 0.7) * 0.003;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.065}
        color={color}
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

export function EmberParticles({ count = 150, origin = new THREE.Vector3(0, 2, 0), reducedMotion = false }: { count?: number; origin?: THREE.Vector3; reducedMotion?: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i*3] = origin.x + (Math.random()-0.5)*8;
      positions[i*3+1] = origin.y + Math.random()*4;
      positions[i*3+2] = origin.z + (Math.random()-0.5)*8;
      seeds[i*3] = Math.random();
      seeds[i*3+1] = 0.3 + Math.random()*0.7;
      seeds[i*3+2] = Math.random()*Math.PI*2;
    }
    return { positions, seeds };
  }, [count, origin.x, origin.y, origin.z]);

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    if (!ref.current) return;
    const pos = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const speed = seeds[i*3+1];
      const offset = seeds[i*3+2];
      let y = pos.getY(i) + speed * 0.012;
      if (y > 14) y = -2;
      const x = pos.getX(i) + Math.sin(t*0.4 + offset)*0.004;
      const z = pos.getZ(i) + Math.cos(t*0.35 + offset)*0.004;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.085}
        color="#ffaa66"
        transparent
        opacity={0.75}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}
