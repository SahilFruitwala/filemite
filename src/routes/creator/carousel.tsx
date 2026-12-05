import { createFileRoute } from '@tanstack/react-router';

import { ToolPage } from '@/components/tool/tool-page';
import { CarouselTool } from '@/features/creator/tools/carousel-tool';
import { toolHead } from '@/lib/seo';
import { getTool } from '@/lib/tools';

const tool = getTool('creator-carousel');

export const Route = createFileRoute('/creator/carousel')({
  head: ({ match }) => toolHead(tool, match.context.locale),
  component: () => (
    <ToolPage tool={tool}>
      <CarouselTool />
    </ToolPage>
  ),
});
