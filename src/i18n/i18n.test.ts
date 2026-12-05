import { describe, expect, it } from 'vitest';

import { getUi } from '@/i18n/ui';
import { LOCALES, LOCALE_INFO, TOOL_TEXT, getSiteFaqs, getToolContent, localePath, localizeTool, negotiateLocale, splitLocale, getMessages } from '@/i18n';
import { detectRedirect, readLocaleCookie } from '@/i18n/detect';
import { formatBytes } from '@/lib/format';
import { IMAGES_PER_HOUR, MAX_IMAGE_BATCH, MAX_IMAGE_BYTES } from '@/lib/limits';
import { createLocaleRewrite } from '@/i18n/router';
import { seoHead, toolHead } from '@/lib/seo';
import { tools } from '@/lib/tools';

describe('locale paths', () => {
  it('leaves English unprefixed and prefixes the rest', () => {
    expect(localePath('/pdf/merge', 'en')).toBe('/pdf/merge');
    expect(localePath('/pdf/merge', 'es')).toBe('/es/pdf/merge');
    expect(localePath('/', 'es')).toBe('/es');
  });

  it('splits a prefixed path back apart', () => {
    expect(splitLocale('/es/pdf/merge')).toEqual({ locale: 'es', path: '/pdf/merge' });
    expect(splitLocale('/es')).toEqual({ locale: 'es', path: '/' });
    expect(splitLocale('/pdf/merge')).toEqual({ locale: 'en', path: '/pdf/merge' });
    // Only a whole first segment counts, and "/en/…" is not a duplicate of the default.
    expect(splitLocale('/espresso')).toEqual({ locale: 'en', path: '/espresso' });
    expect(splitLocale('/en/pdf')).toEqual({ locale: 'en', path: '/en/pdf' });
  });
});

describe('router rewrite', () => {
  it('strips the prefix on input and restores it on output', () => {
    const rewrite = createLocaleRewrite();
    const input = rewrite.input!({ url: new URL('https://x.test/es/pdf/merge?a=1') }) as URL;
    expect(input.pathname).toBe('/pdf/merge');
    expect(input.search).toBe('?a=1');
    const out = rewrite.output!({ url: new URL('https://x.test/image/resize') }) as URL;
    expect(out.pathname).toBe('/es/image/resize');
  });

  it('does nothing for the default locale', () => {
    const rewrite = createLocaleRewrite();
    expect(rewrite.input!({ url: new URL('https://x.test/pdf/merge') })).toBeUndefined();
    expect(rewrite.output!({ url: new URL('https://x.test/pdf/merge') })).toBeUndefined();
  });

  it('keeps routers independent', () => {
    const a = createLocaleRewrite();
    const b = createLocaleRewrite();
    a.input!({ url: new URL('https://x.test/es/') });
    expect(b.output!({ url: new URL('https://x.test/pdf') })).toBeUndefined();
  });
});

describe('Accept-Language', () => {
  it('picks the highest-ranked supported language', () => {
    expect(negotiateLocale('pt-BR,es;q=0.8,en;q=0.5')).toBe('es');
    expect(negotiateLocale('fr-FR,es;q=0.8')).toBe('fr');
    expect(negotiateLocale('en-US,en;q=0.9')).toBe('en');
    expect(negotiateLocale('de-AT,fr;q=0.5')).toBe('de');
    expect(negotiateLocale('zh-CN,zh;q=0.9')).toBe('zh');
    expect(negotiateLocale('ko,pt')).toBeNull();
    expect(negotiateLocale(null)).toBeNull();
  });
});

const TRANSLATED = LOCALES.filter((locale) => locale !== 'en');

describe('translations', () => {
  it.each(TRANSLATED)('%s covers every tool', (locale) => {
    const text = TOOL_TEXT[locale];
    expect(Object.keys(text).sort()).toEqual(tools.map((t) => t.id).sort());
    for (const tool of tools) {
      const localized = localizeTool(tool, locale);
      expect(localized.title, tool.id).not.toBe(tool.title);
      expect(localized.href).toBe(tool.href);
      for (const field of ['title', 'shortTitle', 'description', 'seoTitle', 'seoDescription', 'emptyTitle', 'emptyDescription'] as const) {
        expect(localized[field].trim(), `${tool.id}.${field}`).not.toBe('');
      }
    }
  });

  it.each(TRANSLATED)('%s keeps SEO titles and descriptions unique, like English', (locale) => {
    const localized = tools.map((tool) => localizeTool(tool, locale));
    expect(new Set(localized.map((t) => t.seoTitle)).size).toBe(tools.length);
    expect(new Set(localized.map((t) => t.seoDescription)).size).toBe(tools.length);
  });

  it('every locale has the same tool-UI shape as English, with no empty strings', () => {
    const shape = (value: unknown): unknown =>
      Array.isArray(value)
        ? value.map(shape)
        : value && typeof value === 'object'
          ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
          : typeof value;
    const leaves = (value: unknown): unknown[] =>
      Array.isArray(value)
        ? value.flatMap(leaves)
        : value && typeof value === 'object'
          ? Object.values(value).flatMap(leaves)
          : [value];
    for (const locale of LOCALES) {
      const ui = getUi(locale);
      expect(shape(ui)).toEqual(shape(getUi('en')));
      // Functions are compared by type; plain strings must not be blank.
      for (const leaf of leaves(ui)) if (typeof leaf === 'string' && leaf !== '') expect(leaf.trim()).not.toBe('');
    }
  });

  it('every locale has the same message shape as English', () => {
    const shape = (value: unknown): unknown =>
      typeof value === 'function' ? 'fn' : value && typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
        : typeof value;
    for (const locale of LOCALES) expect(shape(getMessages(locale))).toEqual(shape(getMessages('en')));
  });

  it('formats the parameterised strings in every locale', () => {
    for (const locale of LOCALES) {
      const m = getMessages(locale);
      expect(m.home.promises.fast.text(10, '4 MB', 100)).toContain('100');
      expect(m.home.toolsCount(5)).toContain('05');
      expect(m.guide.howTo('x')).toContain('x');
    }
  });
});

