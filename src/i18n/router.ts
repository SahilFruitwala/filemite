import type { LocationRewrite } from '@tanstack/react-router';

import { DEFAULT_LOCALE, localePath, splitLocale, type Locale } from './config';

/**
 * Builds the router's `rewrite` pair. Routes stay locale-free internally: `input`
 * strips `/es` before matching and remembers it, `output` puts it back on every
 * generated link. A router is created per request on the server and once in the
 * browser, so the closure is never shared between visitors.
 */
export function createLocaleRewrite(): LocationRewrite {
  let locale: Locale = DEFAULT_LOCALE;
  return {
    input: ({ url }) => {
      const parsed = splitLocale(url.pathname);
      locale = parsed.locale;
      if (parsed.locale === DEFAULT_LOCALE) return undefined;
      url.pathname = parsed.path;
      return url;
    },
    output: ({ url }) => {
      if (locale === DEFAULT_LOCALE) return undefined;
      url.pathname = localePath(url.pathname, locale);
      return url;
    },
  };
}
