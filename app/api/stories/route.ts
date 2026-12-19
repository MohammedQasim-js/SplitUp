import { NextResponse } from 'next/server';
import { getPublishedScenarios } from '@/features/stories/data';

export async function GET() {
  const scenarios = getPublishedScenarios().map((s) => ({
    id: s.id,
    slug: s.slug,
    version: s.version,
    order: s.order,
    title: s.title,
    subtitle: s.subtitle,
    description: s.description,
    priority: s.priority,
    difficulty: s.difficulty,
    durationMinutes: s.durationMinutes,
    mode: s.mode,
    concepts: s.concepts,
    learningOutcomes: s.learningOutcomes,
  }));

  return NextResponse.json({
    ok: true,
    stories: scenarios,
  });
}
