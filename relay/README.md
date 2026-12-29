# Website relay

A small Node server that takes the site's forms and forwards them to the school portal, so the
portal's API key never reaches the browser, and publishes the portal's upcoming start dates. nginx
proxies `/api/` to it. Node 24, no npm dependencies: the folder runs on its own (`node server.js`).
Only a submission the portal could not take is saved to disk, in the queue below, and for 72 hours
at most (a careers application's CV included: it is never written anywhere else); the logs hold
status codes, timings and random submission IDs only, never a file name or content. The start
dates' copy on disk holds no personal data.

## Run

```sh
PORTAL_URL=http://localhost:5003 WEBSITE_LEADS_API_KEY=... OUTBOX_DIR=/tmp/relay-outbox \
  TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA node relay/server.js
npm run test:relay
```

That `TURNSTILE_SECRET_KEY` is Cloudflare's test secret that accepts every pass (`2x…AA` refuses them
all, `3x…AA` answers that the pass was already used). Test secrets only go with the site's test keys
(`.env.example`), and never on the droplet: anyone could sign up a bot with them.

| Variable                | Meaning                                                  |
| ----------------------- | -------------------------------------------------------- |
| `PORTAL_URL`            | Portal base URL (required)                               |
| `WEBSITE_LEADS_API_KEY` | The portal's lead-only key, sent as `api-key` (required) |
| `PORT`                  | Listens on `127.0.0.1:PORT`, default 8787                |
| `STATE_DIRECTORY`       | Set by systemd; the queue is its `outbox/` folder        |
| `OUTBOX_DIR`            | The queue folder when `STATE_DIRECTORY` is not set       |
| `COHORTS_FILE`          | The cohorts copy when `STATE_DIRECTORY` is not set       |
| `STRIPE_SECRET_KEY`     | Vibe Coaching's Stripe secret key (`sk_live_…`)          |
| `STRIPE_WEBHOOK_SECRET` | The signing secret of the codeboxx.ai webhook (`whsec_`) |
| `TURNSTILE_SECRET_KEY`  | Cloudflare Turnstile's secret key, for the newsletter    |
| `SITE_URL`              | The site, for Stripe and Turnstile, default codeboxx.ai  |

With neither `STATE_DIRECTORY` nor `OUTBOX_DIR`, nothing is queued; with neither `STATE_DIRECTORY`
nor `COHORTS_FILE`, the cohorts are kept in memory only; without both Stripe keys, the coaching
checkout, check-in and webhook answer 503; without `TURNSTILE_SECRET_KEY`, every newsletter sign-up
answers 503 (one warning at startup each).

## Routes

`GET /api/health` → `200 {ok: true, queue: {size, oldestAgeSeconds}}` (`oldestAgeSeconds` null when
the queue is empty, `queue` null when it is disabled), without calling the portal. With
`?queue=<seconds>`, it answers `503 {ok: false, queue: …}` when the oldest queued submission is
older than that (and 400 when the value is not a whole number): the DigitalOcean uptime check on
`/api/health?queue=900` alerts when a submission has waited more than 15 minutes.

`GET /api/cohorts` (and `HEAD`) → the upcoming start dates, the one source the site's build and
Codi read them from: the portal's `GET /api/v1/cohorts` (with the same `api-key`), reduced to

```json
{
  "ok": true,
  "cohorts": [
    { "program": "fsd", "start": "2026-11-09" },
    { "program": "fsd", "start": "2027-01-11" }
  ],
  "windowDays": 90,
  "asOf": "2026-10-13T14:07:09.834Z"
}
```

with `Cache-Control: public, max-age=300`. Sorted by start, without duplicates, only the dates after
today (UTC) and at most 90 days later; `asOf` is when the relay got them from the portal. Only the
program and the date: no cohort name, ID, campus or description. One portal cohort is one start
date, offered online or at St. Pete, full or part time, so neither is given. Programs are mapped in
`cohorts.js` (`PROGRAMS`, portal ID → site key; today 31 → `fsd`, the Full-Stack Development
program); a cohort of any other program, or without a start date, is left out, and each such
program ID is logged once.

The portal's answer is kept 10 minutes in memory, and saved to `cohorts.json` in `STATE_DIRECTORY`
(only the program and start of each cohort, before the 90-day window), so a restart (every relay
deploy) starts from it; requests that arrive while the portal is asked wait for that one call. When
the portal fails (not a 200 with a JSON array: a 401, a 5xx, a 10 s timeout, bad JSON), the relay
serves the last copy, with its older `asOf`, logs `portal=<status> stale`, and doesn't ask the
portal again for a minute. The window is applied to every answer, so a date that has passed leaves
a stale copy too. With no copy at all, it answers `503 {ok: false, error: "cohorts unavailable"}`.

