// Writes /third-party-licenses.txt into the built site. Angular lists the JavaScript packages it
// bundles; fonts and PostgreSQL itself reach the site another way, so they are added here.
// Runs after `ng build`, so the file is missing under `npm start`.
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').trim();

const fonts = globSync('node_modules/@fontsource/*/LICENSE', { cwd: root });
if (fonts.length === 0) throw new Error('No font licenses found. Run npm install first.');

const parts = [
  read('dist/sqlgamelab/3rdpartylicenses.txt'),
  `Package: PostgreSQL (inside PGlite)\nLicense: "PostgreSQL"\n\n${read('scripts/postgresql-license.txt')}`,
  ...fonts.map((path) => {
    const name = dirname(path).replaceAll('\\', '/').replace('node_modules/', '');
    return `Package: ${name}\nLicense: "OFL-1.1"\n\n${read(path)}`;
  }),
  `Package: tailwindcss\nLicense: "MIT"\n\n${read('node_modules/tailwindcss/LICENSE')}`,
];
const rule = '\n\n' + '-'.repeat(80) + '\n';
writeFileSync(
  new URL('dist/sqlgamelab/browser/third-party-licenses.txt', root),
  parts.join(rule) + '\n',
);
