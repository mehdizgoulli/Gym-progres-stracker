import type { ReactNode } from 'react';

import { Disc } from '@/components/discs';
import { SessionGate } from '@/features/auth/components/session-gate';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-sky text-ink lg:grid lg:grid-cols-[1.1fr_1fr]">
      <div className="relative flex min-h-60 flex-1 items-end overflow-hidden p-6 lg:p-14">
        <Disc
          color="tomato"
          className="absolute -top-24 -right-14 size-72 lg:top-[-12%] lg:right-[-8%] lg:size-[38rem]"
        />
        <Disc
          color="leaf"
          className="absolute -top-14 -left-10 size-44 lg:top-[8%] lg:left-[-6%] lg:size-80"
        />
        <p className="relative font-display text-[clamp(3.75rem,9vw,8.5rem)] leading-[0.86] font-extrabold tracking-[-0.045em]">
          Gym
          <br />
          Tracker
        </p>
      </div>
      <main className="relative rounded-t-[2.25rem] bg-card px-6 py-9 text-foreground lg:flex lg:items-center lg:justify-center lg:rounded-l-[3rem] lg:rounded-tr-none">
        <div className="mx-auto w-full max-w-sm">
          <SessionGate allow="anonymous">{children}</SessionGate>
        </div>
      </main>
    </div>
  );
}
