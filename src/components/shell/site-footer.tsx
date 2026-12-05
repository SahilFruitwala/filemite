import { Link } from '@tanstack/react-router';

import { LogoMark, Wordmark } from '@/components/shell/logo';
import { AUTHOR, SOCIAL_LINKS } from '@/lib/site';
import { useLocalizedTools, useMessages } from '@/i18n/react';
import { toolsIn, type Section } from '@/lib/tools';

// min-h keeps every link a comfortable touch target without changing the visual rhythm.
const linkClass =
  'inline-flex min-h-8 items-center text-muted-foreground transition-colors hover:text-foreground';

export function SiteFooter() {
  const { footer, sections, site } = useMessages();
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr_0.8fr] lg:px-8">
        <div className="space-y-4">
          <Link to="/" className="group inline-flex items-center gap-2">
            <LogoMark />
            <Wordmark />
          </Link>
          <p className="max-w-xs text-sm leading-6 text-muted-foreground">
            {site.tagline} {footer.tagline}
          </p>
        </div>

        {(['image', 'pdf', 'creator'] as Section[]).map((section) => (
          <div key={section} data-section={section} className="space-y-3 text-sm">
            <p className="eyebrow">{sections[section].title}</p>
            <ul className="space-y-0.5">
              <FooterTools section={section} />
            </ul>
          </div>
        ))}

        <div className="space-y-3 text-sm">
          <p className="eyebrow">{footer.about}</p>
          <ul className="space-y-0.5">
            <li>
              <Link to="/about" className={linkClass}>
                {footer.about}
              </Link>
            </li>
            <li>
              <Link to="/contact" className={linkClass}>
                {footer.contact}
              </Link>
            </li>
            <li>
              <Link to="/blog" className={linkClass}>
                {footer.blog}
              </Link>
            </li>
            <li>
              <Link to="/alternatives" className={linkClass}>
                {footer.alternatives}
              </Link>
            </li>
            <li>
              <Link to="/privacy" className={linkClass}>
                {footer.privacy}
              </Link>
            </li>
            <li>
              <Link to="/terms" className={linkClass}>
                {footer.terms}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()}{' '}
            <a href={AUTHOR.url} className="inline-flex min-h-8 items-center hover:text-foreground">
              {AUTHOR.name}
            </a>{' '}
            · · {footer.pdfEngine}{' '}
            <a
              href="https://mupdf.com"
              className="inline-flex min-h-8 items-center underline underline-offset-2 hover:text-foreground"
            >
              MuPDF
            </a>
          </p>
          <ul className="flex flex-wrap gap-x-3">
            {SOCIAL_LINKS.map((social) => (
              <li key={social.href}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-8 min-w-8 items-center justify-center hover:text-foreground"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FooterTools({ section }: { section: Section }) {
  const list = useLocalizedTools(toolsIn(section));
  return (
    <>
      {list.map((tool) => (
        <li key={tool.id}>
          <Link to={tool.href} className={linkClass}>
            {tool.title}
          </Link>
        </li>
      ))}
    </>
  );
}
