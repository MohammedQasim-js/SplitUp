'use client';

import { useMemo } from 'react';
import { SCENE_PALETTE, clamp01 } from './webgl-utils';
import type * as THREE from 'three';

export function GlassReservoir({
  position = [0, 0, 0],
  radius = 0.62,
  height = 2.0,
  fillRatio = 0.5,
  liquidColor = SCENE_PALETTE.water,
  brassColor = SCENE_PALETTE.brass,
  stoneTexture,
  stoneRoughness,
}: {
  position?: [number, number, number];
  radius?: number;
  height?: number;
  fillRatio?: number;
  liquidColor?: string;
  brassColor?: string;
  stoneTexture?: THREE.CanvasTexture | null;
  stoneRoughness?: THREE.CanvasTexture | null;
}) {
  const safeFill = clamp01(fillRatio);
  const liquidHeight = Math.max(0.06, safeFill * (height - 0.16));

  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[radius * 1.18, radius * 1.26, 0.16, 24]} />
        <meshStandardMaterial
          color="#cedbd5"
          map={stoneTexture ?? undefined}
          roughnessMap={stoneRoughness ?? undefined}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>

      <mesh position={[0, 0.19, 0]} castShadow>
        <cylinderGeometry args={[radius * 1.05, radius * 1.08, 0.08, 24]} />
        <meshStandardMaterial color={brassColor} roughness={0.32} metalness={0.8} />
      </mesh>

      {safeFill > 0.01 && (
        <group position={[0, 0.22, 0]}>
          <mesh position={[0, liquidHeight / 2, 0]}>
            <cylinderGeometry args={[radius * 0.87, radius * 0.87, liquidHeight, 22]} />
            <meshStandardMaterial
              color={liquidColor}
              roughness={0.22}
              metalness={0.1}
              transparent
              opacity={0.94}
            />
          </mesh>
          <mesh position={[0, liquidHeight, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[radius * 0.865, 22]} />
            <meshStandardMaterial color="#79c0b2" roughness={0.16} metalness={0.12} />
          </mesh>
        </group>
      )}

      {[0.25, 0.5, 0.75].map((tick) => (
        <mesh
          key={tick}
          position={[0, 0.22 + tick * (height - 0.16), 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[radius * 1.01, 0.017, 6, 28]} />
          <meshStandardMaterial
            color={SCENE_PALETTE.dark}
            roughness={0.5}
            metalness={0.35}
            transparent
            opacity={0.5}
          />
        </mesh>
      ))}

      {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle) => (
        <mesh
          key={angle}
          position={[
            Math.cos(angle) * radius * 0.99,
            0.2 + height / 2,
            Math.sin(angle) * radius * 0.99,
          ]}
        >
          <cylinderGeometry args={[0.018, 0.018, height, 6]} />
          <meshStandardMaterial color={SCENE_PALETTE.brassDark} roughness={0.35} metalness={0.78} />
        </mesh>
      ))}

      <mesh position={[0, 0.2 + height / 2, 0]}>
        <cylinderGeometry args={[radius, radius, height, 22, 1, true]} />
        <meshStandardMaterial
          color="#7ab0a6"
          roughness={0.22}
          metalness={0.18}
          transparent
          opacity={0.22}
          depthWrite={false}
          side={2}
        />
      </mesh>

      <mesh position={[0, 0.2 + height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.044, 10, 26]} />
        <meshStandardMaterial color={brassColor} roughness={0.3} metalness={0.82} />
      </mesh>
    </group>
  );
}

