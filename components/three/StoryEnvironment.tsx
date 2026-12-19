'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as THREE from 'three';

export interface StoryEnvironmentProps {
  mood?: 'cashflow' | 'debt' | 'seasonal' | 'inflation' | 'hero';
  isLeanSeason?: boolean;
  isSoftwareGl?: boolean;
}

const MOOD_COLORS: Record<
  NonNullable<StoryEnvironmentProps['mood']>,
  { bg: string; fog: string; key: string; keyIntensity: number; hemiSky: string; hemiGround: string }
> = {
  hero: {
    bg: '#d9e7e1',
    fog: '#cfe0d9',
    key: '#fff4dc',
    keyIntensity: 1.9,
    hemiSky: '#dfece7',
    hemiGround: '#436157',
  },
  cashflow: {
    bg: '#d9e7e1',
    fog: '#cee0d8',
    key: '#fff5e0',
    keyIntensity: 1.9,
    hemiSky: '#e2efe9',
    hemiGround: '#426056',
  },
  debt: {
    bg: '#d6e2de',
    fog: '#c9d7d2',
    key: '#ffebd6',
    keyIntensity: 1.85,
    hemiSky: '#dce6e3',
    hemiGround: '#495854',
  },
  seasonal: {
    bg: '#d2e1dc',
    fog: '#c4d5cf',
    key: '#f5f2e4',
    keyIntensity: 1.75,
    hemiSky: '#d5e4df',
    hemiGround: '#3d5852',
  },
  inflation: {
    bg: '#d8e4de',
    fog: '#cbd9d2',
    key: '#fff2d8',
    keyIntensity: 1.85,
    hemiSky: '#e1ebe6',
    hemiGround: '#485f56',
  },
};

export function StoryEnvironment({
  mood = 'cashflow',
  isLeanSeason = false,
  isSoftwareGl = false,
}: StoryEnvironmentProps) {
  const { get, invalidate } = useThree();

  const cfg = isLeanSeason
    ? {
        bg: '#bfd1ce',
        fog: '#b2c6c3',
        key: '#d3e2e0',
        keyIntensity: 1.35,
        hemiSky: '#bdcdcb',
        hemiGround: '#3a534e',
      }
    : MOOD_COLORS[mood];

  useEffect(() => {
    const store = get();
    const pmrem = new THREE.PMREMGenerator(store.gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    const targetScene = store.scene;
    const previousEnv = targetScene.environment;
    targetScene.environment = envTarget.texture;
    targetScene.environmentIntensity = 0.65;
    invalidate();

    return () => {
      targetScene.environment = previousEnv;
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [get, invalidate]);

  useEffect(() => {
    invalidate();
  }, [mood, isLeanSeason, invalidate]);

  return (
    <>
      <color attach="background" args={[cfg.bg]} />
      <fog attach="fog" args={[cfg.fog, 14, 32]} />

      <hemisphereLight args={[cfg.hemiSky, cfg.hemiGround, 0.56]} />

      <directionalLight
        position={[7.5, 11, 6.5]}
        intensity={cfg.keyIntensity}
        color={cfg.key}
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={2}
        shadow-camera-far={28}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />

      <directionalLight position={[-6.5, 4.5, -5.5]} intensity={0.45} color="#a6cfc2" />
    </>
  );
}
