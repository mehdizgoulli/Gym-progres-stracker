import type { Metadata } from 'next';

import { EditTemplate } from '@/features/templates/components/edit-template';

export const metadata: Metadata = { title: 'Edit template' };

export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Edit template</h1>
      <EditTemplate id={id} />
    </div>
  );
}
