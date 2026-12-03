import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { TemplateList } from '@/features/templates/components/template-list';

export const metadata: Metadata = { title: 'Workouts' };

export default function WorkoutsPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Workouts</h1>
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight">Templates</h2>
          <Button size="sm" asChild>
            <Link href="/workouts/templates/new">New template</Link>
          </Button>
        </div>
        <TemplateList />
      </section>
    </div>
  );
}
