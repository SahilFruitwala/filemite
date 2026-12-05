import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { MemeTool } from '@/features/image/tools/meme-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('image-meme');

export const Route = createFileRoute('/image/meme')({
  head: () => toolHead(tool),
  component: () => (
    <ToolPage tool={tool}>
      <MemeTool />
    </ToolPage>
  ),
});
