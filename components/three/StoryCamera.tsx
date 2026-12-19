'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';

export interface StoryCameraProps {
  targetPosition: [number, number, number];
  lookAtTarget: [number, number, number];
  resetCounter: number;
  isSoftwareGl?: boolean;
  minDistance?: number;
  maxDistance?: number;
  enableZoom?: boolean;
}

export function StoryCamera({
  targetPosition,
  lookAtTarget,
  resetCounter,
  isSoftwareGl = false,
  minDistance = 4.5,
  maxDistance = 15,
  enableZoom = false,
}: StoryCameraProps) {
  const { invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const animatingRef = useRef(true);
  const goalPosRef = useRef(new THREE.Vector3(...targetPosition));
  const goalLookRef = useRef(new THREE.Vector3(...lookAtTarget));

  const [tx, ty, tz] = targetPosition;
  const [lx, ly, lz] = lookAtTarget;

  useEffect(() => {
    goalPosRef.current.set(tx, ty, tz);
    goalLookRef.current.set(lx, ly, lz);
    animatingRef.current = true;
    invalidate();
  }, [tx, ty, tz, lx, ly, lz, resetCounter, invalidate]);

  useFrame((frameState, rawDelta) => {
    if (!animatingRef.current) return;
    const activeCamera = frameState.camera;
    const controls = controlsRef.current;
    const delta = Math.min(rawDelta, 0.05);

    if (isSoftwareGl) {
      activeCamera.position.copy(goalPosRef.current);
      if (controls) {
        controls.target.copy(goalLookRef.current);
        controls.update();
      } else {
        activeCamera.lookAt(goalLookRef.current);
      }
      animatingRef.current = false;
      return;
    }

    const lambda = 4.5;
    activeCamera.position.set(
      THREE.MathUtils.damp(activeCamera.position.x, goalPosRef.current.x, lambda, delta),
      THREE.MathUtils.damp(activeCamera.position.y, goalPosRef.current.y, lambda, delta),
      THREE.MathUtils.damp(activeCamera.position.z, goalPosRef.current.z, lambda, delta)
    );

    if (controls) {
      controls.target.set(
        THREE.MathUtils.damp(controls.target.x, goalLookRef.current.x, lambda, delta),
        THREE.MathUtils.damp(controls.target.y, goalLookRef.current.y, lambda, delta),
        THREE.MathUtils.damp(controls.target.z, goalLookRef.current.z, lambda, delta)
      );
      controls.update();
    }

    const posDist = activeCamera.position.distanceTo(goalPosRef.current);
    const lookDist = controls ? controls.target.distanceTo(goalLookRef.current) : 0;

    if (posDist < 0.025 && lookDist < 0.025) {
      activeCamera.position.copy(goalPosRef.current);
      if (controls) {
        controls.target.copy(goalLookRef.current);
        controls.update();
      }
      animatingRef.current = false;
    } else {
      invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableZoom={enableZoom}
      enableDamping={!isSoftwareGl}
      dampingFactor={0.08}
      minDistance={minDistance}
      maxDistance={maxDistance}
      minPolarAngle={Math.PI * 0.16}
      maxPolarAngle={Math.PI * 0.48}
      onStart={() => {
        animatingRef.current = false;
      }}
      onChange={() => {
        invalidate();
      }}
    />
  );
}
