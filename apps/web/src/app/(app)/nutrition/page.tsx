import type { Metadata } from 'next';

import { NutritionOverview } from '@/features/nutrition/components/nutrition-overview';

export const metadata: Metadata = { title: 'Nutrition' };

export default function NutritionPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Nutrition</h1>
      <NutritionOverview />
    </div>
  );
}
