import type { Metadata } from 'next';
import Link from 'next/link';

import { NutritionOverview } from '@/features/nutrition/components/nutrition-overview';

export const metadata: Metadata = { title: 'Nutrition targets' };

export default function NutritionTargetsPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/nutrition"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Back to the diary
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Nutrition targets</h1>
      </div>
      <NutritionOverview />
    </div>
  );
}
