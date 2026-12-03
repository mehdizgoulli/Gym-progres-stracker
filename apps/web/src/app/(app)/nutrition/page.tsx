import type { Metadata } from 'next';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Diary } from '@/features/diary/components/diary';

export const metadata: Metadata = { title: 'Nutrition' };

export default function NutritionPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Nutrition</h1>
        <Button variant="outline" asChild>
          <Link href="/nutrition/targets">My targets</Link>
        </Button>
      </div>
      <Diary />
    </div>
  );
}
