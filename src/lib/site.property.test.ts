/**
 * Property tests for site-wide guarantees: URLs, copy that quotes limits,
 * analytics privacy and number formatting. Blocks that guard a past bug fix
 * name its commit.
 */
import fc from 'fast-check';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { sitemapRoutes } from '@/routes/sitemap[.]xml';
import { sanitizeEvent } from './analytics';
import { formatBytes } from './format';
import { MAX_IMAGE_BATCH } from './limits';
import { seoHead } from './seo';
import { SITE_URL } from './site';
import { siteFaqs, toolContent } from './tool-content';
import { tools } from './tools';

const routesDir = path.resolve(import.meta.dirname, '../routes');

describe('canonical URLs (3971c12: a stale env var pointed og:image and canonicals at a retired domain)', () => {
  test('every canonical, og:url and og:image is on the site’s own origin, whatever the path', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^\/[a-z0-9/-]{0,30}$/),
        fc.option(fc.stringMatching(/^\/[a-z0-9/-]{1,20}\.(png|webp)$/), { nil: undefined }),
        (pagePath, image) => {
          const head = seoHead({ title: 'T', description: 'D', path: pagePath, image });
          const urls = [
            ...head.links.map((link) => link.href),
            ...head.meta
              .filter((m) => 'property' in m && ['og:url', 'og:image'].includes(String(m.property)))
              .map((m) => String((m as { content: string }).content)),
          ];
          return urls.length === 3 && urls.every((url) => url.startsWith(`${SITE_URL}/`) || url === SITE_URL);
        },
      ),
    );
  });

  test('the origin is a fixed https www URL, not read from the environment', () => {
    expect(SITE_URL).toBe('https://www.filemite.com');
  });
});

describe('sitemap (5f28e88: it listed pages that were never built)', () => {
  /** The route file that serves a path, following TanStack's file naming. */
  function routeFileExists(urlPath: string): boolean {
    if (urlPath === '') return existsSync(path.join(routesDir, 'index.tsx'));
    const parts = urlPath.split('/').filter(Boolean);
    const candidates = [
      path.join(routesDir, ...parts) + '.tsx',
      path.join(routesDir, ...parts, 'index.tsx'),
      path.join(routesDir, ...parts.slice(0, -1), '$slug.tsx'),
    ];
    return candidates.some((file) => existsSync(file));
  }

  test('every URL in the sitemap is served by a route file, and none is listed twice', () => {
    const paths = sitemapRoutes.map((route) => route.path);
    expect(paths.filter((p) => !routeFileExists(p))).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
  });

  test('every tool page has a route, and every tool route is in the sitemap', () => {
    const listed = new Set(sitemapRoutes.map((route) => route.path));
    for (const section of ['image', 'pdf', 'creator']) {
      const dir = path.join(routesDir, section);
      for (const file of readdirSync(dir)) expect(listed.has(`/${section}/${file.replace(/\.tsx$/, '')}`)).toBe(true);
    }
    for (const tool of tools) expect(listed.has(tool.href)).toBe(true);
  });
});

describe('pdf-merge copy (84b0c97: it claimed links and form fields were kept)', () => {
  test('merge copy says links and form fields are not carried over; only organize claims they are kept', () => {
    const merge = JSON.stringify(toolContent['pdf-merge']);
    expect(merge).toMatch(/not carried over/i);
    expect(merge).not.toMatch(/links and form fields are kept/i);
    const kept = Object.entries(toolContent)
      .filter(([, content]) => /links and form fields are kept/i.test(JSON.stringify(content)))
      .map(([id]) => id);
    expect(kept).toEqual(['pdf-organize']);
  });
});

describe('copy that quotes limits (bb4c504: a page said “up to 20 images” when the limit was 10)', () => {
  test('every “up to N images” in an image tool’s text matches the batch limit', () => {
    const texts = tools
      .filter((tool) => tool.section === 'image')
      .flatMap((tool) => [
        tool.description,
        tool.seoDescription,
        tool.emptyTitle,
        tool.emptyDescription,
        JSON.stringify(toolContent[tool.id]),
      ])
      .concat(JSON.stringify(siteFaqs));
    const quoted = texts.flatMap((text) => [...text.matchAll(/up to (\d+) images/gi)].map((match) => Number(match[1])));
    expect(quoted.length).toBeGreaterThan(0);
    expect(quoted.filter((n) => n !== MAX_IMAGE_BATCH)).toEqual([]);
  });
});

describe('sanitizeEvent (d8c24f7: exception reports must not carry messages or user data)', () => {
  const secret = fc.stringMatching(/^SECRET-[a-z0-9]{6}$/);

  test('a secret planted anywhere in an exception but the allowed fields never reaches PostHog', () => {
    fc.assert(
      fc.property(secret, fc.integer({ min: 0, max: 7 }), fc.constantFrom('Error', 'TypeError'), (planted, where, type) => {
        const frame: Record<string, unknown> = { filename: '/assets/app.js', function: 'compress', lineno: 1, colno: 2, in_app: true };
        const entry: Record<string, unknown> = {
          type,
          value: 'boom',
          mechanism: { type: 'onerror', handled: false, synthetic: false },
          stacktrace: { type: 'raw', frames: [frame] },
        };
        const properties: Record<string, unknown> = { $exception_list: [entry] };
        // Everywhere a message, value or user data could hide.
        [
          () => (properties.$exception_message = planted),
          () => (properties.$exception_values = [planted]),
          () => (properties.$exception_source = planted),
          () => (properties.$exception_steps = [{ message: planted }]),
          () => (entry.value = planted),
          () => (frame.context_line = planted),
          () => (frame.vars = { file: planted }),
          () => ((entry.mechanism as Record<string, unknown>).data = planted),
        ][where]();
        const out = JSON.stringify(sanitizeEvent({ event: '$exception', properties }));
        return !out.includes(planted) && out.includes('compress') && out.includes(type);
      }),
    );
  });

  test('other events pass through untouched', () => {
    fc.assert(
      fc.property(fc.string().filter((name) => name !== '$exception'), fc.dictionary(fc.string(), fc.jsonValue()), (event, properties) => {
        const input = { event, properties };
        return sanitizeEvent(input) === input;
      }),
    );
  });
});

describe('formatBytes', () => {
  const value = (text: string) => {
    const [n, unit] = text.split(' ');
    return Number(n) * { B: 1, KB: 1024, MB: 1024 * 1024 }[unit as 'B' | 'KB' | 'MB'];
  };

  test('never shows “1024.0 KB”, and is within rounding of the true size', () => {
    fc.assert(
      fc.property(fc.oneof(fc.integer({ min: 0, max: 2 ** 36 }), fc.integer({ min: 1024 * 1024 - 2000, max: 1024 * 1024 + 10 })), (bytes) => {
        const text = formatBytes(bytes);
        if (/^1024(\.0)? KB$/.test(text)) return false;
        return Math.abs(value(text) - bytes) <= 0.0051 * Math.max(bytes, 1024) + 52;
      }),
      { examples: [[1048575], [1048525], [1048524]] },
    );
  });

  test('a larger size is never shown as smaller', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 34 }), fc.integer({ min: 0, max: 2 ** 34 }), (a, b) => {
        const [lo, hi] = a <= b ? [a, b] : [b, a];
        return value(formatBytes(lo)) <= value(formatBytes(hi));
      }),
      { examples: [[1048524, 1048575]] },
    );
  });
});
