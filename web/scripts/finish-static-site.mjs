// Runs after `ng build`: turns the saved pages into a complete static site by adding 404.html and
// sitemap.xml. Stops the build if a page was saved without the things search engines need.
import { globSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../dist/sqlgamelab/browser/', import.meta.url));

renameSync(join(site, 'not-found/index.html'), join(site, '404.html'));
rmSync(join(site, 'not-found'), { recursive: true });
// An empty shell for apps that draw pages in the browser. Every page here is saved, so drop it.
rmSync(join(site, 'index.csr.html'), { force: true });

const urls = globSync('**/index.html', { cwd: site }).map((file) => {
  const html = readFileSync(join(site, file), 'utf8');
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  const path = '/' + file.replaceAll('\\', '/').replace(/\/?index\.html$/, '');
  if (!canonical || new URL(canonical).pathname !== path || !/<h1[\s>]/.test(html)) {
    throw new Error(`${file} needs a heading and the canonical address ${path}.`);
  }
  return canonical;
});

writeFileSync(
  join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .sort()
  .map((url) => `  <url><loc>${url}</loc></url>`)
  .join('\n')}
</urlset>
`,
);
console.log(`Saved 404.html and a sitemap with ${urls.length} pages.`);
