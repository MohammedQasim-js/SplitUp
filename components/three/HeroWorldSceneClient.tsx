'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { usePrefersReducedMotion } from '@/hooks/use-reduced-motion';
import { StoryCanvas } from './StoryCanvas';
import { StoryCamera } from './StoryCamera';
import { StoryEnvironment } from './StoryEnvironment';
import {
  BotanicalCluster,
  BrassCoinStack,
  FloatingIslandBase,
  GlassReservoir,
  LandmarkArch,
  TerraceTile,
} from './SceneObjects';
import { SCENE_PALETTE, createRoughnessTexture, createStoneTexture } from './webgl-utils';
import { cn } from '@/lib/utils';

function HeroDiorama({ isSoftwareGl }: { isSoftwareGl: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);
  const { invalidate } = useThree();

  const textures = useMemo(
    () => ({
      stoneTexture: createStoneTexture(21, '#dce7e1'),
      stoneRoughness: createRoughnessTexture(53),
    }),
    []
  );

  useEffect(() => {
    invalidate();
    return () => {
      textures.stoneTexture?.dispose();
      textures.stoneRoughness?.dispose();
    };
  }, [textures, invalidate]);

  useFrame((_, rawDelta) => {
    if (isSoftwareGl || !groupRef.current) return;
    phaseRef.current += Math.min(rawDelta, 0.05) * 0.55;
    groupRef.current.position.y = Math.sin(phaseRef.current) * 0.055;
    groupRef.current.rotation.y = Math.sin(phaseRef.current * 0.45) * 0.04;
  });

  return (
    <group ref={groupRef}>
      <FloatingIslandBase
        radius={3.25}
        thickness={1.85}
        topColor="#7ea892"
        stoneTexture={textures.stoneTexture}
        stoneRoughness={textures.stoneRoughness}
      />

      <TerraceTile
        position={[-1.45, 0.02, 0.85]}
        size={[1.25, 0.24, 1.25]}
        rotationY={0.14}
        color="#d9e5df"
        rimColor={SCENE_PALETTE.primary}
        stoneTexture={textures.stoneTexture}
      />
      <TerraceTile
        position={[0, 0.04, 0.1]}
        size={[1.38, 0.26, 1.38]}
        color="#e2ebe7"
        rimColor={SCENE_PALETTE.brass}
        stoneTexture={textures.stoneTexture}
      />
      <TerraceTile
        position={[1.5, 0.02, -0.55]}
        size={[1.3, 0.26, 1.3]}
        rotationY={-0.16}
        color="#dce6e0"
        rimColor={SCENE_PALETTE.surface}
        stoneTexture={textures.stoneTexture}
      />

      <TerraceTile
        position={[-1.55, 0.02, -0.88]}
        size={[1.15, 0.24, 1.15]}
        rotationY={0.2}
        color="#d7e1dc"
        rimColor={SCENE_PALETTE.caution}
        stoneTexture={textures.stoneTexture}
      />

      <GlassReservoir
        position={[1.5, 0.26, -0.55]}
        radius={0.5}
        height={1.68}
        fillRatio={0.68}
        liquidColor={SCENE_PALETTE.water}
        stoneTexture={textures.stoneTexture}
        stoneRoughness={textures.stoneRoughness}
      />

      <LandmarkArch
        position={[0, 0.3, 0.05]}
        scale={0.96}
        stoneTexture={textures.stoneTexture}
        stoneRoughness={textures.stoneRoughness}
        accentColor={SCENE_PALETTE.brass}
        beaconEmissive
      />

      <group position={[-1.45, 0.26, 0.85]}>
        <BrassCoinStack position={[-0.18, 0, 0.04]} count={6} radius={0.22} />
        <BrassCoinStack position={[0.24, 0, -0.06]} count={4} radius={0.2} />
      </group>

      <group position={[-1.55, 0.26, -0.88]}>
        <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.88, 0.42]} />
          <meshStandardMaterial color={SCENE_PALETTE.primary} roughness={0.52} metalness={0.14} />
        </mesh>
        <mesh position={[0.32, 0.62, -0.14]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 1.24, 0.36]} />
          <meshStandardMaterial color={SCENE_PALETTE.caution} roughness={0.56} metalness={0.18} />
        </mesh>
      </group>

      <BotanicalCluster position={[2.35, 0.02, 0.85]} scale={0.86} />
      <BotanicalCluster position={[-2.42, 0.02, 0.1]} scale={0.74} foliageColor="#3a7162" tipColor="#639a85" />
      <BotanicalCluster position={[0.45, 0.02, -2.05]} scale={0.68} />
      <BotanicalCluster position={[-0.25, 0.02, 2.15]} scale={0.56} />
    </group>
  );
}

function HeroStaticFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[linear-gradient(155deg,#e4eeea_0%,#c6dbd2_100%)]">
      <Image
        src="/images/hero-splitup-paths.jpg"
        alt="Stylized illustration of branching financial choice paths across serene sage terraces"
        fill
        sizes="(max-width: 1024px) 100vw, 48vw"
        referrerPolicy="no-referrer"
        className="object-cover"
      />
    </div>
  );
}

export default function HeroWorldSceneClient({ className }: { className?: string }) {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div className={cn('relative h-full w-full', className)}>
        <HeroStaticFallback />
      </div>
    );
  }

  return (
    <StoryCanvas
      ariaLabel="Interactive 3D floating island representing branching financial choices, savings reservoir, and brass coin stacks"
      initialCameraPosition={[0.45, 3.65, 7.5]}
      fov={35}
      fallback={<HeroStaticFallback />}
      overlayCaption="Drag to explore the branching world"
      className={className}
      testId="hero-world-canvas"
    >
      {({ isSoftwareGl, resetCounter }) => (
        <>
          <StoryEnvironment mood="hero" isSoftwareGl={isSoftwareGl} />
          <StoryCamera
            targetPosition={[0.45, 3.65, 7.5]}
            lookAtTarget={[0, 0.45, 0]}
            resetCounter={resetCounter}
            isSoftwareGl={isSoftwareGl}
            minDistance={5.4}
            maxDistance={12.5}
          />
          <HeroDiorama isSoftwareGl={isSoftwareGl} />
        </>
      )}
    </StoryCanvas>
  );
}
