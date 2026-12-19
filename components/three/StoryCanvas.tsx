'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { StoryErrorBoundary } from './story-error-boundary';
import { detectSoftwareGl, detectWebGLSupport } from './webgl-utils';
import { cn } from '@/lib/utils';

const subscribeNoop = () => () => {};
const getWebGLSnapshot = () => detectWebGLSupport();
const getServerSnapshot = () => null;

export interface StoryCanvasProps {
  ariaLabel: string;
  initialCameraPosition: [number, number, number];
  fov?: number;
  fallback: React.ReactNode;
  children: (context: { isSoftwareGl: boolean; resetCounter: number }) => React.ReactNode;
  className?: string;
  showResetButton?: boolean;
  overlayCaption?: string;
  testId?: string;
}

export function StoryCanvas({
  ariaLabel,
  initialCameraPosition,
  fov = 36,
  fallback,
  children,
  className,
  showResetButton = true,
  overlayCaption,
  testId = 'story-canvas',
}: StoryCanvasProps) {
  const webglSupported = useSyncExternalStore(
    subscribeNoop,
    getWebGLSnapshot,
    getServerSnapshot
  );
  const [contextLost, setContextLost] = useState(false);
  const [isSoftwareGl, setIsSoftwareGl] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  const webglState =
    webglSupported === null
      ? 'checking'
      : !webglSupported
        ? 'unavailable'
        : contextLost
          ? 'lost'
          : 'ready';

  if (webglState === 'unavailable' || webglState === 'lost') {
    return <div className={cn('relative w-full h-full', className)}>{fallback}</div>;
  }

  return (
    <StoryErrorBoundary fallback={fallback}>
      <div
        role="img"
        aria-label={ariaLabel}
        data-testid={testId}
        data-webgl-state={webglState}
        data-software-gl={isSoftwareGl ? 'true' : 'false'}
        className={cn(
          'relative w-full h-full overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-strong)] bg-[linear-gradient(155deg,#d9e7e1_0%,#c6dbd2_100%)]',
          className
        )}
      >
        {webglState === 'ready' && (
          <Canvas
            frameloop="demand"
            dpr={isSoftwareGl ? 1 : [1, 2]}
            camera={{ position: initialCameraPosition, fov, near: 0.1, far: 80 }}
            gl={{
              antialias: !isSoftwareGl,
              powerPreference: 'default',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.88,
            }}
            onCreated={({ gl, invalidate }) => {
              const context = gl.getContext();
              const software = detectSoftwareGl(context);
              setIsSoftwareGl(software);

              const canvasEl = gl.domElement;
              const onLost = (event: Event) => {
                event.preventDefault();
                setContextLost(true);
              };
              const onRestored = () => {
                setContextLost(false);
                invalidate();
              };
              canvasEl.addEventListener('webglcontextlost', onLost, false);
              canvasEl.addEventListener('webglcontextrestored', onRestored, false);
              invalidate();
            }}
          >
            {children({ isSoftwareGl, resetCounter })}
          </Canvas>
        )}

        {(showResetButton || overlayCaption) && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
            {overlayCaption ? (
              <p className="pointer-events-auto rounded-[var(--radius-sm)] border border-[rgba(18,59,54,0.16)] bg-[rgba(242,247,245,0.92)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-dark)] shadow-[var(--shadow-soft)]">
                {overlayCaption}
              </p>
            ) : (
              <span />
            )}
            {showResetButton && (
              <button
                type="button"
                onClick={() => setResetCounter((c) => c + 1)}
                aria-label="Reset 3D camera view"
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[rgba(18,59,54,0.18)] bg-[rgba(242,247,245,0.94)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--color-dark)] shadow-[var(--shadow-soft)] transition-colors hover:bg-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset view
              </button>
            )}
          </div>
        )}
      </div>
    </StoryErrorBoundary>
  );
}
