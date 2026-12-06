// Fails when the entry JS or CSS grows past its gzip budget.
// Run after `pnpm build`. Budgets sit ~10% above the sizes measured at the time
// they were set (entry JS 113,149 B, CSS 16,909 B gzipped); raise them on purpose,
// in the same PR that adds the weight, not to make CI pass.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = path.resolve('.output/public/assets');

const budgets = [
  { label: 'entry JS', pattern: /^index-[\w-]+\.js$/, maxBytes: 125_000 },
  { label: 'CSS', pattern: /^app-[\w-]+\.css$/, maxBytes: 18_600 },
];

let files;
try {
  files = readdirSync(dir);
} catch {
  console.error(`No build output at ${dir}. Run \`pnpm build\` first.`);
  process.exit(1);
}

let failed = false;
for (const { label, pattern, maxBytes } of budgets) {
  const matches = files.filter((f) => pattern.test(f));
  if (matches.length !== 1) {
    console.error(`${label}: expected exactly one asset matching ${pattern}, found ${matches.length}`);
    failed = true;
    continue;
  }
  const size = gzipSync(readFileSync(path.join(dir, matches[0])), { level: 9 }).length;
  const ok = size <= maxBytes;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label} (${matches[0]}): ${size} B gzip, budget ${maxBytes} B`);
  if (!ok) failed = true;
}
process.exit(failed ? 1 : 0);
