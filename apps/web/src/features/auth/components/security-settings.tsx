'use client';

import { PASSWORD_MIN_LENGTH, changePasswordSchema } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { clearLiveWorkouts } from '@/features/live';
import { sessionManager } from '@/lib/auth/session';
import { applyApiError, errorMessage } from '@/lib/form-errors';

import { changePassword, logoutEverywhere } from '../api';

export function ChangePasswordForm() {
  const form = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (input) => {
    try {
      sessionManager.start(await changePassword(input));
      form.reset();
      toast.success('Password changed');
    } catch (error) {
      applyApiError(error, ['currentPassword', 'newPassword'], form.setError);
    }
  });

  return (
    <form method="post" noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
      <FormField label="Current password" error={errors.currentPassword?.message}>
        {(control) => (
          <PasswordInput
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
          <PasswordInput
            autoComplete="new-password"
            {...control}
            {...form.register('newPassword')}
          />
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      <Button type="submit" variant="outline" isPending={isSubmitting}>
        Change password
      </Button>
    </form>
  );
}

export function LogoutEverywhereButton() {
  const logout = useMutation({
    mutationFn: logoutEverywhere,
    onSuccess: () => {
      clearLiveWorkouts();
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
