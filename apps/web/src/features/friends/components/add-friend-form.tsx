import { sendFriendRequestSchema } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { applyApiError } from '@/lib/form-errors';

import { useSendFriendRequest } from '../hooks';

export function AddFriendForm() {
  const send = useSendFriendRequest();
  const [sentTo, setSentTo] = useState<string>();
  const form = useForm({
    resolver: zodResolver(sendFriendRequestSchema),
    defaultValues: { email: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (input) => {
    setSentTo(undefined);
    try {
      await send.mutateAsync(input);
      form.reset();
      setSentTo(input.email);
    } catch (error) {
      applyApiError(error, ['email'], form.setError);
    }
  });

  return (
    <form
      method="post"
      noValidate
      aria-label="Add a friend"
      className="space-y-4 rounded-md border bg-card p-4"
      onSubmit={(event) => void submit(event)}
    >
      <h2 className="text-lg font-semibold tracking-tight">Add a friend</h2>
      <FormField
        label="Their email address"
        error={errors.email?.message}
        hint="The one they use for this app."
      >
        {(control) => (
          <Input type="email" autoComplete="off" {...control} {...form.register('email')} />
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      {sentTo !== undefined && (
        <p role="status" className="text-sm break-words">
          Done. If {sentTo} had not asked you already, they now have to accept.
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        Send request
      </Button>
    </form>
  );
}
