import * as THREE from 'three';
import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Float, Stars } from '@react-three/drei';
import { AmbientDust, EmberParticles } from './Particles';

function FloatingRock({ position, scale = 1, rot = 0, reducedMotion = false }: { position: [number,number,number], scale?: number, rot?: number, reducedMotion?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    const t = clock.elapsedTime;
    ref.current.position.y = position[1] + Math.sin(t*0.6 + position[0]) * 0.3;
    ref.current.rotation.y = rot + t * 0.08;
  });
  return (
    <Float speed={reducedMotion ? 0 : 1.2} rotationIntensity={reducedMotion ? 0 : 0.13} floatIntensity={reducedMotion ? 0 : 0.55}>
      <group ref={ref} position={position} scale={scale}>
        <mesh castShadow receiveShadow>
          <icosahedronGeometry args={[1.4, 1]} />
          <meshStandardMaterial color="#b9b5ae" roughness={0.84} metalness={0.03} />
        </mesh>
        <mesh position={[0, -0.36, 0]}>
          <coneGeometry args={[1.15, 1.8, 6]} />
          <meshStandardMaterial color="#9a9388" roughness={0.92} />
        </mesh>
        <mesh position={[0.33, 0.66, 0.31]}>
          <sphereGeometry args={[0.41, 16, 12]} />
          <meshStandardMaterial color="#556a4f" roughness={0.95} />
        </mesh>
        <mesh position={[-0.31, 0.44, -0.45]}>
          <sphereGeometry args={[0.28, 14, 10]} />
          <meshStandardMaterial color="#607b56" roughness={0.93} />
        </mesh>
        {/* Small crystals */}
        <mesh position={[0.55, 0.25, 0.15]} rotation={[0.4, 0.8, 0.2]}>
          <coneGeometry args={[0.08, 0.35, 5]} />
          <meshStandardMaterial color="#d4c8e8" roughness={0.3} metalness={0.15} emissive="#a090c0" emissiveIntensity={0.15} />
        </mesh>
      </group>
    </Float>
  );
}

function RuinPillar({ position, h = 3.2 }: { position: [number,number,number], h?: number }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, h/2 - 2.5, 0]}>
        <cylinderGeometry args={[0.45, 0.54, h, 11]} />
        <meshStandardMaterial color="#d7d0c3" roughness={0.87} />
      </mesh>
      <mesh position={[0, h-2.5, 0]} castShadow>
        <cylinderGeometry args={[0.63, 0.5, 0.35, 14]} />
        <meshStandardMaterial color="#c9c1b3" roughness={0.8}/>
      </mesh>
      {/* Moss on pillar */}
      <mesh position={[0.28, h*0.4-2.5, 0.22]}>
        <sphereGeometry args={[0.18, 10, 8]} />
        <meshStandardMaterial color="#4a6342" roughness={0.96} />
      </mesh>
    </group>
  );
}

function WaterPlane({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current || reducedMotion) return;
    const mat = ref.current.material as THREE.MeshStandardMaterial;
    mat.opacity = 0.42 + Math.sin(clock.elapsedTime * 0.4) * 0.04;
  });
  return (
    <mesh ref={ref} position={[0, -3.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[200, 200, 1, 1]} />
      <meshStandardMaterial color="#c4b8a4" roughness={0.15} metalness={0.35} transparent opacity={0.42} />
    </mesh>
  );
}

function CloudCluster({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <sphereGeometry args={[1.4, 16, 12]} />
        <meshStandardMaterial color="#fff8ef" roughness={1} transparent opacity={0.86} />
      </mesh>
      <mesh position={[1.5, 0.2, 0]}>
        <sphereGeometry args={[1.0, 16, 12]} />
        <meshStandardMaterial color="#fff8ef" roughness={1} transparent opacity={0.8} />
      </mesh>
      <mesh position={[-1.4, 0.1, 0.2]}>
        <sphereGeometry args={[0.9, 16, 12]} />
        <meshStandardMaterial color="#fffaf0" roughness={1} transparent opacity={0.76} />
      </mesh>
    </group>
  );
}

