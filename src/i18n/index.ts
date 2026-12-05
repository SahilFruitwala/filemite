import { DEFAULT_LOCALE, type Locale } from './config';
import { deTools } from './content/de';
import { esTools } from './content/es';
import { frTools } from './content/fr';
import { jaTools } from './content/ja';
import { zhTools } from './content/zh';
import { deGuides, deSiteFaqs } from './guides/de';
import { esGuides, esSiteFaqs } from './guides/es';
import { frGuides, frSiteFaqs } from './guides/fr';
import { jaGuides, jaSiteFaqs } from './guides/ja';
import { zhGuides, zhSiteFaqs } from './guides/zh';
import { de } from './messages/de';
import { en, type Messages } from './messages/en';
import { es } from './messages/es';
import { fr } from './messages/fr';
import { ja } from './messages/ja';
import { zh } from './messages/zh';
import { siteFaqs, toolContent, type Faq, type ToolContent } from '@/lib/tool-content';
import type { Tool, ToolId } from '@/lib/tools';

export * from './config';

/** The registry fields a locale can override on a tool. */
export type ToolText = Pick<
  Tool,
  'title' | 'shortTitle' | 'description' | 'seoTitle' | 'seoDescription' | 'emptyTitle' | 'emptyDescription'
>;

const MESSAGES: Record<Locale, Messages> = { en, es, de, fr, ja, zh };
/** Registry copy per translated locale; English is the registry itself. */
export const TOOL_TEXT: Record<Exclude<Locale, 'en'>, Record<string, ToolText>> = {
  es: esTools,
  de: deTools,
  fr: frTools,
  ja: jaTools,
  zh: zhTools,
};

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale] ?? MESSAGES[DEFAULT_LOCALE];
}

/** A tool with its text in `locale`; missing fields stay English. */
export function localizeTool(tool: Tool, locale: Locale): Tool {
  if (locale === 'en') return tool;
  const text = TOOL_TEXT[locale]?.[tool.id satisfies ToolId];
  return text ? { ...tool, ...text } : tool;
}

/** Guide copy (summary, steps, FAQs) per translated locale; missing entries fall back to English. */
const GUIDES: Partial<Record<Locale, { tools: Record<ToolId, ToolContent>; site: Faq[] }>> = {
  es: { tools: esGuides, site: esSiteFaqs },
  de: { tools: deGuides, site: deSiteFaqs },
  fr: { tools: frGuides, site: frSiteFaqs },
  ja: { tools: jaGuides, site: jaSiteFaqs },
  zh: { tools: zhGuides, site: zhSiteFaqs },
};

export function getToolContent(id: ToolId, locale: Locale): ToolContent {
  return GUIDES[locale]?.tools[id] ?? toolContent[id];
}

export function getSiteFaqs(locale: Locale): Faq[] {
  return GUIDES[locale]?.site ?? siteFaqs;
}
