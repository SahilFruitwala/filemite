import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { BackgroundTool } from '@/features/image/tools/background-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('image-background');

export const Route = createFileRoute('/image/background')({
  head: () => toolHead(tool),
  component: () => (
    <ToolPage tool={tool}>
      <BackgroundTool />
    </ToolPage>
  ),
});
