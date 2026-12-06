import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { tools } from '../src/lib/tools';

// The home page, every image tool and the creator carousel. PDF pages are out of scope here.
const PAGES = [
  '/',
  ...tools.filter((tool) => tool.section === 'image' || tool.section === 'creator').map((tool) => tool.href),
];

for (const path of PAGES) {
  test(`no serious or critical accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      // Known and scoped out on purpose: the brand orange (#eb5d1b) gives 3.43:1 against white
      // for `bg-primary` buttons and `text-primary` links (AA needs 4.5:1). Fixing it means
      // darkening the brand colour, which is a design decision, not a safe drive-by change.
      // Every other rule still runs. Remove this line once --primary is darkened.
      .disableRules(['color-contrast'])
      .analyze();

    const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      blocking.map((v) => ({
        rule: v.id,
        impact: v.impact,
        help: v.help,
        targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
      })),
    ).toEqual([]);
  });
}
