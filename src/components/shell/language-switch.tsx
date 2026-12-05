import { Languages } from 'lucide-react';

import { LOCALES, LOCALE_INFO, localePath, splitLocale, type Locale } from '@/i18n';
import { LOCALE_COOKIE } from '@/i18n/detect';
import { useLocale, useMessages } from '@/i18n/react';
import { useRouterState } from '@tanstack/react-router';

/**
 * Language picker. Each option is a plain link, so switching is a full navigation:
 * the server renders the page in the new language and the choice is just the URL.
 */
export function LanguageSwitch() {
  const locale = useLocale();
  const { language } = useMessages();
  // The router's own location has the locale prefix stripped.
  const { pathname, search, hash } = useRouterState({ select: (state) => state.location });
  const hrefFor = (code: Locale) => `${localePath(splitLocale(pathname).path, code)}${search ? toSearch(search) : ''}${hash ? `#${hash}` : ''}`;

  return (
    <label className="relative inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-muted-foreground transition-colors focus-within:text-foreground hover:text-foreground">
      <Languages aria-hidden className="size-4" />
      <span className="sr-only">{language.label}</span>
      <select
        value={locale}
        aria-label={language.label}
        onChange={(event) => {
          const next = event.target.value as Locale;
          // Remember the choice so language detection never overrides it.
          document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
          window.location.assign(hrefFor(next));
        }}
        className="cursor-pointer appearance-none bg-transparent pr-1 outline-none"
      >
        {LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_INFO[code].name}
          </option>
        ))}
      </select>
    </label>
  );
}

function toSearch(search: Record<string, unknown>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) if (value != null) params.set(key, String(value));
  const text = params.toString();
  return text ? `?${text}` : '';
}
