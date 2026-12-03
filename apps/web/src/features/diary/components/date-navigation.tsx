import { addDays } from '@gym/shared';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface DateNavigationProps {
  date: string;
  today: string;
  onChange: (date: string) => void;
}

export function DateNavigation({ date, today, onChange }: DateNavigationProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        aria-label="Previous day"
        onClick={() => {
          onChange(addDays(date, -1));
        }}
      >
        <span aria-hidden="true">‹</span>
      </Button>
      <Input
        type="date"
        aria-label="Day"
        className="w-40"
        max={today}
        value={date}
        onChange={(event) => {
          // Empty while a date is being typed.
          if (event.target.value !== '') onChange(event.target.value);
        }}
      />
      <Button
        variant="outline"
        size="icon"
        aria-label="Next day"
        disabled={date >= today}
        onClick={() => {
          onChange(addDays(date, 1));
        }}
      >
        <span aria-hidden="true">›</span>
      </Button>
      {date !== today && (
        <Button
          variant="ghost"
          onClick={() => {
            onChange(today);
          }}
        >
          Today
        </Button>
      )}
    </div>
  );
}
