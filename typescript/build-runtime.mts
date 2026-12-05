import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const sourceRoot = resolve(root, 'typescript/runtime');
const extensions = new Map([['.ts', '.js'], ['.mts', '.mjs'], ['.cts', '.cjs']]);
const runtimeExtensions = new Set(extensions.values());
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--check')) {
  throw new Error('Usage: node --experimental-strip-types typescript/build-runtime.mts [--check]');
}
const check = args[0] === '--check';

function directoryFiles(directory: string): string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

const browserSource = resolve(root, 'browser');
const browserOutputs = new Set(directoryFiles(browserSource)
  .filter((path) => extname(path) === '.ts')
  .map((path) => join('public', relative(browserSource, path).replace(/\.ts$/, '.js'))));
const outputs = new Set<string>();
const stale: string[] = [];
for (const path of directoryFiles(sourceRoot).sort()) {
  const extension = extname(path);
  const runtimeExtension = extensions.get(extension);
  if (!runtimeExtension || /\.d\.[cm]?ts$/.test(path)) continue;
  const output = relative(sourceRoot, path).slice(0, -extension.length) + runtimeExtension;
  if (browserOutputs.has(output)) throw new Error(`Duplicate TypeScript source for ${output}`);
  outputs.add(output);
  const text = readFileSync(path, 'utf8');
  let generated: string;
  try {
    // Strip mode keeps existing JS formatting, module specifiers, and line numbers.
    generated = stripTypeScriptTypes(text, { mode: 'strip' });
    if (text !== generated) {
      const originalLines = text.split('\n');
      generated = generated.split('\n').map((line, index) =>
        line === originalLines[index] ? line : line.trimEnd()).join('\n');
    }
  } catch (error) {
    throw new Error(`Cannot emit ${relative(root, path)}`, { cause: error });
  }
  const target = resolve(root, output);
  if (check) {
    let compiled: string | undefined;
    try { compiled = readFileSync(target, 'utf8'); } catch {}
    if (compiled !== generated) stale.push(output);
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, generated);
  }
}

const runtimeFiles = ['api', 'public', 'scripts', 'src', 'test'].flatMap((directory) =>
  directoryFiles(resolve(root, directory)).filter((path) => runtimeExtensions.has(extname(path)))
    .map((path) => relative(root, path)));
runtimeFiles.push('server.js');
const unsourced = runtimeFiles.filter((path) => !outputs.has(path) && !browserOutputs.has(path)).sort();
if (stale.length || unsourced.length) {
  for (const path of stale) console.error(`Stale generated runtime: ${path}`);
  for (const path of unsourced) console.error(`Missing TypeScript source: ${path}`);
  process.exitCode = 1;
} else {
  console.log(`${outputs.size} TypeScript runtime artifacts ${check ? 'verified' : 'generated'}.`);
}
