import {
  ADDRESS,
  AUTHOR,
  CONTACT,
  OG_IMAGE,
  OG_IMAGE_ALT,
  SITE_NAME,
  SOCIAL_LINKS,
  SOURCE_URL,
  SITE_URL,
} from './site';
import { DEFAULT_LOCALE, LOCALES, LOCALE_INFO, getMessages, getSiteFaqs, getToolContent, localePath, localizeTool, type Locale } from '@/i18n';
import type { Faq } from './tool-content';
import { SECTIONS, tools, type Tool } from './tools';

export { SITE_URL };

interface SeoOptions {
  title: string;
  description: string;
  keywords?: string[];
  /** Path portion of the canonical URL, e.g. "/image/crop". */
  path?: string;
  /** Social card image, absolute or site-relative. Defaults to the site card. */
  image?: string;
  imageAlt?: string;
  /** Open Graph type; articles also get published-time tags. */
  type?: 'website' | 'article';
  publishedTime?: string;
  /**
   * Set only on pages that are translated. Without it the page is treated as English-only:
   * its canonical is the English URL (so /es/about doesn't compete with /about) and it
   * advertises no language alternates.
   */
  locale?: Locale;
}

/** Builds a TanStack Router `head()` result with title, description, OG/Twitter tags and canonical link. */
export function seoHead({ title, description, keywords, path, image, imageAlt, type, publishedTime, locale }: SeoOptions) {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const urlFor = (code: Locale) => `${SITE_URL}${path === '/' ? localePath('/', code).replace(/^\/$/, '') : localePath(path ?? '', code)}`;
  const canonical = path !== undefined ? urlFor(locale ?? DEFAULT_LOCALE) : undefined;
  const ogImage = image ? (image.startsWith('http') ? image : `${SITE_URL}${image}`) : OG_IMAGE;
  const ogImageAlt = image ? (imageAlt ?? title) : OG_IMAGE_ALT;
  return {
    meta: [
      { title: fullTitle },
      { name: 'description', content: description },
      ...(keywords?.length ? [{ name: 'keywords', content: keywords.join(', ') }] : []),
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: description },
      ...(canonical ? [{ property: 'og:url', content: canonical }] : []),
      { property: 'og:image', content: ogImage },
      { property: 'og:image:alt', content: ogImageAlt },
      ...(type ? [{ property: 'og:type', content: type }] : []),
      ...(publishedTime ? [{ property: 'article:published_time', content: publishedTime }] : []),
      { name: 'twitter:title', content: fullTitle },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: ogImage },
    ],
    links: canonical
      ? [
          { rel: 'canonical', href: canonical },
          ...(locale
            ? [
                ...LOCALES.map((code) => ({ rel: 'alternate', hrefLang: LOCALE_INFO[code].hreflang, href: urlFor(code) })),
                { rel: 'alternate', hrefLang: 'x-default', href: urlFor(DEFAULT_LOCALE) },
              ]
            : []),
        ]
      : [],
  };
}

export function toolHead(base: Tool, locale: Locale = DEFAULT_LOCALE) {
  const tool = localizeTool(base, locale);
  return seoHead({
    title: tool.seoTitle,
    description: tool.seoDescription,
    keywords: tool.keywords,
    path: tool.href,
    locale,
  });
}

const CONTEXT = 'https://schema.org';

/** The publisher entity, referenced by id from every page's markup. */
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

/** schema.org Person for the site author / Organization founder. */
export function personJsonLd() {
  return {
    '@type': 'Person' as const,
    name: AUTHOR.name,
    url: AUTHOR.url,
    description: AUTHOR.description,
    jobTitle: AUTHOR.jobTitle,
    sameAs: [...AUTHOR.sameAs],
    worksFor: { '@id': ORGANIZATION_ID },
  };
}

export function organizationJsonLd() {
  return {
    '@context': CONTEXT,
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/pwa-512.png`,
    sameAs: [SOURCE_URL, ...SOCIAL_LINKS.map((link) => link.href)],
    founder: personJsonLd(),
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: CONTACT.url,
      ...(CONTACT.email ? { email: CONTACT.email } : {}),
      availableLanguage: 'en',
    },
    address: { '@type': 'PostalAddress', ...ADDRESS },
  };
}

function faqPage(faqs: Faq[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
}

/** schema.org graph for a tool page: the app, its breadcrumb trail and its FAQ. */
export function toolJsonLd(tool: Tool, locale: Locale = DEFAULT_LOCALE) {
  const url = `${SITE_URL}${localePath(tool.href, locale)}`;
  const section = SECTIONS[tool.section];
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: `${tool.title} — ${SITE_NAME}`,
        url,
        description: tool.seoDescription,
        applicationCategory: tool.section === 'pdf' ? 'BusinessApplication' : 'MultimediaApplication',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        inLanguage: LOCALE_INFO[locale].hreflang,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: { '@id': ORGANIZATION_ID },
        isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: section.title, item: `${SITE_URL}${section.href}` },
          { '@type': 'ListItem', position: 3, name: tool.title, item: url },
        ],
      },
      faqPage(getToolContent(tool.id, locale).faqs),
    ],
  };
}

/** schema.org graph for the home page: the tool catalogue and the site FAQ. */
export function homeJsonLd(locale: Locale = DEFAULT_LOCALE) {
  const { site } = getMessages(locale);
  const home = `${SITE_URL}${localePath('/', locale)}`.replace(/\/$/, '');
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${home}#webpage`,
        url: home,
        name: site.homeTitle,
        description: site.description,
        inLanguage: LOCALE_INFO[locale].hreflang,
        isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
      },
      {
        '@type': 'ItemList',
        name: `${SITE_NAME} tools`,
        numberOfItems: tools.length,
        itemListElement: tools.map((base, index) => {
          const tool = localizeTool(base, locale);
          return {
            '@type': 'ListItem',
            position: index + 1,
            name: tool.title,
            url: `${SITE_URL}${localePath(tool.href, locale)}`,
          };
        }),
      },
      faqPage(getSiteFaqs(locale)),
    ],
  };
}

/** schema.org graph for a competitor alternative page: the page, its breadcrumb trail and its FAQ. */
export function alternativeJsonLd(alt: { slug: string; name: string; seoTitle: string; seoDescription: string; faqs: Faq[] }) {
  const url = `${SITE_URL}/alternatives/${alt.slug}`;
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: alt.seoTitle,
        description: alt.seoDescription,
        publisher: { '@id': ORGANIZATION_ID },
        isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Alternatives', item: `${SITE_URL}/alternatives` },
          { '@type': 'ListItem', position: 3, name: `${alt.name} alternative`, item: url },
        ],
      },
      faqPage(alt.faqs),
    ],
  };
}

/** schema.org graph for a blog post: the article and its breadcrumb trail. */
export function blogPostJsonLd(post: {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  image?: string;
}) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        url,
        mainEntityOfPage: url,
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        keywords: post.tags.join(', '),
        image: post.image ? `${SITE_URL}${post.image}` : OG_IMAGE,
        author: { '@type': 'Person', name: AUTHOR.name, url: AUTHOR.url },
        publisher: { '@id': ORGANIZATION_ID },
        isPartOf: { '@type': 'Blog', name: `${SITE_NAME} Blog`, url: `${SITE_URL}/blog` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
    ],
  };
}

/** Home page title: brand + main product phrasing that matches how people search. */
export const HOME_TITLE = 'Filemite PDF Tools & Image Tools — Free, Private, No Sign-Up';
