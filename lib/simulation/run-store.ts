import crypto from 'node:crypto';
import type { ScenarioDefinition, SimulationSession } from '@/types/scenario';
import { createSimulationSession } from './state-machine';

const MAX_STORED_RUNS = 500;

declare global {
  var __splitupRunStore: Map<string, SimulationSession> | undefined;
}

function getStore(): Map<string, SimulationSession> {
  if (!globalThis.__splitupRunStore) {
    globalThis.__splitupRunStore = new Map<string, SimulationSession>();
  }
  return globalThis.__splitupRunStore;
}

export function createStoredRun(scenario: ScenarioDefinition): SimulationSession {
  const store = getStore();
  if (store.size >= MAX_STORED_RUNS) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) {
      store.delete(oldestKey);
    }
  }
  const runId = crypto.randomUUID();
  const session = createSimulationSession(scenario, runId);
  store.set(runId, session);
  return session;
}

export function getStoredRun(runId: string): SimulationSession | undefined {
  return getStore().get(runId);
}

export function saveStoredRun(session: SimulationSession): void {
  const store = getStore();
  store.set(session.runId, session);
}
