// After `vite build`: write dist/sw.js with the list of every built file, so the game works offline.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(relative(dist, p).split('\\').join('/'));
  }
})(dist);

const list = files.filter((f) => !['sw.js', 'sw.template.js'].includes(f) && !f.endsWith('.map') && !/^voices\/\d+\.bin$/.test(f));      // the voices are many megabytes: each file is kept when it was heard once
const hash = createHash('sha256');
for (const f of list.sort()) hash.update(f).update(readFileSync(join(dist, f)));
const version = hash.digest('hex').slice(0, 12);

const tpl = readFileSync(join(dist, 'sw.template.js'), 'utf8');
const urls = ['./', ...list.map((f) => './' + f)];
writeFileSync(join(dist, 'sw.js'), tpl.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(urls, null, 2)));
rmSync(join(dist, 'sw.template.js'));
console.log(`sw.js: ${urls.length} files precached, version ${version}`);
