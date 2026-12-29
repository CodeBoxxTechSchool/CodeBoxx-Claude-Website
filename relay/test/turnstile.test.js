import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { createServer } from '../server.js';
import { CAREERS, CONTACT, NEWSLETTER, PITCH, VALID } from './fixtures.js';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const PASSED = { success: true, action: 'newsletter', hostname: 'codeboxx.ai', 'error-codes': [] };
const TEST_SECRET = '1x0000000000000000000000000000000AA';
const outboxDir = await mkdtemp(join(tmpdir(), 'relay-'));

// The fake Cloudflare's answer: a Response, or a function of the request's options.
let cloudflare;
let cloudflareRequests;
let portalRequests;
let logs;
let relay;
let relayUrl;

const config = {
  portalUrl: 'http://portal.test',
  apiKey: 'test-key',
  outboxDir,
  turnstileSecretKey: 'test-secret',
  turnstileTimeoutMs: 50,
  log: (line) => logs.push(line),
  fetch: async (url, init) => {
    if (url === VERIFY_URL) {
      cloudflareRequests.push(JSON.parse(init.body));
      return typeof cloudflare === 'function' ? cloudflare(init) : cloudflare;
    }
    portalRequests.push({ url, body: init.body });
    return new Response(null, { status: 201 });
  },
};

before(async () => {
  relay = createServer(config);
  await new Promise((resolve) => relay.listen(0, '127.0.0.1', resolve));
  relayUrl = `http://127.0.0.1:${relay.address().port}`;
});

after(() => {
  relay.close();
  return rm(outboxDir, { recursive: true });
});

beforeEach(() => {
  cloudflare = Response.json(PASSED);
  cloudflareRequests = [];
  portalRequests = [];
  logs = [];
  config.turnstileSecretKey = 'test-secret';
  delete config.siteUrl;
});

