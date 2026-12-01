import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

export type CameraMode = 'orbite' | 'libre' | 'cine';

const moveState = {
  fwd: false, back: false, left: false, right: false,
  up: false, down: false, sprint: false,
};

export function CameraRig({
  mode,
  targetRef: _targetRef,
  onModeChange,
  reducedMotion = false,
}: {
  mode: CameraMode;
  targetRef: React.RefObject<THREE.Object3D | null>;
  onModeChange: (m: CameraMode) => void;
  reducedMotion?: boolean;
}) {
  const { camera, gl } = useThree();
  const yaw = useRef(0.22);
  const pitch = useRef(-0.17);
  const locked = useRef(false);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'f') { onModeChange(mode === 'libre' ? 'orbite' : 'libre'); return; }
      if (k === 'c' && !reducedMotion) { onModeChange(mode === 'cine' ? 'orbite' : 'cine'); return; }
      if (['w','z','arrowup'].includes(k)) moveState.fwd = true;
      if (['s','arrowdown'].includes(k)) moveState.back = true;
      if (['a','q','arrowleft'].includes(k)) moveState.left = true;
      if (['d','arrowright'].includes(k)) moveState.right = true;
      if (k === ' ') moveState.up = true;
      if (k === 'control' || k === 'shift') {} // shift handled separately
      if (k === 'e') moveState.up = true;
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') moveState.down = true;
      if (e.shiftKey) moveState.sprint = true;
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w','z','arrowup'].includes(k)) moveState.fwd = false;
      if (['s','arrowdown'].includes(k)) moveState.back = false;
      if (['a','q','arrowleft'].includes(k)) moveState.left = false;
      if (['d','arrowright'].includes(k)) moveState.right = false;
      if (k === ' ') moveState.up = false;
      if (k === 'e') moveState.up = false;
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') moveState.down = false;
      if (!e.shiftKey) moveState.sprint = false;
    };
    const keyDownShiftCheck = (e: KeyboardEvent)=> { if(e.shiftKey) moveState.sprint = true; };
    const keyUpShiftCheck = (e: KeyboardEvent)=> { if(!e.shiftKey) moveState.sprint = false; };

    window.addEventListener('keydown', down);
    window.addEventListener('keydown', keyDownShiftCheck);
    window.addEventListener('keyup', up);
    window.addEventListener('keyup', keyUpShiftCheck);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keydown', keyDownShiftCheck);
      window.removeEventListener('keyup', up);
      window.removeEventListener('keyup', keyUpShiftCheck);
    };
  }, [mode, onModeChange, reducedMotion]);

  // Pointer lock for libre mode
  useEffect(() => {
    if (mode !== 'libre') {
      if (document.pointerLockElement === gl.domElement) document.exitPointerLock();
      locked.current = false;
      return;
    }
    const canvas = gl.domElement;
    const onClick = () => {
      if (!locked.current) canvas.requestPointerLock();
    };
    const onLockChange = () => {
      locked.current = document.pointerLockElement === canvas;
    };
    const onMove = (e: MouseEvent) => {
      if (!locked.current) return;
      yaw.current -= e.movementX * 0.0022;
      pitch.current -= e.movementY * 0.0022;
      pitch.current = THREE.MathUtils.clamp(pitch.current, -1.33, 1.33);
    };
    canvas.addEventListener('click', onClick);
    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMove);
    return () => {
      canvas.removeEventListener('click', onClick);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMove);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
  }, [mode, gl]);

  // initialize free cam pos once
  const init = useRef(false);
  useEffect(() => {
    if (!init.current) {
      camera.position.set(0, 10, 34);
      camera.lookAt(0, 3, 0);
      init.current = true;
    }
  }, [camera]);

  useFrame((state, delta) => {
    if (mode === 'libre') {
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0,1,0)).normalize().negate();

      let mx = 0, mz = 0;
      if (moveState.fwd) mz += 1;
      if (moveState.back) mz -= 1;
      if (moveState.right) mx += 1;
      if (moveState.left) mx -= 1;

      const speed = (moveState.sprint ? 10.7 : 5.4) * Math.min(delta, 0.033);
      const move = new THREE.Vector3();
      move.addScaledVector(forward, mz * speed);
      move.addScaledVector(right, mx * speed);
      if (moveState.up) move.y += speed;
      if (moveState.down) move.y -= speed;

      camera.position.add(move);

      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ'));
      camera.quaternion.slerp(q, 0.41);

      camera.position.y = THREE.MathUtils.clamp(camera.position.y, -10.5, 33);
      return;
    }

    if (mode === 'cine' && !reducedMotion) {
      const t = state.clock.elapsedTime * 0.20;
      const r = 26;
      camera.position.set(Math.cos(t)*r, 9 + Math.sin(t*0.72)*1.5, Math.sin(t)*r);
      camera.lookAt(0, 3, 0);
    }
  });

  if (mode === 'orbite') {
    return (
      <OrbitControls
        enableDamping
        dampingFactor={0.085}
        minDistance={3.8}
        maxDistance={44}
        maxPolarAngle={Math.PI * 0.94}
        target={[0, 3, 0]}
      />
    );
  }
  return null;
}

export function resetMoveState() {
  moveState.fwd = moveState.back = moveState.left = moveState.right = moveState.up = moveState.down = moveState.sprint = false;
}
