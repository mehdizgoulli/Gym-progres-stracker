import type { Metadata } from 'next';

import { TemplateEditor } from '@/features/templates/components/template-editor';

export const metadata: Metadata = { title: 'New template' };

export default function NewTemplatePage() {
  return (
    <div className="space-y-6">
      <h1 className="heading-page">New template</h1>
      <TemplateEditor />
    </div>
  );
}
