import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const siteId = process.argv[2];
const out = process.argv[3] && resolve(process.argv[3]);
if (!/^appgprj_[a-z0-9]+$/.test(siteId || '') || !out || out === root || root.startsWith(out + '/')) {
  throw new Error('Usage: node access/build-sites.mjs <site project ID> <output directory>');
}

const staticFiles = [
  'index.html', 'colo/index.html', 'neocloud/index.html', 'btm-power/index.html', 'projects/index.html',
  'projects/records.json', 'access/ui.css', 'access/ui.js', 'access/workspace.js', 'assets/research-history.json',
];
function assets(directory) {
  for (const entry of readdirSync(join(root, directory), { withFileTypes: true })) {
    const path = directory + '/' + entry.name;
    if (entry.isDirectory()) assets(path);
    if (entry.isFile() && /\.(?:css|js|svg|webp)$/.test(path)) staticFiles.push(path);
  }
}
assets('assets');

const files = {};
for (const name of staticFiles) files[name] = readFileSync(join(root, name)).toString('base64');
const moduleSource = name => readFileSync(join(root, 'access', name), 'utf8')
  .replace(/^import .+\n/gm, '').replace(/^export (?!default )/gm, '');
const template = moduleSource('views.mjs');
const sources = [
  moduleSource('config.mjs'), moduleSource('sql.mjs'),
  'const view = (() => {\n' + template + '\nreturn { login, setup, notice, account, admin };\n})();',
  moduleSource('routes.mjs'), moduleSource('d1-store.mjs'),
  'const files = ' + JSON.stringify(files) + ';',
  moduleSource('sites-worker.mjs'),
];

mkdirSync(join(out, 'server'), { recursive: true });
mkdirSync(join(out, '.openai'), { recursive: true });
mkdirSync(join(out, 'drizzle'), { recursive: true });
mkdirSync(join(out, 'server', 'migrations'), { recursive: true });
const manifest = { project_id: siteId, d1: { binding: 'DB' }, r2: null };
writeFileSync(join(out, '.openai', 'hosting.json'), JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(join(out, 'server', 'index.js'), sources.join('\n'));
const migration = join(root, 'access', 'migrations', '0000_access.sql');
copyFileSync(migration, join(out, 'drizzle', '0000_access.sql'));
copyFileSync(migration, join(out, 'server', 'migrations', '0000_access.sql'));
