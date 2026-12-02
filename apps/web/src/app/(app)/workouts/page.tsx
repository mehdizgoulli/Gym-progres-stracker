import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { SessionList } from '@/features/sessions/components/session-list';
import { TemplateList } from '@/features/templates/components/template-list';

export const metadata: Metadata = { title: 'Workouts' };

export default function WorkoutsPage() {
  return (
    <div className="max-w-2xl space-y-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Workouts</h1>
        <Button asChild>
          <Link href="/workouts/sessions/new">Log a workout</Link>
        </Button>
      </div>
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Templates</h2>
          <Button size="sm" variant="outline" asChild>
            <Link href="/workouts/templates/new">New template</Link>
          </Button>
        </div>
        <TemplateList />
      </section>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">History</h2>
        <SessionList />
      </section>
    </div>
  );
}
