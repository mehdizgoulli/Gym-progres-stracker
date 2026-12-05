import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { SessionList } from '@/features/sessions/components/session-list';
import { TemplateList } from '@/features/templates/components/template-list';

export const metadata: Metadata = { title: 'Workouts' };

export default function WorkoutsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="heading-page">Workouts</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/workouts/sessions/new">Log a past workout</Link>
          </Button>
          <Button asChild>
            <Link href="/workouts/live">Start a workout</Link>
          </Button>
        </div>
      </div>
      <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
        <section className="min-w-0 space-y-4 lg:order-last">
          <div className="flex min-h-11 items-center justify-between gap-4">
            <h2 className="heading-card">Templates</h2>
            <Button size="sm" variant="outline" asChild>
              <Link href="/workouts/templates/new">New template</Link>
            </Button>
          </div>
          <TemplateList />
        </section>
        <section className="min-w-0 space-y-4">
          <h2 className="heading-card flex min-h-11 items-center">History</h2>
          <SessionList />
        </section>
      </div>
    </div>
  );
}
