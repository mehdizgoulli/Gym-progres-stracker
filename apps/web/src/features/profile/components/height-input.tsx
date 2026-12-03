import type { UnitSystem } from '@gym/shared';
import { useState } from 'react';

import type { FieldControlProps } from '@/components/form-field';
import { Input } from '@/components/ui/input';

import { formatHeight, parseHeight } from '../height';

interface HeightInputProps extends FieldControlProps {
  valueCm: number | null | undefined;
  units: UnitSystem;
  onChange: (valueCm: number | null) => void;
  onBlur: () => void;
}

/**
 * The form holds centimetres; only the text shown depends on the unit. Switching units therefore
 * never changes the stored value. Render with `key={units}` so the text follows the unit.
 */
export function HeightInput({ valueCm, units, onChange, onBlur, ...control }: HeightInputProps) {
  const [text, setText] = useState(() => formatHeight(valueCm ?? null, units));

  return (
    <Input
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onBlur={onBlur}
      onChange={(event) => {
        setText(event.target.value);
        onChange(parseHeight(event.target.value, units));
      }}
      {...control}
    />
  );
}
