import type { ReactNode } from 'react';

import { SessionGate } from '@/features/auth/components/session-gate';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-4 py-8">
      <p className="font-semibold tracking-tight">Gym Tracker</p>
      <SessionGate allow="anonymous">{children}</SessionGate>
    </main>
  );
}
