export * from './scenario';

export interface StoryProgressSummary {
  slug: string;
  completedRuns: number;
  lastCompletedAt?: string;
  exploredConcepts: string[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'positive' | 'caution';
}
