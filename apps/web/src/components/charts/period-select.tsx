import { Select } from '@/components/ui/select';
import { PERIOD_OPTIONS } from '@/lib/period';

interface PeriodSelectProps {
  weeks: number;
  onChange: (weeks: number) => void;
}

export function PeriodSelect({ weeks, onChange }: PeriodSelectProps) {
  return (
    <Select
      aria-label="Period"
      className="w-44"
      value={weeks}
      onChange={(event) => {
        onChange(Number(event.target.value));
      }}
    >
      {PERIOD_OPTIONS.map((option) => (
        <option key={option.weeks} value={option.weeks}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}