`POST /api/enroll` (JSON, 16 KB max) → the portal's `POST /api/v1/leads`. Fields, all strings.
Required: `first`, `last`, `email`, `dial` (`+1`), `phone`, `lang` (`en`/`fr`, the page's language,
which the portal emails the applicant in) and `program` (`fsd`/`ai`). Optional: `contactBy`
(`phone`/`sms`/`email`), which the drawer sends only when chosen, and the fields the drawer no
longer asks, which Codi still sends until CLP-1438: `birth` (`YYYY-MM-DD`), `mobile` (`yes`/`no`),
`street`, `city`, `region`, `country` (ISO 3166-1 alpha-2), `postal` and `heard` (a label from
`heardAbout` in the site's `home.js`, English or French). An optional field is checked only when
present, and left out of the lead when absent (the portal stores its own placeholders; a missing
`mobile` is sent as yes). Also optional, `submissionId`: a UUID the drawer creates when it opens,
keeps across retries and renews after a success, passed to the portal, which answers a repeat of a
known ID as it did the first time without saving or emailing again. A non-empty `website`
(honeypot) answers 200 and sends nothing.

| Answer            | When                                                          |
| ----------------- | ------------------------------------------------------------- |
| `200 {ok: true}`  | Portal answered 201 or 409 (email already known), or honeypot |
| `400 {ok: false}` | Invalid field or JSON                                         |
| `502 {ok: false}` | Any other portal answer, network error, or 10 s timeout       |

Other errors: 404 unknown path, 405 wrong method, 413 body too large, 415 not JSON.

`POST /api/contact` (the home page's contact form) and `POST /api/pitch` (the Ventures pitch
drawer) → the portal's `POST /api/v1/form-submissions`, with the same honeypot and answers as
enroll, except that only a portal 201 answers 200 (a 409, an ID already used on another endpoint,
answers 502 and is not queued). Both require `first`, `last`, `email`, `phone` (as typed: digits,
spaces, `+ - ( ) .`, 7 to 15 digits), `lang` (`en`/`fr`), `consent` (`true`) and `submissionId`,
and take an optional `pageUrl` (http(s), 500 characters max). The relay adds `consentAt`, when it
received the submission, which a queued resend keeps.

- Contact also requires `division` (`codeboxx`/`solutions`/`academy`/`ventures`), `mobile`
  (`yes`/`no`) and `country` (ISO 3166-1 alpha-2), and takes an optional `message` (2000 max).
  The business form (/solutions, /case-studies) adds an optional `topic`
  (`issue`/`project`/`quote`/`factory`/`staffing`/`training`) and `company` (200 max), sent to
  the portal as `extra.topic` and `extra.company`.
- Pitch takes an optional `projectType` (`native-app`/`web-app`/`web-project`/`other`, sent to
  the portal as `extra.projectType`) and `description` (2000 max, sent as `message`); its
  division is always `ventures`.

`POST /api/newsletter` (the AI newsletter's sign-up box in the footer) → the portal's
`POST /api/v1/newsletter/subscriptions`, with the same honeypot. Requires `email`, `lang`
(`en`/`fr`, the page's language, which the newsletter is sent in), `consentVersion` (lowercase
letters, digits, `.` and `-`, 50 max: names the consent wording the visitor read, from
`NEWSLETTER_CONSENT_VERSION` in `src/lib/newsletter.js`) and `submissionId`, and takes an optional
`pageUrl`. Pressing Subscribe is the consent, so there is no `consent` field. The relay adds
`consentAt`, as for the forms. The portal emails the visitor a button, and subscribes the address
only once it is clicked. A portal 201 (a confirmation email was sent, or this address reached its 3
a day) or 200 (already subscribed) answers 200, so the visitor never learns whether an address was
on the list; a 404 means the portal's newsletter switch is off. Only a 5xx or no answer is queued,
including the 503 the portal answers when its email can't be sent.

It also requires `turnstileToken`, the pass Cloudflare Turnstile gave the browser. After the
honeypot and the fields, and before the portal, `turnstile.js` asks Cloudflare whether the pass is
valid (4 s timeout), and that it was made for the `newsletter` action on the host of `SITE_URL` (not
compared with a test secret). A pass works once and for 5 minutes. It is never sent to the portal,
queued or logged. Without a valid pass, nothing is sent or queued:

| Answer                                 | When                                                                    | Log (`bot-check=`)                                                                |
| -------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `403 {ok: false, errors: [turnstile]}` | No pass, or not a string of 2048 characters at most                     | `missing`, `malformed`                                                            |
| `403 {ok: false, errors: [turnstile]}` | Cloudflare refused it, or it was made for another action or host        | Cloudflare's error codes (or `refused`), `action-mismatch` or `hostname-mismatch` |
| `503 {ok: false}`                      | Cloudflare gave no usable answer (network, timeout, 5xx, its own error) | `unavailable`                                                                     |
| `503 {ok: false}`                      | No secret key is set, or Cloudflare doesn't accept it                   | `no-secret`, `bad-secret`                                                         |

`POST /api/careers` (the careers page's application form, **8 MB max**; every other route stays at
16 KB) → the same portal endpoint, with the same fields, rules and answers as contact and pitch,
and no division. It also requires `position` (100 max) and `startDate` (`YYYY-MM-DD`, a real date
no more than a year ago), both sent to the portal in `extra`, and `cv`: `{fileName, content}`, the
file name (255 max) and the file's content in plain base64 (no `data:` prefix), sent to the portal
as is. The relay decodes the content and refuses (400, `invalid=cv`) anything empty, over 5 MB, or
that is not a PDF (starts with `%PDF-`), a DOC (an OLE compound file) or a DOCX (a zip naming
`word/document.xml`), judged by the content alone. The portal checks it again, stores it in its
private bucket, and answers 503 when it could not, which is queued like any 5xx.

To add a form, add a route to `routes` in `server.js` and its portal path to `KINDS` in
`portal.js`, which the queue uses to resend it. To put a bot check on it, pass `submission()` a
`turnstileCheck('<action>')`, with the same action in the form's `useTurnstile`.

### Vibe Coaching (`coaching.js`, CLP-1499)

A 30-minute live session with the coach on duty, $200 USD, paid with Stripe Checkout; the portal
queues the buyer (LiveHelp) and refunds are owed when no coaching happens. The relay holds the
Stripe secret key and calls Stripe's REST API (no npm dependency). Nothing personal is logged.

- `POST /api/coaching/checkout` (JSON): `name` (200 max), `email` (255 max), optional `phone`
  (50 max), `lang` (`en`/`fr`), `website` (honeypot). Opens a Checkout Session (one line item at
  `PRICE_CENTS`, promotion codes allowed, the page's language, `metadata.product` `vibe-coaching`
  with the name and phone) and answers `{url}`, Stripe's page. Back to `/vibe-coaching/` (or
  `/fr/vibe-coaching/`) with `?session_id={CHECKOUT_SESSION_ID}`, or `?canceled=1`.
- `GET /api/coaching/check-in?session_id=cs_…`: what the coaching page calls back from Stripe.
  Confirms the session is a paid coaching purchase (404 otherwise, 409 while unpaid), registers it
  with the portal's `POST /api/v1/live-help/sessions/register` (website key; the portal stores an
  order once) and answers `{checkInUrl}`: the portal's one-time `/livecoaching/{token}`, or its
  name-and-email `/livecoaching` page when the portal gives no link. 502 when the portal fails.