const post = (body, path = '/api/newsletter') =>
  fetch(`${relayUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

async function expectRefusal(res, status, note) {
  assert.equal(res.status, status);
  assert.deepEqual(
    await res.json(),
    status === 403 ? { ok: false, errors: ['turnstile'] } : { ok: false }
  );
  assert.match(
    logs.at(-1),
    new RegExp(`^POST /api/newsletter ${status} \\d+ms bot-check=${note}$`)
  );
  assert.equal(portalRequests.length, 0);
  assert.deepEqual(await readdir(outboxDir), []);
}

test('sends a sign-up with a valid pass to the portal, without the pass', async () => {
  assert.equal((await post(NEWSLETTER)).status, 200);
  assert.deepEqual(cloudflareRequests, [
    { secret: 'test-secret', response: NEWSLETTER.turnstileToken },
  ]);
  assert.equal(portalRequests.length, 1);
  assert.equal(portalRequests[0].url, 'http://portal.test/api/v1/newsletter/subscriptions');
  assert.ok(!portalRequests[0].body.includes(NEWSLETTER.turnstileToken));
  assert.ok(!portalRequests[0].body.includes('turnstile'));
});

test('refuses a missing or malformed pass without asking Cloudflare', async () => {
  for (const [turnstileToken, note] of [
    [undefined, 'missing'],
    [null, 'missing'],
    ['', 'missing'],
    [42, 'malformed'],
    [['a'], 'malformed'],
    ['a'.repeat(2049), 'malformed'],
  ]) {
    await expectRefusal(await post({ ...NEWSLETTER, turnstileToken }), 403, note);
  }
  assert.equal(cloudflareRequests.length, 0);
  assert.equal((await post({ ...NEWSLETTER, turnstileToken: 'a'.repeat(2048) })).status, 200);
});

test('refuses a pass Cloudflare refuses, was made for another form, or on another site', async () => {
  for (const [answer, note] of [
    [{ success: false, 'error-codes': ['invalid-input-response'] }, 'invalid-input-response'],
    [{ success: false, 'error-codes': ['timeout-or-duplicate'] }, 'timeout-or-duplicate'],
    [{ success: false }, 'refused'],
    [{ success: false, 'error-codes': ['ada@example.com', 'x'.repeat(500)] }, 'refused'],
    [{ ...PASSED, action: 'contact' }, 'action-mismatch'],
    [{ ...PASSED, action: undefined }, 'action-mismatch'],
    [{ ...PASSED, hostname: 'example.com' }, 'hostname-mismatch'],
    [{ ...PASSED, hostname: 'codeboxx.ai.example.com' }, 'hostname-mismatch'],
  ]) {
    cloudflare = Response.json(answer);
    await expectRefusal(await post(NEWSLETTER), 403, note);
  }
});

test('compares the hostname with SITE_URL', async () => {
  config.siteUrl = 'https://staging.example.com:8443/';
  await expectRefusal(await post(NEWSLETTER), 403, 'hostname-mismatch');
  cloudflare = Response.json({ ...PASSED, hostname: 'staging.example.com' });
  assert.equal((await post(NEWSLETTER)).status, 200);
});

test('refuses sign-ups for now when Cloudflare gives no usable answer', async () => {
  const slow = ({ signal }) =>
    new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason));
    });
  for (const answer of [
    () => Promise.reject(new TypeError('fetch failed')),
    slow,
    Response.json(PASSED, { status: 500 }),
    Response.json(PASSED, { status: 400 }),
    new Response('<html>'),
    Response.json(null),
    Response.json({ success: false, 'error-codes': ['internal-error'] }),
  ]) {
    cloudflare = answer;
    await expectRefusal(await post(NEWSLETTER), 503, 'unavailable');
  }
});

test('refuses sign-ups for now without a working secret', async () => {
  // Cloudflare answers 400 to a wrong secret.
  for (const code of ['invalid-input-secret', 'missing-input-secret']) {
    cloudflare = Response.json({ success: false, 'error-codes': [code] }, { status: 400 });
    await expectRefusal(await post(NEWSLETTER), 503, 'bad-secret');
  }
  cloudflareRequests = [];
  config.turnstileSecretKey = undefined;
  await expectRefusal(await post(NEWSLETTER), 503, 'no-secret');
  assert.equal(cloudflareRequests.length, 0);
});

test("skips the action and hostname with Cloudflare's test secrets only", async () => {
  const answer = { success: true, hostname: 'example.com', 'error-codes': [] };
  config.turnstileSecretKey = TEST_SECRET;
  cloudflare = Response.json(answer);
  assert.equal((await post(NEWSLETTER)).status, 200);

  portalRequests = [];
  config.turnstileSecretKey = `${TEST_SECRET}A`;
  cloudflare = Response.json(answer);
  await expectRefusal(await post(NEWSLETTER), 403, 'action-mismatch');

  config.turnstileSecretKey = TEST_SECRET.replace('1x', '2x');
  cloudflare = Response.json({ success: false, 'error-codes': ['invalid-input-response'] });
  await expectRefusal(await post(NEWSLETTER), 403, 'invalid-input-response');
});

test('checks the honeypot and the fields before asking Cloudflare', async () => {
  assert.equal((await post({ ...NEWSLETTER, website: 'spam' })).status, 200);
  const res = await post({ ...NEWSLETTER, email: 'nope' });
  assert.equal(res.status, 400);
  assert.deepEqual((await res.json()).errors, ['email']);
  assert.equal(cloudflareRequests.length, 0);
  assert.equal(portalRequests.length, 0);
});

test('leaves the other forms without a bot check', async () => {
  for (const [path, body] of [
    ['/api/enroll', VALID],
    ['/api/contact', CONTACT],
    ['/api/pitch', PITCH],
    ['/api/careers', CAREERS],
  ]) {
    assert.equal((await post(body, path)).status, 200, path);
  }
  assert.equal(cloudflareRequests.length, 0);
  assert.equal(portalRequests.length, 4);
});
