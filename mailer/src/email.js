// The booking email Kyle receives. Table layout + inline styles so it holds up in Gmail, Apple Mail and Outlook.
// Colours match the site: ink #0b0a08, sun #DED63D, paper #f2eedf, muted #9e9885.

const INK = '#0b0a08', INK2 = '#15130f', INK3 = '#1c1914', SUN = '#DED63D', PAPER = '#f2eedf', MUTED = '#9e9885', LINE = '#2b2822';
const SERIF = `'Instrument Serif',Georgia,'Times New Roman',serif`;
const SANS = `'Bricolage Grotesque',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// '2026-12-12' → 'Saturday, December 12, 2026' (read as a calendar date, so no time-zone shift)
export function prettyDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

// '20:30' → '8:30 pm'
export function prettyTime(t) {
  const m = /^(\d{2}):(\d{2})$/.exec(t || '');
  if (!m) return '';
  const h = +m[1];
  return `${h % 12 || 12}${m[2] === '00' ? '' : ':' + m[2]} ${h < 12 ? 'am' : 'pm'}`;
}

// spam: '' or why it looks like spam (it still comes to Kyle, labeled); spamUrl: the "Is this spam?" link
export function renderEmail({ name, email, kind, lineup, date, time, venue, msg }, { site = 'https://sweetbabemusic.com', spam = '', spamUrl = '' } = {}) {
  const first = (name || '').trim().split(/\s+/)[0] || 'them';
  const when = prettyDate(date), at = prettyTime(time);
  // solo is Kyle Keaser, the full band is Sweet Babe
  const act = lineup === 'Kyle solo' ? 'Kyle solo' : lineup === 'The full band' ? 'Sweet Babe, the full band' : 'Sweet Babe';
  const subject = `${spam ? '[Looks like spam] ' : ''}Booking request: ${kind ? kind + ' · ' : ''}${when || 'date open'}${venue ? ' · ' + venue : ''} (${name})`;
  const replySubject = encodeURIComponent(`Re: Sweet Babe booking${when ? ', ' + when : ''}`);
  const replyHref = `mailto:${encodeURIComponent(email)}?subject=${replySubject}`;
  const note = esc(msg || '').replace(/\r?\n/g, '<br>');

  const row = (label, value) => `
          <tr>
            <td style="padding:12px 0;border-bottom:1px dashed ${LINE};font:600 11px/1.3 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${MUTED};width:96px;vertical-align:top">${label}</td>
            <td style="padding:12px 0;border-bottom:1px dashed ${LINE};font:400 16px/1.4 ${SANS};color:${PAPER};vertical-align:top">${value}</td>
          </tr>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>
  :root{color-scheme:dark}
  a{color:${SUN}}
  @media (max-width:520px){ .pad{padding-left:22px!important;padding-right:22px!important} .when{font-size:34px!important} }
