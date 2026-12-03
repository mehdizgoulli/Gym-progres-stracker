import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

export const controlClasses =
  'h-11 w-full min-w-0 rounded-md border border-input bg-field px-3.5 py-1 text-base outline-none transition-colors placeholder:text-muted-foreground/80 hover:border-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive';

function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(controlClasses, className)} {...props} />;
}

export { Input };
