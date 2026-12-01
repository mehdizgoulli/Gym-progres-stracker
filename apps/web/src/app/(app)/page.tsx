import type { Metadata } from 'next';

import { ApiStatus } from '@/features/health/components/api-status';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="text-muted-foreground">
        Your training, body and nutrition progress will appear here.
      </p>
      <ApiStatus />
    </section>
  );
}
