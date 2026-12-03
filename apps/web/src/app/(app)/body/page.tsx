import type { Metadata } from 'next';

import { BodyOverview } from '@/features/body/components/body-overview';

export const metadata: Metadata = { title: 'Body' };

export default function BodyPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Body</h1>
      <BodyOverview />
    </div>
  );
}