export function SkyScene({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { size } = useThree();
  const mobile = size.width < 768;
  const fogColor = new THREE.Color('#e9cda8');
  return (
    <>
      <fog attach="fog" args={[fogColor, 30, 110]} />
      <color attach="background" args={['#f3e4cd']} />

      <Stars radius={96} depth={42} count={mobile ? 1100 : 3200} factor={1.8} fade speed={reducedMotion ? 0 : 0.35} />

      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#ffe5c7', '#a68a6e', 0.62]} />
      <directionalLight
        position={[8.5, 12.5, 5.2]}
        intensity={2.05}
        castShadow
        shadow-mapSize-width={mobile ? 1024 : 2048}
        shadow-mapSize-height={mobile ? 1024 : 2048}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        color={'#fff2df'}
      />
      <directionalLight position={[-9, 4.5, -6]} intensity={0.48} color="#f8c89c" />
      <pointLight position={[0, 6, 0]} intensity={0.55} distance={28} color="#ffcc88" />

      {/* Sun disc */}
      <mesh position={[32, 21, -28]}>
        <sphereGeometry args={[3.2, 32, 32]} />
        <meshBasicMaterial color="#ffe9c9" />
      </mesh>
      <mesh position={[32, 21, -28]}>
        <sphereGeometry args={[5.5, 32, 32]} />
        <meshBasicMaterial color="#ffe9c9" transparent opacity={0.12} depthWrite={false} />
      </mesh>

      <CloudCluster position={[-12, 7.2, -10]} scale={1.2} />
      <CloudCluster position={[13, 8.1, -6]} scale={1.4} />
      <CloudCluster position={[2, 9.8, -18]} scale={1.8} />
      <CloudCluster position={[-18, 11, -22]} scale={2} />

      <WaterPlane reducedMotion={reducedMotion} />

      <AmbientDust count={mobile ? 260 : 900} color="#ffe8c4" area={40} reducedMotion={reducedMotion} />
      <EmberParticles count={mobile ? 60 : 180} reducedMotion={reducedMotion} />

      {/* Central platform */}
      <group position={[0, -2.5, 0]}>
        <mesh receiveShadow rotation={[-Math.PI/2, 0, 0]}>
          <circleGeometry args={[15.5, 96]} />
          <meshStandardMaterial color="#ddd5c6" roughness={0.94} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i/12) * Math.PI * 2;
          const r = 12.5;
          return <RuinPillar key={i} position={[Math.cos(a)*r, 0, Math.sin(a)*r]} h={2.9 + Math.sin(i*2.1)*1.05} />;
        })}
        {Array.from({ length: 7 }).map((_, i) => {
          const a = (i/7) * Math.PI * 2 + 0.31;
          const r = 8.8;
          return (
            <mesh key={i} position={[Math.cos(a)*r, 0.85, Math.sin(a)*r]} rotation={[0, -a, 0]} castShadow>
              <torusGeometry args={[1.42, 0.17, 11, 28, Math.PI]} />
              <meshStandardMaterial color="#d8cfc0" roughness={0.82} />
            </mesh>
          );
        })}
        {/* Central altar */}
        <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.2, 2.6, 0.55, 24]} />
          <meshStandardMaterial color="#c9c0b0" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.35, 0]} castShadow>
          <cylinderGeometry args={[1.4, 1.6, 0.45, 20]} />
          <meshStandardMaterial color="#d4cbb8" roughness={0.82} />
        </mesh>
        {/* Altar flame */}
        <pointLight position={[0, 1.2, 0]} intensity={2.2} distance={7} color="#ff9944" decay={2} />
        <mesh position={[0, 0.72, 0]}>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshBasicMaterial color="#ffaa55" transparent opacity={0.65} />
        </mesh>
      </group>

      <FloatingRock position={[-10.5, 3.2, -6.7]} scale={1.35} rot={0.47} reducedMotion={reducedMotion}/>
      <FloatingRock position={[11.9, 4.15, -3.2]} scale={1.09} rot={2.1} reducedMotion={reducedMotion}/>
      <FloatingRock position={[-2.7, 5.6, -13.2]} scale={0.82} rot={1.3} reducedMotion={reducedMotion}/>
      <FloatingRock position={[7.4, 2.55, 12.4]} scale={1.22} rot={-0.9} reducedMotion={reducedMotion}/>
      <FloatingRock position={[-12.1, 1.7, 9.4]} scale={0.96} rot={0.12} reducedMotion={reducedMotion}/>
      <FloatingRock position={[14.6, 5.9, 6.7]} scale={0.76} rot={1.82} reducedMotion={reducedMotion}/>
      <FloatingRock position={[-6.2, 6.8, -2.1]} scale={0.58} rot={0.73} reducedMotion={reducedMotion}/>

      {/* Distant mountains */}
      {[
        [-34, -1.6, -32, 10.5],
        [32, -1.2, -28, 9.1],
        [-18, -1.4, -40, 8.5],
        [11, -1.4, -42, 11.2],
        [28, -1.5, -38, 7.8],
      ].map(([x,y,z,s], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]}>
          <coneGeometry args={[s as number, (s as number)*1.45, 5]} />
          <meshStandardMaterial color="#d8c6aa" roughness={1} />
        </mesh>
      ))}
    </>
  );
}
