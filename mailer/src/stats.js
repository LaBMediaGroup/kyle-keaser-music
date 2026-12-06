// Private stats for sweetbabemusic.com: what gets counted, and the page at /stats that shows it.
// Nothing about a visitor is stored: no cookies, no IPs, no names or emails. Just counts per day (KV binding STATS):
//   v:<day>             visits that day (one per browser per day; Bobby's and Kyle's phones and test robots are skipped by the site)
//   e:<event>:<day>     how many times something was done that day (EVENTS below, plus follow and booking)
//   b:<ISO time>        one booking request: only the occasion, solo/band and the date asked for (Kyle still gets the full email).
//                       No occasion, no lineup and no date (or a link in the note with no occasion) is marked as likely spam:
//                       Kyle still gets it, the page just leaves it out of the counts.
//   r:<hash>            a sender Kyle reported as spam (a hash of their email, not the address)
// Every count also sits in the key's metadata, so the page reads a whole prefix in one list call.
// The page is behind a password (secret STATS_PASSWORD, any user name); the browser asks once and can save it.

export const EVENTS = {
  shows: 'Opened Shows',
  clip: 'Played a live clip',
  song: 'Played the record',
  calendar: 'Added a show to a calendar',
  map: 'Opened a map',
  venue: 'Opened a venue card',
  occasion: 'Opened an occasion card',
  form: 'Started the booking form',
  booking: 'Sent a booking request (incl. spam)',
  follow: 'Signed up for show alerts',
  share: 'Shared a show',
  showlink: 'Came from a shared show link',
  qr: 'Came from the QR card',
};
const TZ = 'America/Detroit';
export const today = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: TZ });   // YYYY-MM-DD, Detroit time

async function bump(env, key) {
  const n = (parseInt(await env.STATS.get(key) || '0', 10) || 0) + 1;
  await env.STATS.put(key, String(n), { metadata: { n } });
  return n;
}
// counting must never break a booking or a sign-up: every write is best effort
export async function countVisit(env) { try { await bump(env, `v:${today()}`); } catch {} }
export async function countEvent(env, name) { try { if (EVENTS[name]) await bump(env, `e:${name}:${today()}`); } catch {} }
// Spam: a request is flagged (never dropped; Kyle still gets it) when its sender was reported before, or when it says
// nothing a real booking would (no occasion, lineup or date), or it carries a link with no occasion picked.
// Reported senders are kept only as a hash of their email (r:<hash>), so no address is stored.
export async function senderHash(email) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sb-sender:' + email.trim().toLowerCase())));
  return [...d].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
export async function spamCheck(env, f, hash) {
  try { if (await env.STATS.get('r:' + hash)) return 'Kyle marked this sender as spam before'; } catch {}
  if (!f.kind && !f.lineup && !f.date) return 'no occasion, lineup or date';
  if (/https?:\/\/|www\.|\.(com|net|org|io)\b/i.test(f.msg) && !f.kind) return 'a link in the note and no occasion';
  return '';
}
export async function logBooking(env, f, key, why) {
  try {
    const meta = { kind: f.kind.slice(0, 40), lineup: f.lineup.slice(0, 40), date: f.date, ...(why ? { spam: 1 } : {}) };
    await env.STATS.put(`b:${key}`, '1', { metadata: meta });
  } catch {}
  await countEvent(env, 'booking');
}
// Kyle's "Is this spam?" button: flags (or un-flags) that request in the stats and remembers (or forgets) the sender
export async function markSpam(env, key, hash, on) {
  const k = 'b:' + key, cur = await env.STATS.getWithMetadata(k);
  if (cur.value !== null) {
    const meta = { ...(cur.metadata || {}) };
    if (on) meta.spam = 1; else delete meta.spam;
    await env.STATS.put(k, '1', { metadata: meta });
  }
  if (on) await env.STATS.put('r:' + hash, '1'); else await env.STATS.delete('r:' + hash);
}

async function listAll(env, prefix) {
  const out = []; let cursor;
  do {
    const r = await env.STATS.list({ prefix, cursor });
    out.push(...r.keys); cursor = r.list_complete ? null : r.cursor;
  } while (cursor);
  return out;
}

// password check (HTTP Basic): constant-time compare of the password part only
function authorized(req, env) {
  const h = req.headers.get('Authorization') || '';
  if (!env.STATS_PASSWORD || !h.startsWith('Basic ')) return false;
  let pass = '';
  try { pass = atob(h.slice(6)).split(':').slice(1).join(':'); } catch { return false; }
  const a = new TextEncoder().encode(pass), b = new TextEncoder().encode(env.STATS_PASSWORD);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  return diff === 0;
}

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = (ymd, opt = { month: 'short', day: 'numeric' }) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd || '')) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-US', { ...opt, timeZone: 'UTC' });
};
const n0 = n => Number(n || 0).toLocaleString('en-US');