</style>
</head>
<body style="margin:0;padding:0;background:${INK};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(name)} wants to book ${act}${when ? ' for ' + esc(when) : ''}${venue ? ' at ' + esc(venue) : ''}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${INK}">
  <tr><td align="center" style="padding:28px 12px 40px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">

      <!-- kicker -->
      <tr><td align="center" style="padding:0 0 22px;font:600 11px/1 ${SANS};letter-spacing:.28em;text-transform:uppercase;color:${MUTED}">
        Sweet Babe &nbsp;<span style="color:${SUN}">&#9679;</span>&nbsp; Booking request
      </td></tr>

      ${spam ? `<!-- flagged: a calm note above the card -->
      <tr><td style="padding:0 0 14px">
        <div style="background:${INK3};border:1px solid ${LINE};border-left:3px solid #c9694a;border-radius:4px 14px 14px 4px;padding:14px 18px;font:400 15px/1.5 ${SANS};color:${PAPER}">
          <b style="font-weight:600">This one looks like spam</b> <span style="color:${MUTED}">(${esc(spam)}).</span><br>
          <span style="color:${MUTED}">It's safe to ignore. Don't open links in it or reply with anything personal.</span>
          <a href="${site}/spam-info" style="color:${SUN};text-decoration:none">How to spot these &rarr;</a>
        </div>
      </td></tr>` : ''}
      <!-- the card -->
      <tr><td style="background:${INK2};border:1px solid ${LINE};border-radius:22px;overflow:hidden">

        <!-- the record: logo as the label -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td align="center" style="padding:36px 20px 6px;background:${INK2};background-image:radial-gradient(70% 90% at 50% 0%,rgba(222,214,61,.16),rgba(21,19,15,0) 70%)">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td style="width:150px;height:150px;border-radius:50%;background:#0d0c0a;background-image:repeating-radial-gradient(circle,#0d0c0a 0 1.6px,#1a1813 1.6px 3.2px);box-shadow:0 18px 40px rgba(0,0,0,.6);text-align:center;vertical-align:middle">
                <img src="${site}/assets/logo.jpg" width="74" height="74" alt="Sweet Babe" style="display:inline-block;width:74px;height:74px;border-radius:50%;border:4px solid #0a0907;outline:1px solid rgba(222,214,61,.35)">
              </td>
            </tr></table>
          </td></tr>
        </table>

        <!-- the headline -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="pad" align="center" style="padding:22px 40px 6px">
            <div style="font:600 12px/1 ${SANS};letter-spacing:.2em;text-transform:uppercase;color:${SUN}">${when ? 'Wants the date' : 'Date still open'}</div>
            <div class="when" style="margin-top:12px;font:italic 400 40px/1.08 ${SERIF};color:${PAPER}">${esc(when || 'Ask them when')}</div>
            ${venue ? `<div style="margin-top:10px;font:400 18px/1.35 ${SANS};color:${SUN}">${esc(venue)}</div>` : ''}
            ${kind || lineup ? `<div style="margin-top:14px;font:600 12px/1.4 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${PAPER}">${esc([kind, lineup].filter(Boolean).join('  ·  '))}</div>` : ''}
            <div style="margin-top:18px;font:400 16px/1.5 ${SANS};color:${MUTED}">from <b style="color:${PAPER};font-weight:600">${esc(name)}</b></div>
          </td></tr>
        </table>

        <!-- liner-notes details -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="pad" style="padding:22px 40px 4px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px dashed ${LINE}">
              ${row('Name', esc(name))}
              ${row('Email', `<a href="mailto:${esc(email)}" style="color:${SUN};text-decoration:none">${esc(email)}</a>`)}
              ${row('Occasion', esc(kind || 'Not said'))}
              ${row('Lineup', esc(lineup || 'Not said'))}
              ${row('Date', esc(when || 'Not picked yet') + (at ? ` &nbsp;·&nbsp; starts ${esc(at)}` : ''))}
              ${row('Where', esc(venue || 'Not said yet'))}
            </table>
          </td></tr>
        </table>

        <!-- their message -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="pad" style="padding:22px 40px 6px">
            <div style="font:600 11px/1 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${MUTED};margin-bottom:10px">Their note</div>
            <div style="background:${INK3};border-left:3px solid ${SUN};border-radius:4px 12px 12px 4px;padding:16px 18px;font:400 16px/1.55 ${SANS};color:${PAPER}">${note || `<span style="color:${MUTED};font-style:italic">They didn't add any details.</span>`}</div>
          </td></tr>
        </table>

        <!-- reply -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td align="center" style="padding:28px 24px 36px">
            <a href="${replyHref}" style="display:inline-block;background:${SUN};color:${INK};font:800 16px/1 ${SANS};text-decoration:none;padding:17px 30px;border-radius:999px">Reply to ${esc(first)} &rarr;</a>
            <div style="margin-top:14px;font:400 13px/1.5 ${SANS};color:${MUTED}">Or just hit reply. It goes straight to ${esc(first)}.</div>
          </td></tr>
        </table>

      </td></tr>

      <!-- footer -->
      <tr><td align="center" style="padding:22px 20px 0;font:400 12px/1.6 ${SANS};color:${MUTED}">
        Sent from the booking form at <a href="${site}" style="color:${MUTED}">sweetbabemusic.com</a>
        <br>${spamUrl ? `<a href="${spamUrl}" style="color:${MUTED}">${spam ? 'Actually a real request? Tell us' : 'Is this spam? Mark it'}</a> &nbsp;·&nbsp; ` : ''}<a href="${site}/spam-info" style="color:${MUTED}">Spam info</a>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    ...(spam ? [`This one looks like spam (${spam}). It's safe to ignore; don't open links in it.`, ``] : []),
    `New booking request for ${act}`,
    ``,
    `Name:  ${name}`,
    `Email: ${email}`,
    `Occasion: ${kind || 'Not said'}`,
    `Lineup:   ${lineup || 'Not said'}`,
    `Date:  ${when || 'Not picked yet'}${at ? ', starts ' + at : ''}`,
    `Where: ${venue || 'Not said yet'}`,
    ``,
    `Their note:`,
    msg || '(no details)',
    ``,
    `Reply to this email to write back to ${first}.`,
    `Sent from the booking form at sweetbabemusic.com`,
    ...(spamUrl ? [``, `${spam ? 'Actually a real request?' : 'Is this spam?'} ${spamUrl}`] : []),
    `Spam info: ${site}/spam-info`,
  ].join('\n');

  return { subject, html, text };
}

