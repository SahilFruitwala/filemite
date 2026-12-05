import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { OcrTool } from '@/features/image/tools/ocr-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('image-ocr');

export const Route = createFileRoute('/image/ocr')({
  head: () => toolHead(tool),
  component: () => (
    <ToolPage tool={tool}>
      <OcrTool />
    </ToolPage>
  ),
});
