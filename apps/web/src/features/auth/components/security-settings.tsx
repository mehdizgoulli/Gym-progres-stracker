'use client';

import { PASSWORD_MIN_LENGTH, changePasswordSchema } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { sessionManager } from '@/lib/auth/session';
import { applyApiError, errorMessage } from '@/lib/form-errors';

import { changePassword, logoutEverywhere } from '../api';

export function ChangePasswordForm() {
  const form = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const [changed, setChanged] = useState(false);

  const submit = form.handleSubmit(async (input) => {
    setChanged(false);
    try {
      sessionManager.start(await changePassword(input));
      form.reset();
      setChanged(true);
    } catch (error) {
      applyApiError(error, ['currentPassword', 'newPassword'], form.setError);
    }
  });

  return (
    <form method="post" noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
      <FormField label="Current password" error={errors.currentPassword?.message}>
        {(control) => (
          <Input
            type="password"
            autoComplete="current-password"
            {...control}
            {...form.register('currentPassword')}
          />
        )}
      </FormField>
      <FormField
        label="New password"
        error={errors.newPassword?.message}
        hint={`At least ${PASSWORD_MIN_LENGTH} characters. Your other devices will be logged out.`}
      >
        {(control) => (
          <Input
            type="password"
            autoComplete="new-password"
            {...control}
            {...form.register('newPassword')}
          />
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      {changed && <p role="status">Password changed</p>}
      <Button type="submit" variant="outline" disabled={isSubmitting}>
        Change password
      </Button>
    </form>
  );
}

export function LogoutEverywhereButton() {
  const logout = useMutation({
    mutationFn: logoutEverywhere,
    onSuccess: () => {
      sessionManager.end();
    },
  });

  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        disabled={logout.isPending}
        onClick={() => {
          logout.mutate();
        }}
      >
        Log out on all devices
      </Button>
      <FormError message={logout.isError ? errorMessage(logout.error) : undefined} />
    </div>
  );
}
