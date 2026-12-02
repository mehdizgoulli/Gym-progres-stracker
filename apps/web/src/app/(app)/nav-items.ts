export interface NavItem {
  href: string;
  label: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Dashboard' },
  { href: '/workouts', label: 'Workouts' },
  { href: '/body', label: 'Body' },
  { href: '/nutrition', label: 'Nutrition' },
  { href: '/friends', label: 'Friends' },
];
