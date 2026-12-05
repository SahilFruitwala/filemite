import { useEffect } from 'react';
import { createRootRouteWithContext, HeadContent, Outlet, Scripts, useRouterState } from '@tanstack/react-router';
import bricolageFont from '@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?url';
import geistFont from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url';
import { initAnalytics } from '@/lib/capture';
import { getMessages, LOCALE_INFO, splitLocale } from '@/i18n';
import { LocaleProvider, useMessages } from '@/i18n/react';

import { SiteFooter } from '@/components/shell/site-footer';
import { SiteHeader } from '@/components/shell/site-header';
import { ThemeProvider, themeBootScript } from '@/components/shell/theme';
import { NotFoundPage } from '@/pages/not-found';
import { organizationJsonLd, personJsonLd } from '@/lib/seo';
import {
  OG_IMAGE,
  OG_IMAGE_ALT,
  SITE_NAME,
  SITE_URL,
} from '@/lib/site';
import appCss from '@/styles/app.css?url';

/** The visitor-facing URL still has the `/es` prefix the router strips internally. */
const localeOfHref = (href: string) => splitLocale(href.split(/[?#]/)[0] ?? '/').locale;

export const Route = createRootRouteWithContext<{ _?: never }>()({
  head: ({ match }) => {
    const locale = match.context.locale;
    const { site } = getMessages(locale);
    const TITLE = `${SITE_NAME} — ${site.tagline}`;
    const SITE_DESCRIPTION = site.description;
    return {
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { title: TITLE },
      { name: 'description', content: SITE_DESCRIPTION },
      { name: 'application-name', content: SITE_NAME },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-title', content: SITE_NAME },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      { name: 'theme-color', content: '#fbf8f2', media: '(prefers-color-scheme: light)' },
      { name: 'theme-color', content: '#151311', media: '(prefers-color-scheme: dark)' },
      { name: 'robots', content: 'index, follow, max-image-preview:large' },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: SITE_DESCRIPTION },
      { property: 'og:url', content: SITE_URL },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: LOCALE_INFO[locale].og },
      { property: 'og:image', content: OG_IMAGE },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: OG_IMAGE_ALT },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:site', content: '@sahilbeingsahil' },
      { name: 'twitter:creator', content: '@sahilbeingsahil' },
      { name: 'twitter:title', content: TITLE },
      { name: 'twitter:description', content: SITE_DESCRIPTION },
      { name: 'twitter:image', content: OG_IMAGE },
      { name: 'twitter:image:alt', content: OG_IMAGE_ALT },
    ],
    links: [
      { rel: 'preload', href: bricolageFont, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
      { rel: 'preload', href: geistFont, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
      { rel: 'icon', href: '/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
      { rel: 'icon', href: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { rel: 'icon', href: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'alternate', type: 'text/plain', href: '/llms.txt', title: 'llms.txt' },
    ],
    scripts: [
      { children: themeBootScript },
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_NAME,
          url: SITE_URL,
          description: SITE_DESCRIPTION,
          inLanguage: LOCALE_INFO[locale].hreflang,
          publisher: { '@id': organizationJsonLd()['@id'] },
          author: personJsonLd(),
        }),
      },
      { type: 'application/ld+json', children: JSON.stringify(organizationJsonLd()) },
    ],
    };
  },
  beforeLoad: ({ location }: { location: { publicHref: string } }) => ({ locale: localeOfHref(location.publicHref) }),
  shellComponent: RootDocument,
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  const locale = localeOfHref(useRouterState({ select: (state) => state.location.publicHref }));
  return (
    <html lang={LOCALE_INFO[locale].hreflang} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <Scripts />
      </body>
    </html>
  );
}

function RootLayout() {
  const messages = useMessages();
  // The worker only caches static assets and pages; it skips /api and /ingest.
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }, []);

  useEffect(() => {
    initAnalytics();
  }, []);

  return (
    <ThemeProvider>
      <div className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-[60] rounded-md bg-foreground px-3 py-2 text-sm text-background focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {messages.nav.skip}
        </a>
        <SiteHeader />
        <main id="main" className="flex-1">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
    </ThemeProvider>
  );
}