// The show alert fans get when a public show is announced. Same look as the booking email.
// show: { date:'YYYY-MM-DD', time:'20:30' or '8:30 pm', venue, city, act:'solo'|'band', map?: address text for a Map link, flyer?: 'assets/…jpg' on the site, site?: the venue's website }
export function renderShowAlert(show, { site = 'https://sweetbabemusic.com', unsubscribeUrl = '', icsUrl = '' } = {}) {
  const { venue = '', city = '', act = '', map = '', flyer = '', site: venueSite = '' } = show || {};
  const showsUrl = `${site}/#shows`;
  const when = prettyDate(show.date);
  const at = /^\d{2}:\d{2}$/.test(show.time || '') ? prettyTime(show.time) : String(show.time || '');
  const who = act === 'solo' ? 'Kyle Keaser, solo' : act === 'band' ? 'Sweet Babe, the full band' : 'Kyle Keaser and Sweet Babe';
  const where = [venue, city].filter(Boolean).join(', ');
  const subject = `New show: ${venue}${city ? ', ' + city : ''} · ${when}`;
  const mapHref = map ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(map)}` : '';
  const appleMap = map ? `https://maps.apple.com/?q=${encodeURIComponent(map)}` : '';
  // Google Calendar's add-event page, filled in (Detroit time)
  const hm = x => x.replace(':', '') + '00', day = String(show.date || '').replace(/-/g, '');
  let endDay = day;
  if (show.end && show.end < show.start) { const n = new Date(show.date + 'T00:00:00Z'); n.setUTCDate(n.getUTCDate() + 1); endDay = n.toISOString().slice(0, 10).replace(/-/g, ''); }
  const gcal = show.start ? 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE',
    text: `${act === 'band' ? 'Sweet Babe' : 'Kyle Keaser'} live at ${venue}`, dates: `${day}T${hm(show.start)}/${endDay}T${hm(show.end || show.start)}`,
    ctz: 'America/Detroit', location: map || where, details: `${site}/#shows` }) : '';
  // a pair of pill buttons side by side: [label, href]
  const pair = (title, a, b, filled) => {
    const btn = ([label, href]) => `<td width="50%" style="padding:0 5px"><a href="${esc(href)}" style="display:block;text-align:center;${filled ? `background:${SUN};color:${INK};border:1px solid ${SUN}` : `background:transparent;color:${PAPER};border:1px solid rgba(242,238,223,.28)`};font:800 15px/1 ${SANS};text-decoration:none;padding:15px 10px;border-radius:999px">${label}</a></td>`;
    const cells = [a, b].filter(x => x && x[1]);
    if (!cells.length) return '';
    return `<div style="margin:0 0 8px;font:600 11px/1 ${SANS};letter-spacing:.18em;text-transform:uppercase;color:${MUTED}">${title}</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:420px;margin:0 auto 18px"><tr>${cells.map(btn).join('')}</tr></table>`;
  };

  const row = (label, value) => `
          <tr>
            <td style="padding:12px 0;border-bottom:1px dashed ${LINE};font:600 11px/1.3 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:${MUTED};width:80px;vertical-align:top">${label}</td>
            <td style="padding:12px 0;border-bottom:1px dashed ${LINE};font:400 16px/1.4 ${SANS};color:${PAPER};vertical-align:top">${value}</td>
          </tr>`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>
  :root{color-scheme:dark}
  a{color:${SUN}}
  @media (max-width:520px){ .pad{padding-left:22px!important;padding-right:22px!important} .when{font-size:34px!important} }
