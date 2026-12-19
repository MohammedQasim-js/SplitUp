'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { EngineFinancialState, ScenarioDefinition } from '@/types/scenario';
import {
  BotanicalCluster,
  BrassCoinStack,
  FloatingIslandBase,
  GlassReservoir,
  LandmarkArch,
  TerraceTile,
} from './SceneObjects';
import { SCENE_PALETTE, clamp01, createRoughnessTexture, createStoneTexture } from './webgl-utils';

export interface AnimatedSceneProps {
  scenario: ScenarioDefinition;
  state: EngineFinancialState;
  currentMonth: number;
  currentStepIndex: number;
  isSoftwareGl?: boolean;
}

function useProceduralStoneTextures(seed: number, tintHex = '#dde7e2') {
  const textures = useMemo(
    () => ({
      stoneTexture: createStoneTexture(seed, tintHex),
      stoneRoughness: createRoughnessTexture(seed + 17),
    }),
    [seed, tintHex]
  );

  useEffect(() => {
    return () => {
      textures.stoneTexture?.dispose();
      textures.stoneRoughness?.dispose();
    };
  }, [textures]);

  return textures;
}

function useGentleFloat(
  groupRef: React.RefObject<THREE.Group | null>,
  isSoftwareGl: boolean,
  amplitude = 0.04,
  speed = 0.65
) {
  const { invalidate } = useThree();
  const phaseRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (isSoftwareGl || !groupRef.current) return;
    phaseRef.current += Math.min(rawDelta, 0.05) * speed;
    groupRef.current.position.y = Math.sin(phaseRef.current) * amplitude;
  });

  useEffect(() => {
    invalidate();
  }, [invalidate]);
}

function CashflowIslandScene({
  scenario,
  state,
  isSoftwareGl = false,
}: AnimatedSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const { stoneTexture, stoneRoughness } = useProceduralStoneTextures(42, '#dce7e1');
  useGentleFloat(rootRef, isSoftwareGl, 0.035, 0.6);

  const cashRatio = clamp01(state.availableCashPaise / 1200000);
  const emergencyRatio = clamp01(state.emergencyFundPaise / 1200000);
  const goalTarget = Math.max(1, state.goalTargetPaise || scenario.assumptions.goalTargetAmount * 100);
  const goalRatio = clamp01(state.savingsPaise / goalTarget);
  const coinCount = Math.max(1, Math.min(10, Math.round(cashRatio * 10)));
  const hasShortfall = state.uncoveredShortfallPaise > 0;

  return (
    <group ref={rootRef}>
      <FloatingIslandBase
        radius={3.35}
        thickness={1.75}
        topColor="#7ea892"
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
      />

      <TerraceTile
        position={[-1.45, 0.02, 0.35]}
        size={[1.45, 0.24, 1.45]}
        color="#d8e4de"
        rimColor={SCENE_PALETTE.surface}
        stoneTexture={stoneTexture}
      />
      <TerraceTile
        position={[1.45, 0.02, 0.35]}
        size={[1.45, 0.24, 1.45]}
        color="#d8e4de"
        rimColor={SCENE_PALETTE.surface}
        stoneTexture={stoneTexture}
      />
      <TerraceTile
        position={[0, 0.02, -1.2]}
        size={[2.0, 0.28, 1.35]}
        color="#e1eae6"
        rimColor={SCENE_PALETTE.primary}
        stoneTexture={stoneTexture}
      />

      <GlassReservoir
        position={[-1.45, 0.24, 0.35]}
        radius={0.58}
        height={1.85}
        fillRatio={emergencyRatio}
        liquidColor={hasShortfall ? SCENE_PALETTE.caution : SCENE_PALETTE.water}
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
      />

      <GlassReservoir
        position={[1.45, 0.24, 0.35]}
        radius={0.58}
        height={1.85}
        fillRatio={goalRatio}
        liquidColor="#2e7066"
        brassColor={goalRatio >= 0.85 ? '#d4af5e' : SCENE_PALETTE.brass}
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
      />

      <group position={[0, 0.04, 1.35]}>
        <mesh position={[0, 0.07, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.72, 0.82, 0.14, 18]} />
          <meshStandardMaterial color="#cfdcd6" map={stoneTexture ?? undefined} roughness={0.85} metalness={0.04} />
        </mesh>
        <BrassCoinStack position={[-0.22, 0.14, 0.04]} count={coinCount} radius={0.22} />
        <BrassCoinStack
          position={[0.26, 0.14, -0.06]}
          count={Math.max(1, Math.min(8, Math.round(goalRatio * 8)))}
          radius={0.2}
        />
      </group>

      <LandmarkArch
        position={[0, 0.3, -1.25]}
        scale={0.96}
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
        accentColor={hasShortfall ? SCENE_PALETTE.risk : goalRatio >= 0.8 ? '#d6b058' : SCENE_PALETTE.brass}
        beaconEmissive={goalRatio >= 0.5 || hasShortfall}
      />

      <BotanicalCluster position={[-2.48, 0.02, -0.9]} scale={0.9} />
      <BotanicalCluster position={[2.42, 0.02, -0.78]} scale={0.78} foliageColor="#386f60" tipColor="#629984" />
      <BotanicalCluster position={[-2.05, 0.02, 1.75]} scale={0.62} />
    </group>
  );
}

