import type { Metadata } from 'next';

import { LiveWorkoutPage } from '@/features/live/components/live-workout-page';

export const metadata: Metadata = { title: 'Training' };

interface LivePageProps {
  searchParams: Promise<{ template?: string | string[] }>;
}

export default async function LivePage({ searchParams }: LivePageProps) {
  const { template } = await searchParams;
  return <LiveWorkoutPage templateId={typeof template === 'string' ? template : undefined} />;
}
