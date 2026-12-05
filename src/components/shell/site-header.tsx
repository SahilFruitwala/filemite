import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  GalleryHorizontal,
  Image as ImageIcon,
  LayoutGrid,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';

import { LogoMark, Wordmark } from '@/components/shell/logo';
import { LanguageSwitch } from '@/components/shell/language-switch';
import { ThemeSwitch } from '@/components/shell/theme';
import { useLocalizedTools, useMessages } from '@/i18n/react';
import { SECTIONS, sectionForPath, toolsIn, type Section } from '@/lib/tools';
import { cn } from '@/lib/utils';

const SECTION_ORDER: Section[] = ['image', 'pdf', 'creator'];
const SECTION_ICONS: Record<Section, LucideIcon> = {
  image: ImageIcon,
  pdf: FileText,
  creator: GalleryHorizontal,
};

export function SiteHeader() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const section = sectionForPath(pathname);
  const { nav } = useMessages();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="relative z-10 mx-auto grid h-14 w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-2 justify-self-start rounded-md"
          aria-label={nav.home}
        >
          <LogoMark />
          <span className="max-[359px]:hidden">
            <Wordmark />
          </span>
        </Link>

        <SiteNav section={section} pathname={pathname} />

        <div className="flex items-center gap-1 justify-self-end">
          <LanguageSwitch />
          <ThemeSwitch />
        </div>
      </div>

      {section && <ToolTabs section={section} pathname={pathname} />}
    </header>
  );
}

const PAGE_LINKS = [
  { to: '/blog', key: 'blog' },
  { to: '/alternatives', key: 'compare' },
  { to: '/about', key: 'about' },
] as const;

/** One item style for every entry in the header nav, so tools and pages read as one control. */
const navItem = (active: boolean) =>
  cn(
    'flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground',
    active && 'bg-background text-foreground shadow-sm ring-1 ring-border',
  );

/**
 * The header's single nav: tool sections, a divider, then reading pages.
 * Below md the pages fold into a "More" item inside the same pill.
 */
function SiteNav({ section, pathname }: { section: Section | null; pathname: string }) {
  const { nav, sections } = useMessages();
  const [open, setOpen] = useState(false);
  const isActive = (to: string) => pathname === to || pathname.startsWith(`${to}/`);
  const pageActive = PAGE_LINKS.some(({ to }) => isActive(to));

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <nav aria-label={nav.main} className="relative flex items-center gap-0.5 rounded-lg bg-muted p-0.5">
      {SECTION_ORDER.map((id) => {
        const active = section === id;
        const SectionIcon = SECTION_ICONS[id];
        return (
          <Link
            key={id}
            to={SECTIONS[id].href}
            data-section={id}
            aria-current={active ? 'true' : undefined}
            className={navItem(active)}
          >
            <SectionIcon aria-hidden className={cn('size-4 max-sm:hidden', active && 'text-primary')} />
            {sections[id].label}
          </Link>
        );
      })}

      <span aria-hidden className="mx-1 h-4 w-px bg-border" />

      {PAGE_LINKS.map(({ to, key }) => (
        <Link
          key={to}
          to={to}
          aria-current={isActive(to) ? 'page' : undefined}
          className={cn(navItem(isActive(to)), 'max-md:hidden')}
        >
          {nav[key]}
        </Link>
      ))}

      <button
        type="button"
        aria-expanded={open}
        aria-controls="page-menu"
        onClick={() => setOpen((value) => !value)}
        className={cn(navItem(pageActive || open), 'md:hidden')}
      >
        {open ? <X aria-hidden className="size-4" /> : <Menu aria-hidden className="size-4" />}
        <span className="max-[400px]:sr-only">{nav.more}</span>
      </button>

      {open && (
        <>
          <div aria-hidden className="fixed inset-0 z-40 md:hidden" onClick={() => setOpen(false)} />
          <div
            id="page-menu"
            className="sticker animate-in fade-in slide-in-from-top-1 absolute right-0 top-full z-50 mt-2 w-44 rounded-xl bg-card p-1.5 duration-150 md:hidden"
          >
            {PAGE_LINKS.map(({ to, key }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                aria-current={isActive(to) ? 'page' : undefined}
                className={cn(
                  'flex h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted',
                  isActive(to) && 'bg-muted',
                )}
              >
                {nav[key]}
              </Link>
            ))}
          </div>
        </>
      )}
    </nav>
  );
}