export function BrassCoinStack({
  position = [0, 0, 0],
  count = 4,
  radius = 0.28,
}: {
  position?: [number, number, number];
  count?: number;
  radius?: number;
}) {
  const safeCount = Math.max(1, Math.min(12, Math.round(count)));
  const coinThickness = 0.072;

  const coins = useMemo(
    () =>
      Array.from({ length: safeCount }, (_, i) => ({
        index: i,
        y: coinThickness / 2 + i * (coinThickness + 0.008),
        offsetX: Math.sin(i * 1.9) * 0.025,
        offsetZ: Math.cos(i * 2.3) * 0.022,
      })),
    [safeCount]
  );

  return (
    <group position={position}>
      {coins.map((coin) => (
        <group key={coin.index} position={[coin.offsetX, coin.y, coin.offsetZ]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[radius, radius, coinThickness, 18]} />
            <meshStandardMaterial color={SCENE_PALETTE.brass} roughness={0.28} metalness={0.82} />
          </mesh>
          <mesh position={[0, coinThickness / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[radius * 0.68, radius * 0.84, 18]} />
            <meshStandardMaterial color={SCENE_PALETTE.brassDark} roughness={0.36} metalness={0.78} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function LandmarkArch({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  stoneTexture,
  stoneRoughness,
  accentColor = SCENE_PALETTE.brass,
  beaconEmissive = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  stoneTexture?: THREE.CanvasTexture | null;
  stoneRoughness?: THREE.CanvasTexture | null;
  accentColor?: string;
  beaconEmissive?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {[-0.58, 0.58].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.38, 0.16, 0.38]} />
            <meshStandardMaterial color="#9eb5ac" map={stoneTexture ?? undefined} roughness={0.88} metalness={0.04} />
          </mesh>
          <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 1.32, 0.24]} />
            <meshStandardMaterial
              color="#d6e2dc"
              map={stoneTexture ?? undefined}
              roughnessMap={stoneRoughness ?? undefined}
              roughness={0.82}
              metalness={0.04}
            />
          </mesh>
          <mesh position={[0, 1.5, 0]} castShadow>
            <boxGeometry args={[0.34, 0.1, 0.34]} />
            <meshStandardMaterial color={SCENE_PALETTE.dark} roughness={0.62} metalness={0.18} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, 1.52, 0]} castShadow>
        <torusGeometry args={[0.58, 0.125, 10, 22, Math.PI]} />
        <meshStandardMaterial color="#c8dad2" map={stoneTexture ?? undefined} roughness={0.78} metalness={0.04} />
      </mesh>

      <mesh position={[0, 2.2, 0]} castShadow>
        <octahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial
          color={accentColor}
          roughness={0.28}
          metalness={0.68}
          emissive={beaconEmissive ? accentColor : '#000000'}
          emissiveIntensity={beaconEmissive ? 0.5 : 0}
        />
      </mesh>
    </group>
  );
}

export function BotanicalCluster({
  position = [0, 0, 0],
  scale = 1,
  foliageColor = '#3f7c6b',
  tipColor = '#6ba38c',
}: {
  position?: [number, number, number];
  scale?: number;
  foliageColor?: string;
  tipColor?: string;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.08, 10]} />
        <meshStandardMaterial color={SCENE_PALETTE.earthUnder} roughness={0.94} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.075, 0.52, 8]} />
        <meshStandardMaterial color="#5d4c3e" roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.36, 0.56, 7]} />
        <meshStandardMaterial color={foliageColor} roughness={0.86} metalness={0.02} flatShading />
      </mesh>
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.27, 0.48, 7]} />
        <meshStandardMaterial color={tipColor} roughness={0.82} metalness={0.02} flatShading />
      </mesh>
      <mesh position={[0, 1.16, 0]} castShadow>
        <coneGeometry args={[0.16, 0.36, 6]} />
        <meshStandardMaterial color="#8ebfa7" roughness={0.78} metalness={0.02} flatShading />
      </mesh>
    </group>
  );
}

export function TerraceTile({
  position = [0, 0, 0],
  size = [1.1, 0.22, 1.1],
  rotationY = 0,
  color = SCENE_PALETTE.stoneLight,
  rimColor = SCENE_PALETTE.surface,
  stoneTexture,
}: {
  position?: [number, number, number];
  size?: [number, number, number];
  rotationY?: number;
  color?: string;
  rimColor?: string;
  stoneTexture?: THREE.CanvasTexture | null;
}) {
  const [w, h, d] = size;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, h * 0.22, 0]} receiveShadow>
        <boxGeometry args={[w * 0.92, h * 0.44, d * 0.92]} />
        <meshStandardMaterial color={SCENE_PALETTE.stoneDark} roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh position={[0, h * 0.62, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, h * 0.42, d]} />
        <meshStandardMaterial color={rimColor} roughness={0.78} metalness={0.05} />
      </mesh>
      <mesh position={[0, h * 0.92, 0]} receiveShadow castShadow>
        <boxGeometry args={[w * 0.9, h * 0.24, d * 0.9]} />
        <meshStandardMaterial color={color} map={stoneTexture ?? undefined} roughness={0.84} metalness={0.03} />
      </mesh>
    </group>
  );
}

export function FloatingIslandBase({
  radius = 3.2,
  thickness = 1.6,
  topColor = '#7ea892',
  stoneTexture,
  stoneRoughness,
}: {
  radius?: number;
  thickness?: number;
  topColor?: string;
  stoneTexture?: THREE.CanvasTexture | null;
  stoneRoughness?: THREE.CanvasTexture | null;
}) {
  return (
    <group>
      <mesh position={[0, -0.14, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[radius, radius * 0.96, 0.28, 12]} />
        <meshStandardMaterial
          color={topColor === '#a9cdb8' ? '#7ea892' : topColor}
          map={stoneTexture ?? undefined}
          roughnessMap={stoneRoughness ?? undefined}
          roughness={0.86}
          metalness={0.03}
          flatShading
        />
      </mesh>

      <mesh position={[0, 0.01, 0]} receiveShadow>
        <cylinderGeometry args={[radius * 0.84, radius * 0.86, 0.06, 12]} />
        <meshStandardMaterial color="#d5e2db" map={stoneTexture ?? undefined} roughness={0.82} metalness={0.04} />
      </mesh>

      <mesh position={[0, -0.48, 0]} receiveShadow>
        <cylinderGeometry args={[radius * 0.93, radius * 0.72, 0.44, 10]} />
        <meshStandardMaterial color="#4e6d62" roughness={0.94} metalness={0.02} flatShading />
      </mesh>

      <mesh position={[0, -0.7 - thickness * 0.42, 0]} rotation={[Math.PI, 0.35, 0]}>
        <coneGeometry args={[radius * 0.7, thickness * 0.84, 9]} />
        <meshStandardMaterial color="#3c554c" roughness={0.95} metalness={0.02} flatShading />
      </mesh>
    </group>
  );
}
