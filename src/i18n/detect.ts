import { DEFAULT_LOCALE, isLocale, negotiateLocale, localePath, splitLocale, type Locale } from './config';

/** Remembers an explicit choice from the language switcher, so detection never overrides it. */
export const LOCALE_COOKIE = 'fm_lang';

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse/i;

export function readLocaleCookie(cookieHeader: string | null | undefined): Locale | null {
  const match = cookieHeader?.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]+)`));
  const value = match?.[1];
  return isLocale(value) ? value : null;
}

type DetectInput = {
  method: string;
  /** Pathname as requested, including any locale prefix. */
  pathname: string;
  /** Paths (without prefix) that exist in every language. */
  translated: ReadonlySet<string>;
  accept: string | null;
  acceptLanguage: string | null;
  cookie: string | null;
  userAgent: string | null;
};

/**
 * Where to send a first-time visitor whose browser prefers another language, or null to
 * serve the page as requested. Deliberately conservative:
 * - only for page loads (GET + text/html) of unprefixed, translated pages;
 * - never once the visitor has picked a language (cookie), or for crawlers, so search
 *   engines always see the English URL and each language URL on its own;
 * - driven by the browser's language list, not IP location: someone in Japan reading
 *   in English, or a German speaker abroad, gets what they set up their browser for.
 */
export function detectRedirect(input: DetectInput): string | null {
  if (input.method !== 'GET') return null;
  if (!input.accept?.includes('text/html')) return null;
  if (input.userAgent && BOT.test(input.userAgent)) return null;
  if (readLocaleCookie(input.cookie)) return null;

  const { locale, path } = splitLocale(input.pathname);
  if (locale !== DEFAULT_LOCALE) return null;
  const normalized = path.replace(/\/$/, '') || '/';
  if (!input.translated.has(normalized)) return null;

  const preferred = negotiateLocale(input.acceptLanguage);
  if (!preferred || preferred === DEFAULT_LOCALE) return null;
  return localePath(normalized, preferred);
}
