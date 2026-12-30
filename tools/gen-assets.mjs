/* Regenerates the byte sizes in js/assets.js between the GEN:BEGIN / GEN:END
   markers. Run it whenever any file under assets/ is added, removed or
   replaced — the loading screen's progress bar reads these numbers.
   Usage: npm run gen-assets */
import { readdirSync, statSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(join(dir, e.name)) : (e.name === '.DS_Store' ? [] : [join(dir, e.name)]));

/* the loader only tracks these: stems, gel lanes and the traced pngs */
const WANT = /^assets\/(audio\/.+\.m4a|gel\/.+\.webp|(let-[ui]|logo-[ui]|moth-(dark|light))\.png)$/;

const lines = walk(join(root, 'assets'))
  .map(p => p.slice(root.length + 1).replaceAll('\\', '/'))
  .filter(p => WANT.test(p))
  .sort()
  .map(p => `  add('${p}', ${statSync(join(root, p)).size});`)
  .join('\n');

const file = join(root, 'js', 'assets.js');
const src = readFileSync(file, 'utf8');
const out = src.replace(
  /(\/\* GEN:BEGIN[^\n]*\*\/\n)[\s\S]*?(\n  \/\* GEN:END \*\/)/,
  `$1${lines}$2`
);
if (out === src) { console.log('assets.js: nothing to change'); process.exit(0); }
if (!out.includes('GEN:END')) { console.error('markers not found in js/assets.js'); process.exit(1); }
writeFileSync(file, out);
console.log(`assets.js: wrote ${lines.split('\n').length} file sizes`);