export async function statsPage(req, env) {
  if (!env.STATS_PASSWORD) return new Response('Stats password not set (wrangler secret put STATS_PASSWORD).', { status: 503 });
  if (!authorized(req, env)) return new Response('Password needed.', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Sweet Babe stats", charset="UTF-8"' } });

  const [visits, events, bookings, fans, sent, plays] = await Promise.all([
    listAll(env, 'v:'), listAll(env, 'e:'), listAll(env, 'b:'), listAll(env, 'fan:'), listAll(env, 'sent:'), env.STATS.get('plays'),
  ]);
  const byDay = Object.fromEntries(visits.map(k => [k.name.slice(2), k.metadata?.n || 0]));
  const ev = {};
  events.forEach(k => { const [, name, day] = k.name.split(':'); (ev[name] ||= {})[day] = k.metadata?.n || 0; });

  // the last 30 days, oldest first
  const now = new Date(), days = [];
  for (let i = 29; i >= 0; i--) days.push(today(new Date(now.getTime() - i * 864e5)));
  const sum = (map, n) => days.slice(-n).reduce((t, d) => t + (map?.[d] || 0), 0);
  const firstDay = Object.keys(byDay).sort()[0];
  const max = Math.max(1, ...days.map(d => byDay[d] || 0));

  // 30 bars: today in yellow, the rest in a quiet cream; each bar says its day and count on hover or tap
  const W = 330, H = 120, gap = 2, bw = (W - gap * 29) / 30;
  const bars = days.map((d, i) => {
    const v = byDay[d] || 0, h = v ? Math.max(4, (v / max) * (H - 6)) : 0, x = i * (bw + gap);
    const label = `${nice(d, { weekday: 'short', month: 'short', day: 'numeric' })}: ${v} visit${v === 1 ? '' : 's'}`;
    return `<g class="bar${i === 29 ? ' now' : ''}" tabindex="0" aria-label="${esc(label)}"><title>${esc(label)}</title>`
      + `<rect class="hit" x="${x - gap / 2}" y="0" width="${bw + gap}" height="${H}"/>`
      + (h ? `<path d="M${x},${H} v${-(h - 3)} q0,-3 3,-3 h${bw - 6} q3,0 3,3 v${h - 3} z"/>` : `<rect class="zero" x="${x}" y="${H - 1}" width="${bw}" height="1"/>`)
      + `</g>`;
  }).join('');

  const rows = Object.entries(EVENTS).map(([k, label]) =>
    `<tr><th scope="row">${esc(label)}</th><td>${n0(sum(ev[k], 7))}</td><td>${n0(sum(ev[k], 30))}</td><td>${n0(Object.values(ev[k] || {}).reduce((a, b) => a + b, 0))}</td></tr>`).join('');

  const real = bookings.filter(k => !k.metadata?.spam), spamN = bookings.length - real.length;
  const since30 = new Date(now.getTime() - 30 * 864e5).toISOString();
  const recent = bookings.slice(-25).reverse().map(k => {
    const m = k.metadata || {}, got = new Date(k.name.slice(2));
    const when = got.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: TZ }) + ', ' + got.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
    return `<li${m.spam ? ' class="spam"' : ''}><span class="got">${esc(when)}${m.spam ? ' · looks like spam' : ''}</span><b>${esc(m.kind || 'Booking request')}</b><small>${[m.lineup, m.date ? 'for ' + nice(m.date, { month: 'short', day: 'numeric', year: 'numeric' }) : ''].filter(Boolean).map(esc).join(' · ')}</small></li>`;
  }).join('');
  const b30 = real.filter(k => k.name.slice(2) >= since30).length;

  const alerts = sent.map(k => { const [, d, venue] = k.name.split(':'); return `<li><b>${esc(nice(d, { month: 'short', day: 'numeric', year: 'numeric' }))}</b><small>${esc(venue.replace(/-/g, ' '))}</small></li>`; }).join('');
  const updated = now.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: TZ });

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#0b0a08">
<title>Sweet Babe · Stats</title>
<style>
:root{--ink:#0b0a08;--ink2:#15130f;--paper:#f2eedf;--muted:#a49f90;--line:rgba(242,238,223,.1);--sun:#DED63D}
*{box-sizing:border-box;margin:0}
body{background:var(--ink);color:var(--paper);font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:max(28px,env(safe-area-inset-top)) 20px 60px;-webkit-text-size-adjust:100%}
main{max-width:560px;margin:0 auto}
h1{font:600 28px/1.1 inherit;letter-spacing:-.02em}
.up{color:var(--muted);font-size:14px;margin-top:6px}
section{margin-top:36px}
h2{font-size:17px;font-weight:600;margin-bottom:14px}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.tile{background:var(--ink2);border:1px solid var(--line);border-radius:14px;padding:14px 14px 12px}
.tile small{display:block;color:var(--muted);font-size:13px}
.tile b{display:block;font-size:30px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin-top:2px}
.chart{margin-top:12px;background:var(--ink2);border:1px solid var(--line);border-radius:14px;padding:16px 14px 10px}
.chart svg{display:block;width:100%;height:auto;overflow:visible}
.bar path{fill:rgba(242,238,223,.38)}.bar.now path{fill:var(--sun)}
.bar .hit{fill:transparent}.bar .zero{fill:rgba(242,238,223,.14)}
.bar:hover path,.bar:focus path{fill:rgba(242,238,223,.7)}.bar.now:hover path{fill:var(--sun)}
.bar:focus{outline:none}
.axis{display:flex;justify-content:space-between;color:var(--muted);font-size:12px;margin-top:6px;font-variant-numeric:tabular-nums}
.tip{min-height:20px;color:var(--paper);font-size:14px;margin-top:6px;font-variant-numeric:tabular-nums}
.note{color:var(--muted);font-size:14px;margin-top:10px}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{padding:10px 0;border-bottom:1px solid var(--line);text-align:right;font-variant-numeric:tabular-nums}
th[scope=row]{text-align:left;font-weight:400}
thead th{color:var(--muted);font-size:13px;font-weight:500;padding-top:0}
td{width:58px}
ul{list-style:none;padding:0}
li{padding:12px 0;border-bottom:1px solid var(--line);display:grid;gap:2px}
li .got{color:var(--muted);font-size:13px}
li small{color:var(--muted);font-size:14px}
li.spam{opacity:.5}
.empty{color:var(--muted);font-size:15px;background:var(--ink2);border:1px solid var(--line);border-radius:14px;padding:16px}
</style></head><body><main>
<h1>Sweet Babe stats</h1>
<p class="up">Updated ${esc(updated)}</p>

<section aria-labelledby="hv">
<h2 id="hv">Visits</h2>
<div class="tiles">
<div class="tile"><small>Today</small><b>${n0(byDay[days[29]])}</b></div>
<div class="tile"><small>7 days</small><b>${n0(sum(byDay, 7))}</b></div>
<div class="tile"><small>30 days</small><b>${n0(sum(byDay, 30))}</b></div>
</div>
<div class="chart">
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visits per day, last 30 days">${bars}</svg>
<div class="axis"><span>${esc(nice(days[0]))}</span><span>Today</span></div>
<p class="tip" id="tip" aria-live="polite">Tap a day to see its count</p>
</div>
<p class="note">One visit per phone or computer per day. Your and Kyle's devices, once switched off with sweetbabemusic.com/?notme, aren't counted, and neither are test robots. ${firstDay ? `Daily counts since ${esc(nice(firstDay, { month: 'short', day: 'numeric', year: 'numeric' }))}.` : 'Daily counts start with the next visit.'} The footer's all-time number (everyone since launch): ${n0(plays)}.</p>
</section>

<section aria-labelledby="hb">
<h2 id="hb">Booking requests</h2>
<div class="tiles" style="grid-template-columns:1fr 1fr">
<div class="tile"><small>30 days</small><b>${n0(b30)}</b></div>
<div class="tile"><small>All time</small><b>${n0(real.length)}</b></div>
</div>
${spamN ? `<p class="note">Plus ${spamN} that look${spamN === 1 ? 's' : ''} like spam or that Kyle marked as spam, not counted.</p>` : ''}
${recent ? `<ul style="margin-top:8px">${recent}</ul>` : `<p class="empty" style="margin-top:8px">No booking requests saved yet. Kyle still gets every one by email; saving them here started with this page.</p>`}
</section>

<section aria-labelledby="hd">
<h2 id="hd">What visitors did</h2>
<table><thead><tr><th scope="col" style="text-align:left">Action</th><th scope="col">7 days</th><th scope="col">30 days</th><th scope="col">All</th></tr></thead><tbody>${rows}</tbody></table>
</section>

<section aria-labelledby="ha">
<h2 id="ha">Show alerts</h2>
<p>${n0(fans.length)} ${fans.length === 1 ? 'person is' : 'people are'} on the list.</p>
${alerts ? `<ul style="margin-top:8px">${alerts}</ul>` : ''}
</section>
</main>
<script>
const tip = document.getElementById('tip');
document.querySelectorAll('.bar').forEach(b => {
  const show = () => { tip.textContent = b.getAttribute('aria-label'); };
  b.addEventListener('pointerenter', show); b.addEventListener('click', show); b.addEventListener('focus', show);
});
</script>
</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' } });
}
