# Sweet Babe · Kyle Keaser

Booking site for Sweet Babe, Kyle Keaser's live acoustic act (Metro Detroit). One page, no build step: `index.html` + `assets/`. Everything you'd normally change is in the settings block at the top of the main script (`BOOKING_EMAIL`, `MAILER_URL`, `AUDIO`, `FOLLOW`, `SHOWS`, `VIDEOS`), plus `ROOMS` further down. Only use photos, songs, clips and wording Kyle has approved.

## What's on the page, top to bottom

- **Top bar:** logo, **Shows** (a dot appears when a show is coming up; opens the Shows panel) and **Book**.
- **Hero record player:** grab the record or tap Play to hear `AUDIO.song` (a file in `assets/audio/`; `''` hides the play buttons). In the corner, a tear-off calendar page with the next show, and a **Next show** pill under the buttons. Both open the Shows panel.
- **Rooms bar:** the scrolling venue names. Tapping one opens that room's card (address, map, website, Kyle's photo). Venue wording is in `ROOMS` (`eagles`, `olddetroit`, `straycat`, `dodge`, `oasis`, `baldwin`); the bar itself is the `#marquee` markup.
- **Statement and photos:** the line about solo or the band, then Kyle's photos as prints (`#strip`). More photos open in the photo view (`#morePhotos`). Files in `assets/album/`.
- **Live clips:** `VIDEOS`, each an `.mp4` plus a `.jpg` still with the same name in `assets/videos/`. On phones they're a swipe row.
- **What's the occasion?:** four cards (bar nights, weddings, parties, company events) that open a sleeve with how it works. Their wording is also in `ROOMS` (`bar`, `wed`, `party`, `corp`; the entries with `pick`). Keep it to what Kyle has said he does.
- **Booking form:** quick taps for the occasion and solo or band, plus date, start time and place. The mailer at `MAILER_URL` emails all of it to `BOOKING_EMAIL` (if sending fails, the visitor's email app opens with it all filled in; the plain email link by the Send button is the other way in). After sending, the thank-you shows a flyer drawn from what they typed (`FLYER` in the script): four looks, from Kyle's own photos.
- **Footer:** band credits (`footer .band`: Kyle, Joe, Tyler, each linked to their Instagram), Bandcamp and @sweetbabe_music links, and the "This record's been spun N times" counter.
- **Shows panel** (`#showsPanel`): upcoming public shows; tap one for its details: flyer, where, who, Apple / Google Calendar, Apple / Google Maps, the venue's website and Share. Show alerts sign-up ("Hear when a date goes up") is here too, switched by `FOLLOW`.

## Adding a show

Each `SHOWS` entry needs `public: true` to appear anywhere. No flag means private, so weddings and parties never show. Fields: `date`, `time` (as shown), `start` / `end` (24-hour, for the calendar buttons), `venue`, `city`, `short`, `act` (`'solo'` or `'band'`), `room` (a key of `ROOMS`, for the address, map and write-up) and `flyer` (a 4:5 image in `assets/`; make one with `tools/flyer-baldwin.html`). A show drops off on its own once it ends. Only add dates Kyle has confirmed.

Then run `node tools/show-pages.mjs` (makes the show's share link and preview card, see below), push, and send the show alert if Bobby wants one (next section).

**Site link preview:** `assets/share.jpg`, made from `tools/share-card.html`.

## Show alerts

Emails the "See it live" list when a show goes up. Needs the mailer deployed (`cd mailer && npx wrangler deploy`) and two secrets set once: `npx wrangler secret put ANNOUNCE_SECRET` and `npx wrangler secret put UNSUBSCRIBE_SECRET` (any long random strings; `RESEND_API_KEY` is already used for bookings).

Every show alert uses one standard email (`renderShowAlert` in `mailer/src/email.js`): the date, who, when and where, the show's flyer, Apple / Google Calendar, Apple / Google Maps, the show on the site and the venue's own website. All of it is filled from the site, so nothing is typed by hand.

1. **Add the show** (see Adding a show above) and give the venue a `ROOMS` entry with `where`, `map` and `site`. Push, so the site lists it.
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
- **Not counting yourself:** open `sweetbabemusic.com/?notme` once on each of your own phones and computers (`?notme=0` undoes it). Optional: a few of your own visits don't change the picture much. Test copies (localhost) and robots are never counted.
- **Spam:** booking requests with no occasion, lineup or date (or a link and no occasion) arrive labeled "[Looks like spam]". Kyle still gets them. Every booking email has an "Is this spam?" link that marks it and labels that sender's future requests; "Actually a real request? Tell us" undoes it.
- **Spam info page:** `spam-info.html` (sweetbabemusic.com/spam-info). A guide to booking scams for Kyle. Linked only from the booking emails, never from the site, and marked noindex.
- **Heads-up to Kyle about spam he already got:** `node tools/spam-notice.mjs "<name on the request>" "<what it was about>"` saves a preview; add `--send` only after Bobby OKs it.
