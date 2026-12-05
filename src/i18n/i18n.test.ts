import { describe, expect, it } from 'vitest';

import { LOCALES, localePath, localizeTool, negotiateLocale, splitLocale, getMessages } from '@/i18n';
import { createLocaleRewrite } from '@/i18n/router';
import { seoHead, toolHead } from '@/lib/seo';
import { tools } from '@/lib/tools';
import { esTools } from '@/i18n/content/es';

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
    expect(negotiateLocale('fr-FR,es;q=0.8,en;q=0.5')).toBe('es');
    expect(negotiateLocale('en-US,en;q=0.9')).toBe('en');
    expect(negotiateLocale('de,fr')).toBeNull();
    expect(negotiateLocale(null)).toBeNull();
  });
});

describe('translations', () => {
  it('cover every tool in each translated locale', () => {
    for (const tool of tools) {
      expect(esTools[tool.id], tool.id).toBeDefined();
      const es = localizeTool(tool, 'es');
      expect(es.title).not.toBe(tool.title);
      expect(es.href).toBe(tool.href);
    }
    expect(Object.keys(esTools).sort()).toEqual(tools.map((t) => t.id).sort());
  });

  it('keep Spanish titles and descriptions unique, like the English ones', () => {
    const seo = tools.map((tool) => localizeTool(tool, 'es').seoTitle);
    expect(new Set(seo).size).toBe(tools.length);
  });

  it('every locale has the same message shape as English', () => {
    const shape = (value: unknown): unknown =>
      typeof value === 'function' ? 'fn' : value && typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
        : typeof value;
    for (const locale of LOCALES) expect(shape(getMessages(locale))).toEqual(shape(getMessages('en')));
  });
});

describe('SEO', () => {
  it('advertises every language and x-default on translated pages', () => {
    const links = toolHead(tools[0]!, 'es').links;
    const hreflangs = links.filter((l) => l.rel === 'alternate').map((l) => (l as { hrefLang: string }).hrefLang);
    expect(hreflangs).toEqual([...LOCALES, 'x-default']);
  });

  it('treats untranslated pages as English-only', () => {
    const links = seoHead({ title: 'About', description: 'x', path: '/about' }).links;
    expect(links).toEqual([{ rel: 'canonical', href: 'https://www.filemite.com/about' }]);
  });
});
