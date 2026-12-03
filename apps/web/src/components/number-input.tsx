import { useState } from 'react';
import type { ComponentProps } from 'react';

import { Input } from '@/components/ui/input';

interface NumberInputProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  [dataAttribute: `data-${string}`]: string | number | undefined;
  value: number | null;
  toText: (value: number | null) => string;
  /** Null when empty, NaN when the text is not a number. */
  fromText: (text: string) => number | null;
  onValueChange: (value: number | null) => void;
}

/**
 * Keeps the typed text ("62," on the way to "62,5") apart from the number the form stores. The text
 * is only derived from `value` on mount, so remount with a new `key` to show another unit.
 */
export function NumberInput({
  value,
  toText,
  fromText,
  onValueChange,
  ...props
}: NumberInputProps) {
  const [text, setText] = useState(() => toText(value));
  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={(event) => {
        setText(event.target.value);
        onValueChange(fromText(event.target.value));
      }}
      {...props}
    />
  );
}
