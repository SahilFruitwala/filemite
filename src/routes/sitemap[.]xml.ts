import { createFileRoute } from '@tanstack/react-router';
import { SITE_URL } from '@/lib/seo';
import { alternatives } from '@/lib/alternatives';
import { posts } from '@/lib/blog';
import { tools } from '@/lib/tools';

/** Every page in the sitemap; exported so tests can check each one is a real route. */
export const sitemapRoutes: { path: string; changefreq: string; priority: string }[] = [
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

/** The sitemap document, built from `sitemapRoutes`. */
export function sitemapXml(): string {
  const urls = sitemapRoutes
    .map(
      ({ path, changefreq, priority }) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const xml = sitemapXml();
        return new Response(xml, {
          headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' },
        });
      },
    },
  },
});
