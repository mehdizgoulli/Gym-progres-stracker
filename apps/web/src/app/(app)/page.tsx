import type { Metadata } from 'next';

import { Dashboard } from '@/features/progress/components/dashboard';

export const metadata: Metadata = { title: 'Dashboard' };

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <Dashboard />
    </div>
  );
}
