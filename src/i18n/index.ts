import { DEFAULT_LOCALE, type Locale } from './config';
import { esTools } from './content/es';
import { en, type Messages } from './messages/en';
import { es } from './messages/es';
import type { Tool, ToolId } from '@/lib/tools';

export * from './config';

/** The registry fields a locale can override on a tool. */
export type ToolText = Pick<
  Tool,
  'title' | 'shortTitle' | 'description' | 'seoTitle' | 'seoDescription' | 'emptyTitle' | 'emptyDescription'
>;

const MESSAGES: Record<Locale, Messages> = { en, es };
const TOOL_TEXT: Partial<Record<Locale, Record<string, ToolText>>> = { es: esTools };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale] ?? MESSAGES[DEFAULT_LOCALE];
}

/** A tool with its text in `locale`; missing fields stay English. */
export function localizeTool(tool: Tool, locale: Locale): Tool {
  const text = TOOL_TEXT[locale]?.[tool.id satisfies ToolId];
  return text ? { ...tool, ...text } : tool;
}
