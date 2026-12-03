'use client';

import { loginSchema } from '@gym/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { FormError, FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { sessionManager } from '@/lib/auth/session';
import { applyApiError } from '@/lib/form-errors';

import { login } from '../api';

export function LoginForm() {
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (input) => {
    try {
      sessionManager.start(await login(input));
    } catch (error) {
      applyApiError(error, ['email', 'password'], form.setError);
    }
  });

  return (
    // method="post" keeps credentials out of the URL should the form submit without JavaScript.
    <form method="post" noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
      <FormField label="Email" error={errors.email?.message}>
        {(control) => (
          <Input type="email" autoComplete="email" {...control} {...form.register('email')} />
        )}
      </FormField>
      <FormField label="Password" error={errors.password?.message}>
        {(control) => (
          <PasswordInput
            autoComplete="current-password"
            {...control}
            {...form.register('password')}
          />
        )}
      </FormField>
      <FormError message={errors.root?.message} />
      <Button type="submit" size="lg" className="w-full" isPending={isSubmitting}>
        Log in
      </Button>
    </form>
  );
}
