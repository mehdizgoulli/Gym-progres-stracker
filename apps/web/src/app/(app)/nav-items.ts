import { Apple, Dumbbell, LayoutGrid, Ruler, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Dashboard', icon: LayoutGrid },
  { href: '/workouts', label: 'Workouts', icon: Dumbbell },
  { href: '/body', label: 'Body', icon: Ruler },
  { href: '/nutrition', label: 'Nutrition', icon: Apple },
  { href: '/friends', label: 'Friends', icon: Users },
];
