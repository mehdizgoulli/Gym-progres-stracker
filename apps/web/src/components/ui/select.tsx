import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import { controlClasses } from './input';

/** Native select: keyboard type-ahead works out of the box, even with 400+ timezones. */
function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select data-slot="select" className={cn(controlClasses, className)} {...props} />;
}

export { Select };
