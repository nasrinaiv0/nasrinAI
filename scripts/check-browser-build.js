import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = mkdtempSync(join(tmpdir(), 'nasrinai-browser-'));
try {
  execFileSync(process.execPath, [
    join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    '-p', join(root, 'tsconfig.browser.json'), '--outDir', output,
  ], { stdio: 'inherit' });

  for (const entry of readdirSync(output, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
    const generatedPath = join(entry.parentPath, entry.name);
    const asset = join('public', relative(output, generatedPath));
    const generated = readFileSync(generatedPath);
    const committedPath = join(root, asset);
    if (!existsSync(committedPath) || !generated.equals(readFileSync(committedPath))) {
      console.error(`${asset} is missing or stale. Run npm run build:browser and commit the output.`);
      process.exitCode = 1;
    }
  }
} finally {
  rmSync(output, { recursive: true, force: true });
}