describe('SEO', () => {
  it('advertises every language and x-default on translated pages', () => {
    const links = toolHead(tools[0]!, 'es').links;
    const hreflangs = links.filter((l) => l.rel === 'alternate').map((l) => (l as { hrefLang: string }).hrefLang);
    expect(hreflangs).toEqual([...LOCALES.map((code) => LOCALE_INFO[code].hreflang), 'x-default']);
  });

  it('treats untranslated pages as English-only', () => {
    const links = seoHead({ title: 'About', description: 'x', path: '/about' }).links;
    expect(links).toEqual([{ rel: 'canonical', href: 'https://www.filemite.com/about' }]);
  });
});

describe('language detection', () => {
  const translated = new Set(['/', '/pdf/merge']);
  const base = {
    method: 'GET',
    pathname: '/',
    translated,
    accept: 'text/html,application/xhtml+xml',
    acceptLanguage: 'de-DE,de;q=0.9,en;q=0.5',
    cookie: null,
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120',
  };

  it('sends a first-time visitor to their language', () => {
    expect(detectRedirect(base)).toBe('/de');
    expect(detectRedirect({ ...base, pathname: '/pdf/merge', acceptLanguage: 'ja' })).toBe('/ja/pdf/merge');
    expect(detectRedirect({ ...base, pathname: '/pdf/merge/' })).toBe('/de/pdf/merge');
  });

  it('leaves English speakers and unsupported languages alone', () => {
    expect(detectRedirect({ ...base, acceptLanguage: 'en-US,en;q=0.9' })).toBeNull();
    expect(detectRedirect({ ...base, acceptLanguage: 'ko-KR' })).toBeNull();
    expect(detectRedirect({ ...base, acceptLanguage: null })).toBeNull();
  });

  it('respects an explicit choice, including English', () => {
    expect(detectRedirect({ ...base, cookie: 'fm_lang=en' })).toBeNull();
    expect(detectRedirect({ ...base, cookie: 'a=1; fm_lang=fr; b=2' })).toBeNull();
    // A garbage cookie is ignored rather than trusted.
    expect(detectRedirect({ ...base, cookie: 'fm_lang=xx' })).toBe('/de');
  });

  it('never redirects crawlers, non-page requests, prefixed or English-only pages', () => {
    expect(detectRedirect({ ...base, userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' })).toBeNull();
    expect(detectRedirect({ ...base, accept: '*/*' })).toBeNull();
    expect(detectRedirect({ ...base, method: 'POST' })).toBeNull();
    expect(detectRedirect({ ...base, pathname: '/es' })).toBeNull();
    expect(detectRedirect({ ...base, pathname: '/about' })).toBeNull();
    expect(detectRedirect({ ...base, pathname: '/api/health' })).toBeNull();
  });

  it('reads the cookie only for known locales', () => {
    expect(readLocaleCookie('fm_lang=zh')).toBe('zh');
    expect(readLocaleCookie('xfm_lang=zh')).toBeNull();
    expect(readLocaleCookie(undefined)).toBeNull();
  });
});

describe('guide copy', () => {
  it.each(TRANSLATED)('%s mirrors the English steps and FAQs for every tool', (locale) => {
    for (const tool of tools) {
      const en = getToolContent(tool.id, 'en');
      const local = getToolContent(tool.id, locale);
      expect(local, tool.id).not.toBe(en);
      expect(local.steps.length, `${tool.id} steps`).toBe(en.steps.length);
      expect(local.faqs.length, `${tool.id} faqs`).toBe(en.faqs.length);
      for (const text of [local.summary, ...local.steps, ...local.faqs.flatMap((f) => [f.question, f.answer])]) {
        expect(text.trim().length, tool.id).toBeGreaterThan(2);
      }
    }
  });

  it.each(TRANSLATED)('%s mirrors the site FAQ', (locale) => {
    const en = getSiteFaqs('en');
    const local = getSiteFaqs(locale);
    expect(local).not.toBe(en);
    expect(local.length).toBe(en.length);
  });

  it.each(TRANSLATED)('%s states the real upload limits', (locale) => {
    // Batch size, per-image size and hourly quota come from limits.ts and must survive translation.
    const answers = getToolContent('image-compress', locale).faqs.map((f) => f.answer).join(' ');
    expect(answers).toContain(String(MAX_IMAGE_BATCH));
    expect(answers).toContain(formatBytes(MAX_IMAGE_BYTES));
    expect(getSiteFaqs(locale).map((f) => f.answer).join(' ')).toContain(String(IMAGES_PER_HOUR));
  });
});
