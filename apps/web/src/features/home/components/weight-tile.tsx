import { bodyMetricValueSchema } from '@gym/shared';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError, FormField } from '@/components/form-field';
import { NumberInput } from '@/components/number-input';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { metricFormat, useLatestMetrics, useSaveMetrics } from '@/features/body';
import { useUserSettings } from '@/lib/auth/use-user-settings';
import { describeDaysAgo } from '@/lib/days-ago';
import { errorMessage } from '@/lib/form-errors';
import { cn } from '@/lib/utils';

export function WeightTile({ today, className }: { today: string; className: string }) {
  return (
    <section
      aria-label="Body weight"
      className={cn('surface tile-leaf flex flex-col justify-between gap-5', className)}
    >
      <h2 className="heading-card">Body weight</h2>
      <WeightContent today={today} />
    </section>
  );
}

function WeightContent({ today }: { today: string }) {
  const { units } = useUserSettings();
  const [isOpen, setIsOpen] = useState(false);
  const query = useLatestMetrics();
  if (query.isPending) return <Skeleton className="h-28" />;
  if (query.isError) return <QueryError error={query.error} onRetry={query.refetch} />;

  const latest = query.data.find((metric) => metric.type === 'BODY_WEIGHT');
  const { toDisplay, unit } = metricFormat('BODY_WEIGHT', units);

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      {latest ? (
        <p>
          <span className="block font-display text-6xl leading-none font-extrabold tracking-[-0.04em]">
            {Number(toDisplay(latest.value).toFixed(1))}
            <span className="text-2xl tracking-normal"> {unit}</span>
          </span>
          <span className="text-sm">Logged {describeDaysAgo(latest.date, today)}</span>
        </p>
      ) : (
        <p>Log it now and then to see your curve.</p>
      )}
      <Dialog
        title="Log body weight"
        trigger={<Button>Log weight</Button>}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      >
        <WeightForm
          today={today}
          latestKg={latest?.value ?? null}
          onSaved={() => {
            setIsOpen(false);
          }}
        />
      </Dialog>
    </div>
  );
}

interface WeightFormProps {
  today: string;
  latestKg: number | null;
  onSaved: () => void;
}

function WeightForm({ today, latestKg, onSaved }: WeightFormProps) {
  const { units } = useUserSettings();
  const format = metricFormat('BODY_WEIGHT', units);
  const save = useSaveMetrics();
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [invalid, setInvalid] = useState<string>();

  const submit = () => {
    const result = bodyMetricValueSchema('BODY_WEIGHT').safeParse(weightKg);
    setInvalid(result.error?.issues[0]?.message);
    if (!result.success) return;
    save.mutate(
      { date: today, metrics: [{ type: 'BODY_WEIGHT', value: result.data }] },
      {
        onSuccess: () => {
          toast.success('Body weight saved');
          onSaved();
        },
      },
    );
  };

  return (
    <form
      method="post"
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <FormField
        label={`Weight today (${format.unit})`}
        error={invalid}
        hint="Logging twice a day keeps the last value."
      >
        {(control) => (
          <NumberInput
            autoFocus
            className="h-16 text-3xl font-bold"
            placeholder={format.toText(latestKg)}
            value={weightKg}
            toText={format.toText}
            fromText={format.fromText}
            onValueChange={setWeightKg}
            {...control}
          />
        )}
      </FormField>
      <FormError message={save.isError ? errorMessage(save.error) : undefined} />
      <Button type="submit" size="lg" className="w-full" isPending={save.isPending}>
        Save weight
      </Button>
    </form>
  );
}
