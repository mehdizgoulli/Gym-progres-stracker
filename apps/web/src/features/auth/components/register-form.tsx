'use client';

import { PASSWORD_MIN_LENGTH, registerSchema } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { sessionManager } from '@/lib/auth/session';
import { applyApiError } from '@/lib/form-errors';

import { register } from '../api';

const FIELDS = ['inviteCode', 'displayName', 'email', 'password'] as const;

export function RegisterForm() {
  const form = useForm({
    resolver: zodResolver(registerSchema.omit({ timezone: true })),
    defaultValues: { inviteCode: '', displayName: '', email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (input) => {
    try {
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      sessionManager.start(await register({ ...input, timezone: timeZone }));
    } catch (error) {
      applyApiError(error, FIELDS, form.setError);
    }
  });

  return (
    <form method="post" noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
      <FormField label="Invite code" error={errors.inviteCode?.message}>
        {(control) => <Input autoComplete="off" {...control} {...form.register('inviteCode')} />}
      </FormField>
      <FormField label="Display name" error={errors.displayName?.message}>
        {(control) => (
          <Input autoComplete="nickname" {...control} {...form.register('displayName')} />
        )}
      </FormField>
      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input type="email" autoComplete="email" {...control} {...form.register('email')} />
        )}
      </FormField>
      <FormField
        label="Password"
        error={errors.password?.message}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters. A few random words work well.`}
      >
        {(control) => (
          <PasswordInput autoComplete="new-password" {...control} {...form.register('password')} />
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      <Button type="submit" size="lg" className="w-full" isPending={isSubmitting}>
        Create account
      </Button>
    </form>
  );
}
