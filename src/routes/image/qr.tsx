import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { QrTool } from '@/features/image/tools/qr-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('image-qr');

export const Route = createFileRoute('/image/qr')({
  head: () => toolHead(tool),
  component: () => (
    <ToolPage tool={tool}>
      <QrTool />
    </ToolPage>
  ),
});