- `POST /api/coaching/stripe-webhook` (64 KB max, the body kept as sent): checks the
  `Stripe-Signature` (HMAC-SHA256 of `<t>.<body>` with `STRIPE_WEBHOOK_SECRET`, at most 5 minutes
  old; 400 otherwise). A paid coaching `checkout.session.completed` (or
  `checkout.session.async_payment_succeeded`) is registered with the portal, so a buyer who closes
  the tab is still queued; a portal failure answers 502 and Stripe sends the event again. Any other
  event answers 200 and is ignored.
- `GET /api/coaching/availability`: the portal's `GET /api/v1/live-help/availability`
  (`{availableNow, untilUtc, nextStartUtc, nextEndUtc}`, UTC ISO times), kept a minute, served 10
  more when the portal fails, `Cache-Control: public, max-age=60`; 503 when there is none.

Refunds (CLP-1505): at startup and an hour after each pass ends, with the Stripe key set, the
relay asks the portal's `GET /api/v1/live-help/refunds/due` (website key) for the purchases owed a
full refund (a coach cancelled before the session started, or 24 hours passed and none started).
Each is refunded in full in Stripe (`POST /v1/refunds` on the session's payment, idempotency key
`vibe-coaching-refund-<order>`, so one refund per order however many passes try it), then marked
on the portal (`POST /api/v1/live-help/refunds/<order>`), which stops listing it. A Stripe failure
isn't marked and is tried again next pass; an order already refunded in Stripe, or paid $0 with a
promotion code, is just marked. Logs order IDs and statuses only.