function DebtMountainScene({
  scenario,
  state,
  isSoftwareGl = false,
}: AnimatedSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const { stoneTexture, stoneRoughness } = useProceduralStoneTextures(77, '#d7e0dc');
  useGentleFloat(rootRef, isSoftwareGl, 0.025, 0.5);

  const startingDebt = Math.max(1, scenario.assumptions.startingDebtBalance * 100);
  const debtRatio = clamp01(state.outstandingDebtPaise / (startingDebt * 1.45));
  const interestFeesPaise = state.interestAccumulatedPaise + state.feesAccumulatedPaise;
  const burdenRatio = clamp01(interestFeesPaise / (startingDebt * 0.6));
  const cashRatio = clamp01(state.availableCashPaise / 1200000);
  const peakHeight = 0.75 + debtRatio * 2.55;
  const peakColor = state.defaultTriggered
    ? SCENE_PALETTE.risk
    : debtRatio > 0.72
      ? SCENE_PALETTE.caution
      : '#5b8276';

  const stepOffsets: [number, number, number][] = [
    [-2.1, 0.12, 1.15],
    [-1.4, 0.34, 0.62],
    [-0.7, 0.62, 0.12],
    [0, 0.92, -0.34],
  ];

  return (
    <group ref={rootRef}>
      <FloatingIslandBase
        radius={3.5}
        thickness={1.85}
        topColor="#779a8d"
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
      />

      {stepOffsets.map(([x, y, z], idx) => (
        <TerraceTile
          key={idx}
          position={[x, y * 0.45, z]}
          size={[0.92, 0.24 + idx * 0.14, 0.92]}
          rotationY={idx * 0.08}
          color={idx === 3 ? '#dce4e0' : '#c9d7d1'}
          rimColor={idx === 3 && state.defaultTriggered ? SCENE_PALETTE.risk : SCENE_PALETTE.stoneDark}
          stoneTexture={stoneTexture}
        />
      ))}

      <group position={[0.45, 0.04, -0.75]}>
        <mesh position={[0, peakHeight / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.38, 1.38, peakHeight, 7]} />
          <meshStandardMaterial
            color={peakColor}
            map={stoneTexture ?? undefined}
            roughnessMap={stoneRoughness ?? undefined}
            roughness={0.86}
            metalness={0.05}
            flatShading
          />
        </mesh>

        <mesh position={[0, peakHeight + 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.46, 0.12, 14]} />
          <meshStandardMaterial
            color={state.defaultTriggered ? SCENE_PALETTE.riskDark : SCENE_PALETTE.dark}
            roughness={0.55}
            metalness={0.35}
          />
        </mesh>

        {burdenRatio > 0.03 && (
          <group position={[0, peakHeight + 0.2, 0]}>
            {Array.from({ length: Math.max(1, Math.min(6, Math.ceil(burdenRatio * 6))) }, (_, idx) => (
              <mesh key={idx} position={[0, idx * 0.18 + 0.09, 0]} castShadow>
                <torusGeometry args={[0.36 - idx * 0.03, 0.055, 8, 18]} />
                <meshStandardMaterial
                  color={state.defaultTriggered ? SCENE_PALETTE.risk : SCENE_PALETTE.caution}
                  roughness={0.42}
                  metalness={0.35}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>

      <group position={[1.95, 0.04, 0.72]}>
        <TerraceTile
          position={[0, 0, 0]}
          size={[1.25, 0.22, 1.25]}
          color="#dde7e2"
          rimColor={SCENE_PALETTE.primary}
          stoneTexture={stoneTexture}
        />
        <BrassCoinStack
          position={[0, 0.22, 0]}
          count={Math.max(1, Math.round(cashRatio * 9))}
          radius={0.28}
        />
      </group>

      <LandmarkArch
        position={[-1.95, 0.08, -0.9]}
        rotationY={0.45}
        scale={0.88}
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
        accentColor={state.defaultTriggered ? SCENE_PALETTE.risk : SCENE_PALETTE.brass}
        beaconEmissive={state.defaultTriggered || state.outstandingDebtPaise === 0}
      />

      <BotanicalCluster position={[-2.55, 0.02, 0.25]} scale={0.76} foliageColor="#496f63" tipColor="#6c9184" />
      <BotanicalCluster position={[2.45, 0.02, -1.05]} scale={0.68} foliageColor="#496f63" tipColor="#6c9184" />
    </group>
  );
}

function MonsoonBasinScene({
  state,
  currentMonth,
  isSoftwareGl = false,
}: AnimatedSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const { stoneTexture, stoneRoughness } = useProceduralStoneTextures(108, '#d4e1dd');
  useGentleFloat(rootRef, isSoftwareGl, 0.03, 0.55);

  const isLeanSeason = currentMonth === 3 || currentMonth === 4;
  const reserveRatio = clamp01(state.emergencyFundPaise / 1600000);
  const shortfallActive = state.uncoveredShortfallPaise > 0;
  const waterHeight = Math.max(0.08, reserveRatio * 0.72);
  const incomeMonths = [1.0, 0.94, 0.36, 0.38, 0.78, 0.9];

  return (
    <group ref={rootRef}>
      <FloatingIslandBase
        radius={3.55}
        thickness={1.7}
        topColor={isLeanSeason ? '#67847f' : '#7ea294'}
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
      />

      <group position={[-0.25, 0.04, 0.2]}>
        <mesh position={[0, 0.16, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[1.65, 1.78, 0.32, 22]} />
          <meshStandardMaterial color="#8fa8a0" map={stoneTexture ?? undefined} roughness={0.88} metalness={0.04} />
        </mesh>

        <mesh position={[0, 0.32 + waterHeight / 2, 0]}>
          <cylinderGeometry args={[1.4, 1.4, waterHeight, 22]} />
          <meshStandardMaterial
            color={shortfallActive ? SCENE_PALETTE.caution : isLeanSeason ? '#2f6a6c' : SCENE_PALETTE.water}
            roughness={0.2}
            metalness={0.14}
            transparent
            opacity={0.92}
          />
        </mesh>

        <mesh position={[0, 0.36 + waterHeight, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.42, 0.045, 8, 28]} />
          <meshStandardMaterial color={SCENE_PALETTE.brass} roughness={0.32} metalness={0.78} />
        </mesh>
      </group>

      <group position={[-0.25, 0.06, -1.65]}>
        {incomeMonths.map((ratio, idx) => {
          const monthNum = idx + 1;
          const isCurrent = monthNum === currentMonth;
          const isDip = monthNum === 3 || monthNum === 4;
          const pillarHeight = 0.25 + ratio * 1.45;
          return (
            <mesh
              key={monthNum}
              position={[(idx - 2.5) * 0.62, pillarHeight / 2, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.38, pillarHeight, 0.38]} />
              <meshStandardMaterial
                color={
                  isCurrent
                    ? SCENE_PALETTE.brass
                    : isDip
                      ? '#607a7a'
                      : SCENE_PALETTE.primary
                }
                roughness={0.52}
                metalness={isCurrent ? 0.55 : 0.14}
              />
            </mesh>
          );
        })}
      </group>

      <group position={[2.0, 0.04, 0.65]}>
        <GlassReservoir
          radius={0.46}
          height={1.45}
          fillRatio={clamp01(state.availableCashPaise / 1500000)}
          liquidColor={shortfallActive ? SCENE_PALETTE.risk : '#459687'}
          stoneTexture={stoneTexture}
          stoneRoughness={stoneRoughness}
        />
      </group>

      {isLeanSeason && (
        <group position={[-0.2, 2.75, -0.35]}>
          {[
            [-0.55, 0, 0, 0.52],
            [0.05, 0.14, 0.12, 0.64],
            [0.65, -0.05, -0.08, 0.46],
          ].map(([x, y, z, r], idx) => (
            <mesh key={idx} position={[x, y, z]}>
              <dodecahedronGeometry args={[r, 0]} />
              <meshStandardMaterial color="#8fa7a6" roughness={0.95} metalness={0.0} flatShading />
            </mesh>
          ))}
        </group>
      )}

      <BotanicalCluster position={[-2.48, 0.02, -0.45]} scale={0.84} foliageColor="#356861" tipColor="#5a8e84" />
      <BotanicalCluster position={[-2.18, 0.02, 1.45]} scale={0.62} foliageColor="#356861" tipColor="#5a8e84" />
    </group>
  );
}

function InflationCityScene({
  scenario,
  state,
  isSoftwareGl = false,
}: AnimatedSceneProps) {
  const rootRef = useRef<THREE.Group>(null);
  const { stoneTexture, stoneRoughness } = useProceduralStoneTextures(211, '#dce5df');
  useGentleFloat(rootRef, isSoftwareGl, 0.025, 0.52);

  const nominalGoal = Math.max(1, scenario.assumptions.goalTargetAmount * 100);
  const futureRatio = clamp01(Math.max(nominalGoal, state.futureGoalCostPaise) / (nominalGoal * 2.3));
  const powerRatio = clamp01(state.purchasingPowerPaise / (nominalGoal * 2.3));

  const nominalHeight = 1.25;
  const futureCostHeight = Math.max(1.25, 0.75 + futureRatio * 2.55);
  const realPowerHeight = Math.max(0.45, 0.4 + powerRatio * 2.15);

  const bgTowers: { x: number; z: number; h: number; w: number }[] = [
    { x: -2.25, z: -1.15, h: 1.05, w: 0.62 },
    { x: -1.55, z: -1.7, h: 1.48, w: 0.56 },
    { x: 1.55, z: -1.55, h: 1.22, w: 0.64 },
    { x: 2.3, z: -0.9, h: 0.92, w: 0.54 },
  ];

  return (
    <group ref={rootRef}>
      <FloatingIslandBase
        radius={3.45}
        thickness={1.7}
        topColor="#82a596"
        stoneTexture={stoneTexture}
        stoneRoughness={stoneRoughness}
      />

      {bgTowers.map((tower, idx) => (
        <group key={idx} position={[tower.x, 0.04, tower.z]}>
          <mesh position={[0, tower.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[tower.w, tower.h, tower.w]} />
            <meshStandardMaterial
              color={SCENE_PALETTE.cityStone}
              map={stoneTexture ?? undefined}
              roughness={0.82}
              metalness={0.05}
            />
          </mesh>
          <mesh position={[0, tower.h + 0.05, 0]}>
            <boxGeometry args={[tower.w * 1.08, 0.1, tower.w * 1.08]} />
            <meshStandardMaterial color={SCENE_PALETTE.stoneDark} roughness={0.7} metalness={0.12} />
          </mesh>
        </group>
      ))}

      <group position={[-1.35, 0.04, 0.55]}>
        <TerraceTile position={[0, 0, 0]} size={[1.15, 0.18, 1.15]} color="#e2ebe7" stoneTexture={stoneTexture} />
        <mesh position={[0, 0.18 + nominalHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, nominalHeight, 0.72]} />
          <meshStandardMaterial color="#8cb3a4" roughness={0.68} metalness={0.08} />
        </mesh>
        <BrassCoinStack position={[0, 0.18 + nominalHeight, 0]} count={2} radius={0.22} />
      </group>

      <group position={[0, 0.04, 0.35]}>
        <TerraceTile
          position={[0, 0, 0]}
          size={[1.28, 0.22, 1.28]}
          color="#dce5e0"
          rimColor={SCENE_PALETTE.primary}
          stoneTexture={stoneTexture}
        />
        <mesh position={[0, 0.22 + realPowerHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.84, realPowerHeight, 0.84]} />
          <meshStandardMaterial color={SCENE_PALETTE.primary} roughness={0.46} metalness={0.16} />
        </mesh>
        <mesh position={[0, 0.22 + realPowerHeight + 0.06, 0]}>
          <boxGeometry args={[0.92, 0.12, 0.92]} />
          <meshStandardMaterial color={SCENE_PALETTE.brass} roughness={0.34} metalness={0.72} />
        </mesh>
      </group>

      <group position={[1.45, 0.04, 0.55]}>
        <TerraceTile
          position={[0, 0, 0]}
          size={[1.2, 0.18, 1.2]}
          color="#e4dfd4"
          rimColor={SCENE_PALETTE.caution}
          stoneTexture={stoneTexture}
        />
        <mesh position={[0, 0.18 + futureCostHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, futureCostHeight, 0.78]} />
          <meshStandardMaterial color={SCENE_PALETTE.caution} roughness={0.55} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.18 + futureCostHeight + 0.12, 0]} castShadow>
          <octahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={SCENE_PALETTE.brassDark} roughness={0.3} metalness={0.72} />
        </mesh>
      </group>

      <BotanicalCluster position={[-2.42, 0.02, 1.38]} scale={0.68} />
      <BotanicalCluster position={[2.4, 0.02, 1.4]} scale={0.64} />
    </group>
  );
}

export function AnimatedFinancialObjects(props: AnimatedSceneProps) {
  switch (props.scenario.mode) {
    case 'debt':
      return <DebtMountainScene {...props} />;
    case 'seasonal':
      return <MonsoonBasinScene {...props} />;
    case 'inflation':
      return <InflationCityScene {...props} />;
    case 'cashflow':
    default:
      return <CashflowIslandScene {...props} />;
  }
}
