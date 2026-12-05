import { createFileRoute } from '@tanstack/react-router';

import { PdfToolPage } from '@/features/pdf/pdf-tool-page';
import { CompressTool } from '@/features/pdf/tools/compress-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('pdf-compress');

export const Route = createFileRoute('/pdf/compress')({
  head: ({ match }) => toolHead(tool, match.context.locale),
  component: () => (
    <PdfToolPage tool={tool}>
      <CompressTool />
    </PdfToolPage>
  ),
});
