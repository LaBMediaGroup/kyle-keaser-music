// Heads-up to Kyle that a booking request he already got was spam (mailer/src/email.js → renderSpamNotice).
//
//   node tools/spam-notice.mjs "Marcel Dupuis" "a free listing in a Tourist catalog"          dry run: saves a preview, sends nothing
//   node tools/spam-notice.mjs "Marcel Dupuis" "a free listing in a Tourist catalog" --send   sends it to Kyle (only after Bobby OKs the preview)
//
// The secret comes from ANNOUNCE_SECRET, or from the macOS Keychain item "sweet-babe-ANNOUNCE_SECRET".
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const MAILER = 'https://sweet-babe-mailer.robertbaldwin3d.workers.dev';
const args = process.argv.slice(2), send = args.includes('--send');
const [from = '', about = ''] = args.filter(a => a !== '--send');

let secret = process.env.ANNOUNCE_SECRET;
if (!secret) {
  try { secret = execFileSync('security', ['find-generic-password', '-a', 'sweet-babe-mailer', '-s', 'sweet-babe-ANNOUNCE_SECRET', '-w'], { encoding: 'utf8' }).trim(); }
  catch { console.error('No ANNOUNCE_SECRET (env or Keychain).'); process.exit(1); }
}
const res = await fetch(`${MAILER}/notice`, {
  method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ from, about, dryRun: !send }),
});
const out = await res.json().catch(() => ({}));
if (out.html) {
  const file = join(tmpdir(), 'sweet-babe-spam-notice.html');
  writeFileSync(file, out.html);
  console.log(`Preview: ${file}`);
}
delete out.html; delete out.text;
console.log(res.status, JSON.stringify(out, null, 2));
if (!res.ok) process.exit(1);
