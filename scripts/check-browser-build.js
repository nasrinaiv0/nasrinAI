import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = mkdtempSync(join(tmpdir(), 'nasrinai-browser-'));
try {
  execFileSync(process.execPath, [
    join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    '-p', join(root, 'tsconfig.browser.json'), '--outDir', output,
  ], { stdio: 'inherit' });

  const generated = readFileSync(join(output, 'theme.js'));
  const committed = readFileSync(join(root, 'public', 'theme.js'));
  if (!generated.equals(committed)) {
    console.error('public/theme.js is stale. Run npm run build:browser and commit the output.');
    process.exitCode = 1;
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}
