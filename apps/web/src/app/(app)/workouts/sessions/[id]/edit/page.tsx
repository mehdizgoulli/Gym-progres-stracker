import type { Metadata } from 'next';

import { EditSession } from '@/features/sessions/components/session-pages';

export const metadata: Metadata = { title: 'Edit workout' };

export default async function EditSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Edit workout</h1>
      <EditSession id={id} />
    </div>
  );
}