In the Stripe dashboard (the Forge 20 deposit's account): a webhook endpoint
`https://codeboxx.ai/api/coaching/stripe-webhook` for `checkout.session.completed` and
`checkout.session.async_payment_succeeded`; its signing secret is `STRIPE_WEBHOOK_SECRET`.

### Queue

On a portal 5xx, a 10 s timeout or a network error, a submission with a `submissionId` is written
to the queue folder as `<submissionId>.json` (mode `0600`; the kind, the exact body sent to the
portal, and when it was queued), and the visitor still gets the 502 and can retry. A portal 4xx is
not queued. The relay resends the queue at startup and every 5 minutes, one file at a time: a
received answer (201, or 409 for enroll) or a 4xx deletes the file, anything else keeps it, and
after 72 hours it is deleted with a `gave-up` log line. A live retry the portal receives also
deletes its queued copy. The files hold personal data for up to 72 hours.

## Deployment

The GitHub Action (`.github/workflows/deploy.yml`) runs `npm run test:relay` before building, then
rsyncs `relay/` (without `test/`) to `/opt/website-relay/` on the website droplet and restarts the
service only when a file changed, checking `/api/health` afterwards.

One-time droplet setup (Ubuntu 24.04, done 2026-09-28, as root):

1. Node 24 LTS from NodeSource (Ubuntu's own `nodejs` is Node 18, past end of life):
   `/etc/apt/keyrings/nodesource.gpg` (from `https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key`),
   `/etc/apt/sources.list.d/nodesource.list` (`deb [signed-by=…] https://deb.nodesource.com/node_24.x nodistro main`),
   `/etc/apt/preferences.d/nodejs` (pin `origin deb.nodesource.com` at 600), then `apt-get install nodejs`.
   `/etc/apt/apt.conf.d/51unattended-upgrades-nodesource` adds `"site=deb.nodesource.com"` to
   `Unattended-Upgrade::Origins-Pattern`, so Node updates install automatically.
2. `/opt/website-relay/` owned by `deploy`; `/etc/website-relay/env` (`PORTAL_URL`,
   `WEBSITE_LEADS_API_KEY`, `PORT=8787`), `root:deploy`, mode `0640`.
3. `/etc/systemd/system/website-relay.service`: `User=deploy`,
   `EnvironmentFile=/etc/website-relay/env`, `ExecStart=/usr/bin/node /opt/website-relay/server.js`,
   `Restart=always`, sandboxed (`ProtectSystem=strict`, `ProtectHome`, `NoNewPrivileges`, …);
   `systemctl enable --now website-relay`. Logs: `journalctl -u website-relay`.
   For the queue, the `[Service]` section also has `StateDirectory=website-relay`,
   `StateDirectoryMode=0700` and `UMask=0077`: systemd creates `/var/lib/website-relay` owned by
   `deploy`, writable despite `ProtectSystem=strict`, and passes it as `STATE_DIRECTORY`
   (`systemctl daemon-reload && systemctl restart website-relay` after adding them).
4. nginx: `/etc/nginx/conf.d/forms-ratelimit.conf` has
   `limit_req_zone $binary_remote_addr zone=forms:1m rate=5r/m;`, and the `codeboxx` site has
   `location /api/` (`limit_req zone=forms burst=3 nodelay`, `limit_req_status 429`,
   `client_max_body_size 16k`, `proxy_pass http://127.0.0.1:8787`, `proxy_set_header Host` and
   `X-Forwarded-For`, `proxy_read_timeout 15s`) plus `location = /api/health` without the limit,
   for uptime checks, and `location = /api/cohorts`, which isn't rate-limited either (GET and HEAD
   only), so reads never use the forms' budget; the relay's cache bounds the calls to the portal.

   The careers form has a block of its own for the larger body, next to `location /api/`.
   `client_body_buffer_size` keeps the body in memory: without it, nginx writes any body over
   16 KB to a temporary file under `/var/lib/nginx/body`, which would put a copy of the CV on disk.
   Then `nginx -t && systemctl reload nginx`.

   ```nginx
   location = /api/careers {
       limit_req zone=forms burst=3 nodelay;
       limit_req_status 429;
       client_max_body_size 8m;
       client_body_buffer_size 8m;
       proxy_pass http://127.0.0.1:8787;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_read_timeout 15s;
   }
   ```

5. `/etc/sudoers.d/website-relay`: `deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart website-relay`
   (mode `0440`, checked with `visudo -c`).

At launch behind Cloudflare, nginx must rate-limit on the visitor's IP (`real_ip`), not Cloudflare's.