function ToolTabs({ section, pathname }: { section: Section; pathname: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const [menuOpen, setMenuOpen] = useState(false);
  const { nav, sections } = useMessages();
  const tools = useLocalizedTools(toolsIn(section));

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  // Keep the active tab visible on narrow screens.
  useEffect(() => {
    const active = scroller.current?.querySelector<HTMLElement>('[aria-current="page"]');
    active?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, section]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const nudge = (direction: 1 | -1) =>
    scroller.current?.scrollBy({ left: direction * scroller.current.clientWidth * 0.7, behavior: 'smooth' });

  return (
    <div data-section={section} className="relative border-t border-border/70">
      <div className="mx-auto flex w-full max-w-7xl items-center px-2 sm:px-4 lg:px-6">
        <div className="relative min-w-0 flex-1">
          <div ref={scroller} onScroll={measure} className="scrollbar-none overflow-x-auto">
            <nav aria-label={sections[section].title} className="flex min-w-max">
              {tools.map((tool) => {
                const active = pathname === tool.href;
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.id}
                    to={tool.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex h-11 items-center gap-2 px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground',
                      active && 'text-foreground',
                    )}
                  >
                    <Icon className={cn('size-4', active && 'text-primary')} />
                    {tool.shortTitle}
                    <span
                      aria-hidden
                      className={cn(
                        'absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary transition-opacity',
                        active ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                  </Link>
                );
              })}
            </nav>
          </div>
          <ScrollEdge side="left" visible={edges.left} onClick={() => nudge(-1)} />
          <ScrollEdge side="right" visible={edges.right} onClick={() => nudge(1)} />
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="true"
          onClick={() => setMenuOpen((open) => !open)}
          className={cn(
            'ml-1 flex h-8 shrink-0 items-center gap-1.5 rounded-lg border-2 border-ink px-2.5 text-[13px] font-semibold shadow-pop-sm transition-[transform,box-shadow,background-color] hover:-translate-y-px hover:shadow-pop active:translate-y-0.5 active:shadow-none',
            menuOpen ? 'bg-primary text-primary-foreground' : 'bg-card',
          )}
        >
          {menuOpen ? <X className="size-4" /> : <LayoutGrid className="size-4" />}
          <span className="max-sm:sr-only">{nav.allTools(tools.length)}</span>
        </button>
      </div>

      {menuOpen && (
        <>
          <div aria-hidden className="fixed inset-0 top-[6.5rem] z-40 bg-background/40 backdrop-blur-[2px]" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-x-0 top-full z-50 mx-auto w-full max-w-7xl px-2 pt-2 sm:px-4 lg:px-6">
            <div className="sticker animate-in fade-in slide-in-from-top-2 grid max-h-[70dvh] gap-1 overflow-y-auto rounded-2xl bg-card p-2 duration-200 sm:grid-cols-2 lg:grid-cols-4">
              {tools.map((tool, index) => {
                const active = pathname === tool.href;
                const Icon = tool.icon;
                return (
                  <Link
                    key={tool.id}
                    to={tool.href}
                    onClick={() => setMenuOpen(false)}
                    style={{ animationDelay: `${index * 18}ms` }}
                    className={cn(
                      'group flex animate-in fade-in slide-in-from-top-1 fill-mode-both items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-primary-soft',
                      active && 'bg-primary-soft',
                    )}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-primary-soft text-primary transition-transform group-hover:-rotate-12 group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{tool.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{tool.description}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Fade plus arrow at an edge of the tab row, shown only when there's more to scroll. */
function ScrollEdge({
  side,
  visible,
  onClick,
}: {
  side: 'left' | 'right';
  visible: boolean;
  onClick: () => void;
}) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-y-0 flex w-16 items-center transition-opacity duration-200',
        side === 'left'
          ? 'left-0 justify-start bg-gradient-to-r from-background via-background/90 to-transparent'
          : 'right-0 justify-end bg-gradient-to-l from-background via-background/90 to-transparent',
        visible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={onClick}
        className={cn(
          'flex size-7 items-center justify-center rounded-full border-2 border-ink bg-card shadow-pop-sm transition-transform hover:scale-110 active:scale-95',
          visible && 'pointer-events-auto',
        )}
      >
        <Icon className="size-4" />
      </button>
    </div>
  );
}
