// Each public, upcoming show gets its own link for sharing: sweetbabemusic.com/shows/<date>.
// Texted or posted, it previews with that show's card (flyer, date, venue); tapped, it opens the site with that show's
// details up. Run after adding a show to SHOWS in index.html (everything comes from SHOWS + ROOMS):
//
//   node tools/show-pages.mjs
//
// Writes shows/<date>.html and assets/shows/<date>.jpg (from tools/show-card.html). Old show pages stay, so links people
// already shared keep working; they just open the Shows panel once the show is over.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://sweetbabemusic.com';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// pull a JS literal (const NAME = [...] or {...}) out of index.html and evaluate it (same as announce.mjs)
const html = readFileSync(join(root, 'index.html'), 'utf8');
function literal(name, open, close) {
  const start = html.indexOf(`const ${name} = ${open}`);
  if (start < 0) throw new Error(`${name} not found in index.html`);
  let i = html.indexOf(open, start), depth = 0, q = null;
  for (; i < html.length; i++) {
    const c = html[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '/' && html[i + 1] === '/') i = html.indexOf('\n', i);
    else if (c === open) depth++;
    else if (c === close && --depth === 0) break;
  }
  return new Function(`return ${html.slice(html.indexOf(open, start), i + 1)}`)();
}
const SHOWS = literal('SHOWS', '[', ']'), ROOMS = literal('ROOMS', '{', '}');

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Detroit' });
const shows = SHOWS.filter(s => s.public === true && s.date >= today);
if (!shows.length) { console.log('No public, upcoming shows.'); process.exit(0); }

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = s => { const [y, m, d] = s.date.split('-').map(Number); return new Date(y, m - 1, d); };
mkdirSync(join(root, 'shows'), { recursive: true });
mkdirSync(join(root, 'assets', 'shows'), { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), 'sb-show-'));

for (const s of shows) {
  const r = ROOMS[s.room] || {};
  const d = day(s);
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' }), mdy = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const place = r.where ? r.where.replace(/\s*\([^)]*\)/g, '').split(',').pop().trim() : s.city || '';
  const who = s.act === 'band' ? 'Sweet Babe, the full band' : s.act === 'solo' ? 'Kyle Keaser, voice & guitar' : 'Kyle Keaser & Sweet Babe';
  const act = s.act === 'band' ? 'Sweet Babe' : 'Kyle Keaser';

  // the preview picture
  const card = pathToFileURL(join(root, 'tools', 'show-card.html')).href + '?' + new URLSearchParams({
    flyer: s.flyer || 'assets/share.jpg', day: weekday, date: mdy, time: s.time || '', venue: s.venue, place, who });
  const png = join(scratch, `${s.date}.png`), jpg = join(root, 'assets', 'shows', `${s.date}.jpg`);
  execFileSync(CHROME, ['--headless', '--hide-scrollbars', '--window-size=1200,630', '--virtual-time-budget=6000',
    `--user-data-dir=${join(scratch, 'chrome')}`, `--screenshot=${png}`, card], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86', png, '--out', jpg], { stdio: 'ignore' });

  // the page: link-preview tags for whoever reads them, then straight on to the site with this show open
  const title = `${act} live at ${s.venue} · ${weekday.slice(0, 3)}, ${mdy}`;
  const desc = `${weekday}, ${mdy}${s.time ? ', ' + s.time : ''} at ${s.venue}${r.where ? ', ' + r.where.replace(/\s*\([^)]*\)/g, '') : place ? ', ' + place : ''}. ${who}.`;
  const go = `/?show=${s.date}#shows`;
  const page = `<!DOCTYPE html>
<!-- Made by tools/show-pages.mjs from SHOWS in index.html. Don't edit by hand: change the show and run it again. -->
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" content="#0b0a08">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Sweet Babe">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/shows/${s.date}">
<meta property="og:image" content="${SITE}/assets/shows/${s.date}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(`Show flyer: ${act} at ${s.venue}, ${weekday}, ${mdy}`)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/icon.png">
<script>location.replace(${JSON.stringify(go)});</script>
</head>
<body style="margin:0;background:#0b0a08;color:#f2eedf;font:17px/1.5 -apple-system,'Segoe UI',sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center;padding:24px">
<div><img src="/assets/shows/${s.date}.jpg" alt="" style="width:min(100%,600px);border-radius:12px">
<p style="margin:18px 0 6px">${esc(desc)}</p>
<a href="${go}" style="color:#DED63D">See it on sweetbabemusic.com</a></div>
</body></html>
`;
  writeFileSync(join(root, 'shows', `${s.date}.html`), page);
  console.log(`shows/${s.date}.html  ·  assets/shows/${s.date}.jpg  ·  ${title}`);
}
rmSync(scratch, { recursive: true, force: true });
