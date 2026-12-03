'use client';

import { useState } from 'react';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

import { Input } from './input';

/** A password field that can be shown, so a typo is not a riddle. */
function PasswordInput({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <div className="relative">
      <Input type={isVisible ? 'text' : 'password'} className={cn('pr-18', className)} {...props} />
      <button
        type="button"
        className="absolute inset-y-0 right-1 rounded-md px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => {
          setIsVisible((visible) => !visible);
        }}
      >
        {isVisible ? 'Hide' : 'Show'}
        <span className="sr-only"> what you typed</span>
      </button>
    </div>
  );
}

export { PasswordInput };
