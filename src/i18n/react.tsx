import { createContext, useContext, useMemo } from 'react';

import { DEFAULT_LOCALE, localePath, type Locale } from './config';
import { getMessages, localizeTool } from './index';
import { getUi } from './ui';
import type { Tool } from '@/lib/tools';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

/** UI strings for the active locale. */
export function useMessages() {
  return getMessages(useLocale());
}

/** Registry tools (or one tool) with text in the active locale. */
export function useLocalizedTools(list: Tool[]): Tool[] {
  const locale = useLocale();
  return useMemo(() => list.map((tool) => localizeTool(tool, locale)), [list, locale]);
}

/** Prefixes an internal path for the active locale — for plain `<a>` tags and hard navigations. */
export function useLocalePath() {
  const locale = useLocale();
  return (path: string) => localePath(path, locale);
}

/** One tool with its text in the active locale. */
export function useLocalizedTool(tool: Tool): Tool {
  const locale = useLocale();
  return useMemo(() => localizeTool(tool, locale), [tool, locale]);
}

/** Strings inside the tool workspaces (buttons, labels, hints) for the active locale. */
export function useUi() {
  return getUi(useLocale());
}
