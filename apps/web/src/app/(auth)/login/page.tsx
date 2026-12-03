import type { Metadata } from 'next';
import Link from 'next/link';

import { LoginForm } from '@/features/auth/components/login-form';

export const metadata: Metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <h1 className="heading-page">Log in</h1>
      <LoginForm />
      <p className="text-sm text-muted-foreground">
        Got an invite code?{' '}
        <Link
          href="/register"
          className="font-semibold text-foreground underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
