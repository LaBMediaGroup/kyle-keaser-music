// Show alert for one show, in the standard Sweet Babe email (mailer/src/email.js → renderShowAlert).
// Everything comes from the site itself: the show from SHOWS in index.html, and the venue's address, map and
// website from its ROOMS entry, so every alert has the same layout and nothing is typed by hand.
//
//   node tools/announce.mjs 2026-12-12            dry run: sends nothing; prints who it would reach and saves a preview
//   node tools/announce.mjs 2026-12-12 --send     sends it to everyone on the list (only after Bobby has OK'd the preview)
//
// The secret comes from ANNOUNCE_SECRET, or from the macOS Keychain item "sweet-babe-ANNOUNCE_SECRET".
// The mailer refuses a show that isn't public, has passed, or was already announced.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAILER = 'https://sweet-babe-mailer.robertbaldwin3d.workers.dev';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [date, flag] = process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) { console.error('Usage: node tools/announce.mjs YYYY-MM-DD [--send]'); process.exit(1); }
const send = flag === '--send';

// pull a JS literal (const NAME = [...] or {...}) out of index.html and evaluate it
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

const s = SHOWS.find(x => x.date === date);
if (!s) { console.error(`No show on ${date} in SHOWS.`); process.exit(1); }
const r = ROOMS[s.room] || {};
const town = r.where ? r.where.split(',').pop().trim() : '';
const show = {
  public: s.public === true, date: s.date, time: s.time || '', start: s.start || '', end: s.end || '',
  venue: s.venue, city: town || s.city || '', act: s.act || '', map: r.map || '', site: r.site || '', flyer: s.flyer || '',
};

let secret = process.env.ANNOUNCE_SECRET;
if (!secret) {
  try { secret = execFileSync('security', ['find-generic-password', '-a', 'sweet-babe-mailer', '-s', 'sweet-babe-ANNOUNCE_SECRET', '-w'], { encoding: 'utf8' }).trim(); }
  catch { console.error('No ANNOUNCE_SECRET (env or Keychain).'); process.exit(1); }
}

const res = await fetch(`${MAILER}/announce`, {
  method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ dryRun: !send, show }),
});
const out = await res.json().catch(() => ({}));
if (!send && out.html) {
  const file = join(tmpdir(), `sweet-babe-alert-${date}.html`);
  writeFileSync(file, out.html);
  console.log(`Preview: ${file}`);
}
delete out.html; delete out.text;
console.log(res.status, JSON.stringify(out, null, 2));
if (!res.ok) process.exit(1);
