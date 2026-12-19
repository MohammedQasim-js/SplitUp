'use client';

import { useState } from 'react';
import { SCENE_PALETTE } from './webgl-utils';

export interface SceneMarkerData {
  id: string;
  label: string;
  value: string;
  note: string;
  position: [number, number, number];
  tone?: 'primary' | 'brass' | 'risk' | 'caution';
}

export interface InteractiveMarkersProps {
  markers: SceneMarkerData[];
  activeMarkerId: string | null;
  onSelect: (id: string | null) => void;
}

const TONE_HEX: Record<NonNullable<SceneMarkerData['tone']>, string> = {
  primary: SCENE_PALETTE.primary,
  brass: SCENE_PALETTE.brass,
  risk: SCENE_PALETTE.risk,
  caution: SCENE_PALETTE.caution,
};

export function InteractiveMarkers({
  markers,
  activeMarkerId,
  onSelect,
}: InteractiveMarkersProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <group>
      {markers.map((marker) => {
        const isActive = marker.id === activeMarkerId;
        const isHovered = marker.id === hoveredId;
        const toneColor = TONE_HEX[marker.tone ?? 'primary'];
        const scale = isActive ? 1.24 : isHovered ? 1.12 : 1;

        return (
          <group key={marker.id} position={marker.position} scale={scale}>
            <mesh position={[0, 0.24, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.48, 8]} />
              <meshStandardMaterial
                color={isActive ? SCENE_PALETTE.dark : SCENE_PALETTE.brassDark}
                roughness={0.42}
                metalness={0.68}
              />
            </mesh>

            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.14, 0.22, 20]} />
              <meshStandardMaterial
                color={toneColor}
                roughness={0.35}
                metalness={0.25}
                transparent
                opacity={isActive ? 0.92 : isHovered ? 0.65 : 0.38}
              />
            </mesh>

            <mesh
              position={[0, 0.54, 0]}
              onClick={(event) => {
                event.stopPropagation();
                onSelect(isActive ? null : marker.id);
              }}
              onPointerOver={(event) => {
                event.stopPropagation();
                setHoveredId(marker.id);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredId((prev) => (prev === marker.id ? null : prev));
                document.body.style.cursor = 'auto';
              }}
            >
              <octahedronGeometry args={[0.16, 0]} />
              <meshStandardMaterial
                color={toneColor}
                roughness={0.26}
                metalness={0.45}
                emissive={toneColor}
                emissiveIntensity={isActive ? 0.55 : isHovered ? 0.35 : 0.16}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
