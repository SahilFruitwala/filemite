import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';

import { capture } from '@/lib/capture';
import { handOff, materialize, type Handable } from '@/lib/handoff';
import { nextToolLabel, nextTools } from '@/lib/next-tools';
import type { Tool, ToolId } from '@/lib/tools';
import { cn } from '@/lib/utils';

function resolve(files: Handable[] | (() => Handable[])) {
  return typeof files === 'function' ? files() : files;
}

/**
 * After a result: send the file to another tool in memory, so there's nothing
 * to download and re-upload.
 */
export function NextTools({
  from,
  files,
  className,
}: {
  from: ToolId;
  files: Handable[] | (() => Handable[]);
  className?: string;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const resolved = resolve(files);
  const { primary, more } = nextTools(resolved, from);
  if (!primary.length) return null;

  const chain = (tool: Tool, event: React.MouseEvent) => {
    // Ctrl/Cmd/Shift/Alt-click or a non-primary button opens another tab or
    // window; the files must not wait here for an unrelated page to claim them.
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const payload = materialize(resolve(files));
    handOff(payload, from, tool.href);
    capture('tool_chained', { from, to: tool.id, file_count: payload.length });
  };

  return (
    <div className={cn('mt-5 border-t border-border pt-4', className)}>
      <p className="eyebrow">Next</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        No re-upload — the file stays in this tab.
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {primary.map((tool) => (
          <li key={tool.id}>
            <ChainChip tool={tool} onChain={chain} />
          </li>
        ))}
      </ul>
      {more.length > 0 && (
        <div className="mt-2">
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((value) => !value)}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            More tools
            <ChevronDown className={cn('size-3.5 transition-transform', moreOpen && 'rotate-180')} />
          </button>
          {moreOpen && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {more.map((tool) => (
                <li key={tool.id}>
                  <ChainChip tool={tool} onChain={chain} compact />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function ChainChip({
  tool,
  onChain,
  compact,
}: {
  tool: Tool;
  onChain: (tool: Tool, event: React.MouseEvent) => void;
  compact?: boolean;
}) {
  const label = nextToolLabel(tool);
  const Icon = tool.icon;
  return (
    <Link
      to={tool.href}
      data-section={tool.section}
      aria-label={`Next: ${label}. The file stays in this tab.`}
      onClick={(event: React.MouseEvent) => onChain(tool, event)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border-2 border-ink bg-card font-medium whitespace-nowrap shadow-pop-sm transition-[transform,box-shadow,background-color] hover:-translate-x-px hover:-translate-y-px hover:bg-muted hover:shadow-pop active:translate-x-0.5 active:translate-y-0.5 active:shadow-none',
        compact ? 'h-8 px-2.5 text-xs' : 'h-9 px-2.5 text-[13px]',
      )}
    >
      <Icon className={cn('shrink-0 text-primary', compact ? 'size-3.5' : 'size-4')} />
      <span>{label}</span>
    </Link>
  );
}
