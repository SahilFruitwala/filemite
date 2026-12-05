/**
 * Locale registry and URL helpers. English is the default and lives at the
 * unprefixed URLs; every other locale lives under `/<code>/…`.
 *
 * To add a language: add it to LOCALES, then add `messages/<code>.ts` and
 * `content/<code>.ts` and register them in `./index.ts`. Anything not yet
 * translated falls back to English.
 */
export const LOCALES = ['en', 'es', 'de', 'fr', 'ja', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

/** Native name (for the switcher), BCP 47 tag, and Open Graph locale. */
export const LOCALE_INFO: Record<Locale, { name: string; hreflang: string; og: string }> = {
  en: { name: 'English', hreflang: 'en', og: 'en_US' },
  es: { name: 'Español', hreflang: 'es', og: 'es_ES' },
  de: { name: 'Deutsch', hreflang: 'de', og: 'de_DE' },
  fr: { name: 'Français', hreflang: 'fr', og: 'fr_FR' },
  ja: { name: '日本語', hreflang: 'ja', og: 'ja_JP' },
  // Simplified Chinese; the URL prefix stays a plain /zh.
  zh: { name: '简体中文', hreflang: 'zh-Hans', og: 'zh_CN' },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (LOCALES as readonly string[]).includes(value);
}

/** Splits `/es/pdf/merge` into `{ locale: 'es', path: '/pdf/merge' }`. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const [, first = '', ...rest] = pathname.split('/');
  if (isLocale(first) && first !== DEFAULT_LOCALE) {
    return { locale: first, path: `/${rest.join('/')}` };
  }
  return { locale: DEFAULT_LOCALE, path: pathname };
}

/** `/pdf/merge` → `/es/pdf/merge` (the default locale stays unprefixed). */
export function localePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** Picks the best supported locale from an `Accept-Language` header, or null. */
export function negotiateLocale(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = Number(params.find((p) => p.trim().startsWith('q='))?.split('=')[1] ?? 1);
      return { base: tag.trim().toLowerCase().split('-')[0] ?? '', q: Number.isNaN(q) ? 0 : q };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { base } of ranked) if (isLocale(base)) return base;
  return null;
}
