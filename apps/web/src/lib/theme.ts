import { z } from 'zod';

export const THEME_COOKIE = 'theme';
const ONE_YEAR_S = 365 * 24 * 60 * 60;

/** Without a choice, the app follows the device. */
export const themeSchema = z.enum(['system', 'light', 'dark']);
export type Theme = z.infer<typeof themeSchema>;

export function parseTheme(value: string | undefined): Theme {
  return themeSchema.catch('system').parse(value);
}

/** A cookie, so the server already renders the right theme and nothing flashes. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${ONE_YEAR_S}; samesite=strict`;
}
