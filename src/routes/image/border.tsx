import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { BorderTool } from '@/features/image/tools/border-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('image-border');

export const Route = createFileRoute('/image/border')({
  head: () => toolHead(tool),
  component: () => (
    <ToolPage tool={tool}>
      <BorderTool />
    </ToolPage>
  ),
});
