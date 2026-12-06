# Sweet Babe · Kyle Keaser

Booking site for Sweet Babe, Kyle Keaser's live acoustic act (Metro Detroit). One page, no build step: `index.html` + `assets/`.

- **Booking email:** `BOOKING_EMAIL` at the bottom of the script (and the plain link by the Send button).
- **Record player:** set `AUDIO.song` to a file Kyle has approved, in `assets/audio/`. Left empty, the play button stays hidden.
- **Band credits:** in the footer (`footer .band`), each name linked to that player's Instagram.
- **Shows / clips:** `SHOWS` and `VIDEOS` in the script. Only clips Kyle has approved.
- **What's the occasion? cards:** the wording for bars, weddings, parties and company events is in `ROOMS` in the script (`bar`, `wed`, `party`, `corp`). Keep it to what Kyle has said he does.
- **Booking form:** quick taps for the occasion and solo or band, plus date, start time and place. The mailer puts all of it in Kyle's email.
- **Flyer:** after a request is sent (with a date), the thank-you shows a flyer drawn in the browser from what they typed (`FLYER` in the script). Four looks, made from Kyle's own photos.
- **Show alerts ("See it live"):** `FOLLOW` in the script switches it on or off. Emails are kept by the mailer. See the list with `npx wrangler kv key list --binding STATS --prefix fan: --remote` (run in `mailer/`).
- **Shows list:** each `SHOWS` entry needs `public: true` to appear anywhere (the Shows panel, the calendar page in the hero, the "Next show" pill). No flag means private, so weddings and parties never show. Optional `act: 'solo'` or `'band'`; `room` (a key of `ROOMS`) adds a Map link.
- **Link-preview picture:** `assets/share.jpg`, made from `tools/share-card.html`.

## Show alerts

Emails the "See it live" list when a show goes up. Needs the mailer deployed (`cd mailer && npx wrangler deploy`) and two secrets set once: `npx wrangler secret put ANNOUNCE_SECRET` and `npx wrangler secret put UNSUBSCRIBE_SECRET` (any long random strings; `RESEND_API_KEY` is already used for bookings).

Every show alert uses one standard email (`renderShowAlert` in `mailer/src/email.js`): the date, who, when and where, the show's flyer, Apple / Google Calendar, Apple / Google Maps, the show on the site and the venue's own website. All of it is filled from the site, so nothing is typed by hand.

1. **Add the show** to `SHOWS` in `index.html` with `public: true`, `start` / `end` (24-hour, for the calendar buttons), `act`, `room` and, if there is one, `flyer` (4:5 image in `assets/`; make one with `tools/flyer-baldwin.html`). Give the venue a `ROOMS` entry with `where`, `map` and `site`. Only add dates Kyle has confirmed. Then run `node tools/show-pages.mjs` (see Sharing a show below) and push, so the site lists it.
2. **Dry run** (sends nothing; prints the recipient count and saves a preview of the email):
   ```
   node tools/announce.mjs 2026-12-12
   ```
3. **Show Bobby the preview.** Only with his yes:
   ```
   node tools/announce.mjs 2026-12-12 --send
   ```
   It mails every `fan:` address, each with its own unsubscribe link, and records `sent:<date>:<venue>` so the same show can't be announced twice (a repeat returns "Already announced"). A show without `public: true`, or one already past, is refused. If every send fails (bad key), nothing is recorded and you can retry.

The script reads `ANNOUNCE_SECRET` from the environment or the macOS Keychain item `sweet-babe-ANNOUNCE_SECRET` (both secrets were set on the mailer Dec 5 2026). The Apple Calendar button is a signed link to `/ics` on the mailer, which serves a one-event calendar file.

Unsubscribe links (`/unfollow?e=…&t=…`) are signed, delete that address and show a short confirmation. See the email: `mailer/preview/show-alert.html` (a fake sample show).

Hosted with GitHub Pages from `main` / root at https://sweetbabemusic.com (`CNAME`).

## Sharing a show and Google

- **Each show gets its own link:** `sweetbabemusic.com/shows/<date>` (for example `/shows/2026-12-12`). Texted or posted, it previews with that show's card (flyer, date, venue); tapped, it opens the site with the show's details up. The Share button on each show copies or shares that link. After adding or changing a show, run `node tools/show-pages.mjs`: it writes `shows/<date>.html` and the card `assets/shows/<date>.jpg` (from `tools/show-card.html`). Old pages stay, so links already sent keep working.
- **Google event data:** the page adds a schema.org `MusicEvent` for each public, upcoming show, all filled from `SHOWS` + `ROOMS`, so Google can list it in event search. Nothing to do by hand; check one with Google's Rich Results Test.
- **QR card for gigs:** `tools/qr-card.html` (4 × 6 in, code in `tools/qr-sweetbabe.svg`, pointing at `sweetbabemusic.com/?from=qr` so scans show on the stats page). Render commands are at the top of the file; the print files go in `print/`, which stays local (not in git).

## Private stats and spam

- **Stats page:** `https://sweet-babe-mailer.robertbaldwin3d.workers.dev/stats`, behind a password (Worker secret `STATS_PASSWORD`, also in the macOS Keychain as `sweet-babe-STATS_PASSWORD`). It shows visits per day, booking requests and a few actions (Shows opened, clips played, calendar and map taps, form started, alert sign-ups, shows shared, visits from a shared show link, QR scans). Counts only: no cookies, IPs, names or emails. Code in `mailer/src/stats.js`.
- **Not counting yourself:** open `sweetbabemusic.com/?notme` once on each of your own phones and computers (`?notme=0` undoes it). Test copies (localhost) and robots are never counted.
- **Spam:** booking requests with no occasion, lineup or date (or a link and no occasion) arrive labeled "[Looks like spam]". Kyle still gets them. Every booking email has an "Is this spam?" link that marks it and labels that sender's future requests; "It's real" undoes it.
- **Spam info page:** `spam-info.html` (sweetbabemusic.com/spam-info). A guide to booking scams for Kyle. Linked only from the booking emails, never from the site, and marked noindex.
- **Heads-up to Kyle about spam he already got:** `node tools/spam-notice.mjs "<name on the request>" "<what it was about>"` saves a preview; add `--send` only after Bobby OKs it.
