import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { carryMsclkid } from '../crossDomain.js';

const ORDER = 'https://buildorder.codeboxx.com/';

// A page where CookieYes recorded `advertisement`, with these cookies and this address; returns
// press(href), which presses a link to href the way `type` does and gives back its href after.
const page = ({ advertisement = true, cookie = '', search = '' } = {}) => {
  const listeners = {};
  globalThis.document = {
    cookie,
    addEventListener: (type, listener, capture) => {
      assert.equal(capture, true);
      listeners[type] = listener;
    },
  };
  globalThis.window = {
    getCkyConsent: () => ({ categories: { advertisement } }),
    location: { search },
  };
  carryMsclkid();
  assert.deepEqual(Object.keys(listeners).sort(), ['click', 'keydown', 'mousedown']);
  return (href, type = 'mousedown') => {
    const link = {
      href,
      get hostname() {
        return new URL(this.href).hostname;
      },
    };
    const target = { closest: (selector) => (selector === 'a[href]' ? link : null) };
    listeners[type]({ target });
    return link.href;
  };
};

afterEach(() => {
  delete globalThis.document;
  delete globalThis.window;
});

test("adds the msclkid from UET's cookie to links to the configurator", () => {
  const press = page({ cookie: '_ga=GA1.1.1; _uetmsclkid=_uet0123abcdef; _uetvid=x' });
  assert.equal(press(ORDER), `${ORDER}?msclkid=0123abcdef`);
  assert.equal(press(ORDER, 'keydown'), `${ORDER}?msclkid=0123abcdef`);
  assert.equal(press(ORDER, 'click'), `${ORDER}?msclkid=0123abcdef`);
});

test("keeps the link's other parameters, Google's _gl among them, and doesn't repeat itself", () => {
  const press = page({ cookie: '_uetmsclkid=_uetabc' });
  assert.equal(press(`${ORDER}?_gl=1*xyz`), `${ORDER}?_gl=1*xyz&msclkid=abc`);
  assert.equal(press(`${ORDER}?msclkid=abc`), `${ORDER}?msclkid=abc`);
});

test("falls back to the page's own address before UET has stored the ID", () => {
  const press = page({ search: '?utm_source=bing&msclkid=fromurl' });
  assert.equal(press(ORDER), `${ORDER}?msclkid=fromurl`);
});

test('leaves the link alone without advertising consent, an ID, or a valid ID', () => {
  assert.equal(page({ advertisement: false, cookie: '_uetmsclkid=_uetabc' })(ORDER), ORDER);
  assert.equal(page()(ORDER), ORDER);
  assert.equal(page({ search: '?msclkid=a%22b' })(ORDER), ORDER);
});

test('touches no other link', () => {
  const press = page({ cookie: '_uetmsclkid=_uetabc' });
  for (const href of [
    'https://codeboxx.ai/solutions/',
    'https://evil.example/?next=buildorder.codeboxx.com',
    'https://buildorder.codeboxx.com.evil.example/',
  ])
    assert.equal(press(href), href);
});

test('never throws, even without CookieYes', () => {
  const press = page({ cookie: '_uetmsclkid=_uetabc' });
  delete globalThis.window.getCkyConsent;
  assert.equal(press(ORDER), ORDER);
  delete globalThis.document;
  assert.doesNotThrow(() => carryMsclkid());
});
