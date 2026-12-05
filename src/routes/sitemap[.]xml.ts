import { createFileRoute } from '@tanstack/react-router';
import { SITE_URL } from '@/lib/seo';
import { alternatives } from '@/lib/alternatives';
import { posts } from '@/lib/blog';
import { tools } from '@/lib/tools';
import { LOCALES, LOCALE_INFO, DEFAULT_LOCALE, localePath } from '@/i18n';

/** Pages that exist in every language; everything else is English only. */
const translated = new Set(['', ...tools.map((tool) => tool.href)]);

const routes: { path: string; changefreq: string; priority: string }[] = [
  { path: '', changefreq: 'weekly', priority: '1.0' },
  ...tools.map((tool) => ({ path: tool.href, changefreq: 'weekly', priority: '0.9' })),
  { path: '/about', changefreq: 'monthly', priority: '0.4' },
  { path: '/contact', changefreq: 'monthly', priority: '0.4' },
  { path: '/alternatives', changefreq: 'monthly', priority: '0.5' },
  ...alternatives.map((alt) => ({ path: `/alternatives/${alt.slug}`, changefreq: 'monthly', priority: '0.6' })),
  { path: '/blog', changefreq: 'weekly', priority: '0.6' },
  ...posts.map((post) => ({ path: `/blog/${post.slug}`, changefreq: 'monthly', priority: '0.7' })),
  { path: '/privacy', changefreq: 'monthly', priority: '0.3' },
  { path: '/terms', changefreq: 'monthly', priority: '0.3' },
];

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const loc = (path: string, code: (typeof LOCALES)[number]) =>
          `${SITE_URL}${localePath(path, code)}`.replace(/\/$/, '');
        const urls = routes
          .flatMap(({ path, changefreq, priority }) => {
            if (!translated.has(path)) return [{ path, code: DEFAULT_LOCALE, changefreq, priority, alt: false }];
            return LOCALES.map((code) => ({ path, code, changefreq, priority, alt: true }));
          })
          .map(({ path, code, changefreq, priority, alt }) => {
            const links = alt
              ? [
                  ...LOCALES.map(
                    (other) => `\n    <xhtml:link rel="alternate" hreflang="${LOCALE_INFO[other].hreflang}" href="${loc(path, other)}"/>`,
                  ),
                  `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${loc(path, DEFAULT_LOCALE)}"/>`,
                ].join('')
              : '';
            return `  <url>
    <loc>${loc(path, code)}</loc>${links}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
          })
          .join('\n');
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>`;
        return new Response(xml, {
          headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' },
        });
      },
    },
  },
});
