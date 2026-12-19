'use client';

import dynamic from 'next/dynamic';
import type { TimelineSceneProps } from './TimelineSceneClient';

export type { TimelineSceneProps };

export const TimelineScene = dynamic<TimelineSceneProps>(
  () => import('./TimelineSceneClient'),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Loading 3D timeline diorama"
        className="h-[300px] w-full animate-pulse rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[linear-gradient(155deg,#e4eeea_0%,#c9dfd3_100%)] sm:h-[360px] lg:h-[400px]"
      />
    ),
  }
);
