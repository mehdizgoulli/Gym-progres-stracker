import { sendFriendRequestSchema } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { applyApiError } from '@/lib/form-errors';

import { useSendFriendRequest } from '../hooks';

export function AddFriendForm() {
  const send = useSendFriendRequest();
  const form = useForm({
    resolver: zodResolver(sendFriendRequestSchema),
    defaultValues: { email: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (input) => {
    try {
      await send.mutateAsync(input);
      form.reset();
    } catch (error) {
      applyApiError(error, ['email'], form.setError);
    }
  });

  return (
    <form
      method="post"
      noValidate
      aria-label="Add a friend"
      className="surface space-y-4"
      onSubmit={(event) => void submit(event)}
    >
      <h2 className="heading-card">Add a friend</h2>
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
      <Button type="submit" isPending={isSubmitting}>
        Send request
      </Button>
    </form>
  );
}
