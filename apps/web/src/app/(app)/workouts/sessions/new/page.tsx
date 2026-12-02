import type { Metadata } from 'next';

import { NewSession } from '@/features/sessions/components/session-pages';

export const metadata: Metadata = { title: 'Log a workout' };

interface NewSessionPageProps {
  searchParams: Promise<{ template?: string | string[] }>;
}

export default async function NewSessionPage({ searchParams }: NewSessionPageProps) {
  const { template } = await searchParams;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Log a workout</h1>
      <NewSession templateId={typeof template === 'string' ? template : undefined} />
    </div>
  );
}
