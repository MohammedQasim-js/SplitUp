'use client';

import dynamic from 'next/dynamic';

export const HeroWorldScene = dynamic<{ className?: string }>(
  () => import('./HeroWorldSceneClient'),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Loading 3D scene"
        className="h-full w-full animate-pulse rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[linear-gradient(155deg,#e4eeea_0%,#c6dbd2_100%)]"
      />
    ),
  }
);
