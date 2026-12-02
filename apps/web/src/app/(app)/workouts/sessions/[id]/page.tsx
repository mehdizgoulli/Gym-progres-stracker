import type { Metadata } from 'next';

import { ViewSession } from '@/features/sessions/components/session-pages';

export const metadata: Metadata = { title: 'Workout' };

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ViewSession id={id} />;
}
