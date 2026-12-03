import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';

import { THEME_COOKIE, parseTheme } from '@/lib/theme';

import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'Gym Tracker', template: '%s · Gym Tracker' },
  description: 'Private strength, body and nutrition tracker',
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Reading a cookie also makes every page dynamic, which the per-request CSP nonce needs.
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    // The theme menu changes the attribute in the browser.
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
