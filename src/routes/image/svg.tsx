import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { SvgTool } from '@/features/image/tools/svg-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('image-svg');

export const Route = createFileRoute('/image/svg')({
  head: () => toolHead(tool),
  component: () => (
    <ToolPage tool={tool}>
      <SvgTool />
    </ToolPage>
  ),
});