</style>
</head>
<body style="margin:0;padding:0;background:${INK};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(who)} at ${esc(where)}, ${esc(when)}${at ? ', ' + esc(at) : ''}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${INK}">
  <tr><td align="center" style="padding:28px 12px 40px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">

      <tr><td align="center" style="padding:0 0 22px;font:600 11px/1 ${SANS};letter-spacing:.28em;text-transform:uppercase;color:${MUTED}">
        Sweet Babe &nbsp;<span style="color:${SUN}">&#9679;</span>&nbsp; A new date
      </td></tr>

      <tr><td style="background:${INK2};border:1px solid ${LINE};border-radius:22px;overflow:hidden">

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td align="center" style="padding:36px 20px 6px;background:${INK2};background-image:radial-gradient(70% 90% at 50% 0%,rgba(222,214,61,.16),rgba(21,19,15,0) 70%)">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td style="width:150px;height:150px;border-radius:50%;background:#0d0c0a;background-image:repeating-radial-gradient(circle,#0d0c0a 0 1.6px,#1a1813 1.6px 3.2px);box-shadow:0 18px 40px rgba(0,0,0,.6);text-align:center;vertical-align:middle">
                <img src="${esc(site)}/assets/logo.jpg" width="74" height="74" alt="Sweet Babe" style="display:inline-block;width:74px;height:74px;border-radius:50%;border:4px solid #0a0907;outline:1px solid rgba(222,214,61,.35)">
              </td>
            </tr></table>
          </td></tr>
        </table>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="pad" align="center" style="padding:22px 40px 6px">
            <div style="font:600 12px/1 ${SANS};letter-spacing:.2em;text-transform:uppercase;color:${SUN}">A show just went up</div>
            <div class="when" style="margin-top:12px;font:italic 400 40px/1.08 ${SERIF};color:${PAPER}">${esc(when)}</div>
            <div style="margin-top:10px;font:400 18px/1.35 ${SANS};color:${SUN}">${esc(venue)}</div>
          </td></tr>
        </table>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="pad" style="padding:22px 40px 4px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px dashed ${LINE}">
              ${row('Who', esc(who))}
              ${row('When', esc(when) + (at ? ` &nbsp;·&nbsp; ${esc(at)}` : ''))}
              ${row('Where', venueSite ? `<a href="${esc(venueSite)}" style="color:${PAPER};text-decoration:underline;text-decoration-color:rgba(242,238,223,.35)">${esc(venue)}</a>${city ? ', ' + esc(city) : ''}` : esc(where))}
            </table>
          </td></tr>
        </table>

        ${flyer ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td align="center" style="padding:28px 24px 0">
            <a href="${esc(showsUrl)}"><img src="${esc(site)}/${esc(flyer)}" width="280" alt="The flyer for ${esc(venue)}, ${esc(when)}" style="display:block;width:280px;max-width:100%;height:auto;border-radius:6px;border:0;box-shadow:0 18px 40px rgba(0,0,0,.55)"></a>
          </td></tr>
        </table>` : ''}

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td align="center" style="padding:28px 24px 36px">
            ${pair('Add it to your calendar', ['Apple Calendar', icsUrl], ['Google Calendar', gcal], true)}
            ${pair('Get directions', ['Apple Maps', appleMap], ['Google Maps', mapHref], false)}
            ${!icsUrl && !gcal && !mapHref ? `<a href="${esc(showsUrl)}" style="display:inline-block;background:${SUN};color:${INK};font:800 16px/1 ${SANS};text-decoration:none;padding:17px 30px;border-radius:999px">See the show &rarr;</a>` : `<div style="margin-top:6px;font:600 14px/1 ${SANS}"><a href="${esc(showsUrl)}" style="color:${SUN};text-decoration:none">See the show on the site &rarr;</a></div>`}
            ${venueSite ? `<div style="margin-top:12px;font:600 14px/1 ${SANS}"><a href="${esc(venueSite)}" style="color:${SUN};text-decoration:none">Visit ${esc(venue)}'s website &rarr;</a></div>` : ''}
            <div style="margin-top:14px;font:400 13px/1.5 ${SANS};color:${MUTED}">Hope to see you there. &#9834;</div>
          </td></tr>
        </table>

      </td></tr>

      <tr><td align="center" style="padding:22px 20px 0;font:400 12px/1.6 ${SANS};color:${MUTED}">
        You're getting this because you asked to hear when a show goes up at <a href="${esc(site)}" style="color:${MUTED}">sweetbabemusic.com</a>.${unsubscribeUrl ? `<br><a href="${esc(unsubscribeUrl)}" style="color:${MUTED}">Unsubscribe</a>` : ''}
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;

  const text = [
    `A show just went up: ${who}`,
    ``,
    `When:  ${when}${at ? ', ' + at : ''}`,
    `Where: ${where}`,
    gcal ? `Google Calendar: ${gcal}` : '',
    icsUrl ? `Apple Calendar:  ${icsUrl}` : '',
    appleMap ? `Apple Maps:  ${appleMap}` : '',
    mapHref ? `Google Maps: ${mapHref}` : '',
    `Show:  ${showsUrl}`,
    venueSite ? `Venue: ${venueSite}` : '',
    ``,
    `Hope to see you there.`,
    ``,
    `You're getting this because you asked to hear when a show goes up at ${site}.`,
    unsubscribeUrl ? `Unsubscribe: ${unsubscribeUrl}` : '',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');

  return { subject, html, text };
}

// A heads-up to Kyle when a request he already got turns out to be spam. Same look as the booking email.
// from: the name on that request; about: a few words on what it was. Sent by POST /notice (bearer ANNOUNCE_SECRET).
export function renderSpamNotice({ from = '', about = '' } = {}, { site = 'https://sweetbabemusic.com' } = {}) {
  const subject = 'Heads up: a recent booking request was spam';
  const what = [from ? `from &ldquo;${esc(from)}&rdquo;` : '', about ? `about ${esc(about)}` : ''].filter(Boolean).join(' ');
  const p = t => `<p style="margin:0 0 16px;font:400 16px/1.6 ${SANS};color:${PAPER}">${t}</p>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${subject}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
<style>:root{color-scheme:dark} a{color:${SUN}} @media (max-width:520px){ .pad{padding-left:22px!important;padding-right:22px!important} }</style></head>
<body style="margin:0;padding:0;background:${INK};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Nothing to reply to. The booking form now marks requests like it.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${INK}">
  <tr><td align="center" style="padding:28px 12px 40px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
      <tr><td align="center" style="padding:0 0 22px;font:600 11px/1 ${SANS};letter-spacing:.28em;text-transform:uppercase;color:${MUTED}">
        Sweet Babe &nbsp;<span style="color:${SUN}">&#9679;</span>&nbsp; Booking form
      </td></tr>
      <tr><td class="pad" style="background:${INK2};border:1px solid ${LINE};border-radius:22px;padding:34px 40px 30px">
        <div style="font:italic 400 38px/1.08 ${SERIF};color:${PAPER};margin:0 0 22px">That one was spam.</div>
        ${p('Hey Kyle,')}
        ${p(`The booking request ${what || 'you got recently'} wasn&rsquo;t a real booking. It&rsquo;s a mass message sent through website forms, so there&rsquo;s nothing to reply to, and it&rsquo;s best not to open its link.`)}
        ${p(`Sorry it reached you looking like a normal request. From now on the form checks every request: ones that look like spam arrive marked <b style="font-weight:600">[Looks like spam]</b>, and every booking email has an &ldquo;Is this spam?&rdquo; link at the bottom for any that slip through. We&rsquo;ll keep making it better at catching these.`)}
        ${p('Some of these are tricky, so there&rsquo;s a short page on the usual ones:')}
        <div style="padding:6px 0 22px"><a href="${site}/spam-info" style="display:inline-block;background:${SUN};color:${INK};font:800 16px/1 ${SANS};text-decoration:none;padding:16px 26px;border-radius:999px">Spam info &rarr;</a></div>
        <p style="margin:0;font:400 16px/1.6 ${SANS};color:${MUTED}">&mdash; Bobby</p>
      </td></tr>
      <tr><td align="center" style="padding:22px 20px 0;font:400 12px/1.6 ${SANS};color:${MUTED}">
        From the booking form at <a href="${site}" style="color:${MUTED}">sweetbabemusic.com</a>
      </td></tr>
    </table>
  </td></tr>
</table></body></html>`;
  const plain = s => s.replace(/&ldquo;|&rdquo;/g, '"').replace(/&rsquo;/g, "'").replace(/&mdash;/g, '-');
  const text = plain([
    'Hey Kyle,', '',
    `The booking request ${[from ? `from "${from}"` : '', about ? `about ${about}` : ''].filter(Boolean).join(' ') || 'you got recently'} wasn't a real booking. It's a mass message sent through website forms, so there's nothing to reply to, and it's best not to open its link.`, '',
    'Sorry it reached you looking like a normal request. From now on the form checks every request: ones that look like spam arrive marked [Looks like spam], and every booking email has an "Is this spam?" link at the bottom for any that slip through. We\'ll keep making it better at catching these.', '',
    `Some of these are tricky, so there's a short page on the usual ones: ${site}/spam-info`, '',
    '- Bobby',
  ].join('\n'));
  return { subject, html, text };
}
