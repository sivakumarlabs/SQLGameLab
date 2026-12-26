// Draws the link-preview images in public/share/ (1200 x 630 PNG, the size Open Graph and X
// expect) with headless Chrome or Edge. Run it by hand after changing a card's text or the brand:
//   node scripts/make-share-images.mjs
// The PNGs are committed, so the build needs no browser and no image library. Set CHROME to the
// browser's path if it is not found.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const web = fileURLToPath(new URL('..', import.meta.url));
const out = join(web, 'public', 'share');

/** One card per section; `default` is for every other page. Keep in step with page-meta.ts. */
const CARDS = {
  default: {
    kicker: 'Free, open source, no sign-up',
    title: 'Learn SQL by playing',
    text: 'Story games, drills, quizzes and a schema playground on real PostgreSQL, in your browser.',
  },
  play: {
    kicker: 'Story',
    title: 'Solve a mystery with SQL',
    text: 'One SQL idea per level. Real PostgreSQL in your browser.',
  },
  practice: {
    kicker: 'Practice',
    title: 'SQL drills by topic',
    text: 'From SELECT to window functions, with row-by-row feedback on every answer.',
  },
  quiz: {
    kicker: 'Quiz',
    title: 'Test your SQL',
    text: 'Predict the output, spot the bug and put the clauses in order.',
  },
  daily: {
    kicker: 'Daily challenge',
    title: 'One SQL puzzle a day',
    text: 'A new puzzle every day. Keep your streak and share your result.',
  },
  playground: {
    kicker: 'Schema playground',
    title: 'Design tables, then query them',
    text: 'Draw relationships, get the SQL and run queries on your own schema.',
  },
  tools: {
    kicker: 'Free SQL tools',
    title: 'SQL tools that stay private',
    text: 'Format, check and run SQL, or query CSV and Excel files. Nothing is uploaded.',
  },
};

const font = (pkg, file) =>
  pathToFileURL(join(web, 'node_modules', '@fontsource', pkg, 'files', file)).href;

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const page = ({ kicker, title, text }) => `<!doctype html>
<meta charset="utf-8">
<style>
  @font-face { font-family: Display; font-weight: 800;
    src: url(${font('bricolage-grotesque', 'bricolage-grotesque-latin-800-normal.woff2')}); }
  @font-face { font-family: Sans; font-weight: 400;
    src: url(${font('atkinson-hyperlegible-next', 'atkinson-hyperlegible-next-latin-400-normal.woff2')}); }
  @font-face { font-family: Sans; font-weight: 700;
    src: url(${font('atkinson-hyperlegible-next', 'atkinson-hyperlegible-next-latin-700-normal.woff2')}); }
  * { margin: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body {
    font-family: Sans; color: #18213f; background-color: #f5f7fb;
    background-image: linear-gradient(#dde4f0 1px, transparent 1px),
      linear-gradient(90deg, #dde4f0 1px, transparent 1px);
    background-size: 30px 30px; padding: 60px 80px; position: relative;
  }
  .brand { display: flex; align-items: center; gap: 16px; font-family: Display; font-size: 34px; }
  .kicker { margin-top: 48px; display: inline-block; background: #ffe066; padding: 6px 16px;
    border-radius: 8px; font-weight: 700; font-size: 28px; }
  h1 { margin-top: 20px; font-family: Display; font-size: 80px; line-height: 1.02;
    letter-spacing: -1.5px; max-width: 690px; }
  p { margin-top: 18px; font-size: 30px; line-height: 1.35; color: #333d62; max-width: 700px; }
  .url { position: absolute; left: 80px; bottom: 40px; font-weight: 700; font-size: 26px;
    color: #2f4fd8; }
  .table { position: absolute; right: 80px; top: 170px; display: grid;
    grid-template-columns: repeat(3, 76px); gap: 12px; padding: 22px; background: #18213f;
    border-radius: 22px; transform: rotate(4deg); }
  .table i { height: 40px; border-radius: 6px; background: #5f6b91; }
  .table i.head { background: #7ea6ff; }
  .table i.hit { background: #ffe066; }
</style>
<div class="brand">
  <svg width="56" height="56" viewBox="0 0 28 28"><rect x="1" y="1" width="26" height="26" rx="5" fill="#18213F"/><rect x="5" y="5" width="18" height="4" rx="1" fill="#7EA6FF"/><rect x="5" y="12" width="8" height="4" rx="1" fill="#5F6B91"/><rect x="15" y="12" width="8" height="4" rx="1" fill="#FFE066"/><rect x="5" y="19" width="8" height="4" rx="1" fill="#5F6B91"/><rect x="15" y="19" width="8" height="4" rx="1" fill="#5F6B91"/></svg>
  SQLGameLab
</div>
<div class="kicker">${escape(kicker)}</div>
<h1>${escape(title)}</h1>
<p>${escape(text)}</p>
<div class="url">sqlgamelab.com</div>
<div class="table">
  <i class="head"></i><i class="head"></i><i class="head"></i>
  <i></i><i></i><i></i>
  <i></i><i class="hit"></i><i></i>
  <i></i><i></i><i></i>
  <i></i><i></i><i></i>
</div>
`;

const browser = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!browser) throw new Error('Chrome or Edge not found. Set CHROME to its path.');

mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'share-images-'));
try {
  for (const [name, card] of Object.entries(CARDS)) {
    const html = join(temp, `${name}.html`);
    writeFileSync(html, page(card));
    execFileSync(browser, [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1200,630',
      `--user-data-dir=${join(temp, 'profile')}`,
      '--virtual-time-budget=2000',
      `--screenshot=${join(out, `${name}.png`)}`,
      pathToFileURL(html).href,
    ]);
    console.log(`Saved share/${name}.png`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
