import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { UpscaleTool } from '@/features/image/tools/upscale-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('image-upscale');

export const Route = createFileRoute('/image/upscale')({
  head: () => toolHead(tool),
  component: () => (
    <ToolPage tool={tool}>
      <UpscaleTool />
    </ToolPage>
  ),
});
