import { readFile, access, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const root = new URL('./dist/', import.meta.url);
const files = await readdir(root);
for (const name of files.filter(file => /\.(js|mjs)$/.test(file))) {
  execFileSync(process.execPath, ['--check', join('dist', name)], { stdio:'inherit' });
}
for (const name of files.filter(file => /\.(html|js|mjs|css|webmanifest)$/.test(file))) {
  const source = await readFile(new URL(name, root), 'utf8');
  for (const [, path] of source.matchAll(/["'(](\/(?:assets\/[\w./-]+|[\w-]+\.(?:css|js|mjs|webmanifest)))["')]/g)) {
    await access(new URL(path.slice(1), root));
  }
}
console.log('Validated static production bundle in dist/.');
