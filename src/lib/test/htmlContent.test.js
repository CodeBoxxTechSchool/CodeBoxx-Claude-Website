import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from 'ultrahtml';
import { cleanHtml } from '../htmlContent.js';

test('empty input gives an empty string', () => {
  assert.equal(cleanHtml(''), '');
  assert.equal(cleanHtml('   '), '');
  assert.equal(cleanHtml(null), '');
});

test('the site look replaces the pasted one: class and style go, site classes come', () => {
  assert.equal(
    cleanHtml('<p class="MsoNormal" style="color:red;font-size:22px">Hi <b>there</b></p>'),
    '<p class="pbody">Hi <b>there</b></p>'
  );
  assert.equal(cleanHtml('<h3 style="x">T</h3>'), '<h3 class="ptitle">T</h3>');
  assert.equal(cleanHtml('<ul><li>a</li></ul>'), '<ul class="post-list"><li>a</li></ul>');
  assert.equal(
    cleanHtml('<blockquote>q</blockquote>'),
    '<blockquote class="post-blockquote">q</blockquote>'
  );
});

test('h1 becomes h2: the hero holds the page h1', () => {
  assert.equal(cleanHtml('<h1>Title</h1>'), '<h2 class="h2">Title</h2>');
});

test('look-only and unknown tags are unwrapped, their text kept', () => {
  assert.equal(
    cleanHtml('<p><span style="x"><font color="red">Red</font></span></p>'),
    '<p class="pbody">Red</p>'
  );
  assert.equal(cleanHtml('<center>c</center>'), 'c');
});

test('code, styles, forms and embeds are dropped with their content', () => {
  assert.equal(cleanHtml('<script>alert(1)</script>ok'), 'ok');
  assert.equal(cleanHtml('<style>p{color:red}</style>ok'), 'ok');
  assert.equal(cleanHtml('<form><input name=a><button>Go</button></form>ok'), 'ok');
  assert.equal(cleanHtml('<div><svg onload="alert(1)"></svg>t</div>'), '<div>t</div>');
  assert.equal(cleanHtml('<p onclick="alert(1)">t</p>'), '<p class="pbody">t</p>');
});

test('text that could turn into a tag is escaped', () => {
  assert.equal(cleanHtml('<img/src=x onerror=alert(1)>'), '&lt;img/src=x onerror=alert(1)&gt;');
  assert.equal(cleanHtml('a < b'), 'a &lt; b');
  assert.equal(
    cleanHtml('<p>&lt;script&gt; &amp;</p>'),
    '<p class="pbody">&lt;script&gt; &amp;</p>'
  );
});

test('attribute values cannot break out of their quotes', () => {
  const out = cleanHtml(`<a href="https://x.com" title='" onmouseover="alert(1)'>l</a>`);
  // Read back as a browser would: the link has no event handler, the text stays in its title.
  const link = parse(out).children[0];
  assert.deepEqual(Object.keys(link.attributes).sort(), ['href', 'rel', 'target', 'title']);
  assert.match(out, /title="&quot; onmouseover=&quot;alert\(1\)"/);
});

test('links: safe schemes only; other sites open in a new tab', () => {
  assert.equal(cleanHtml('<a href="javascript:alert(1)">x</a>'), 'x');
  assert.equal(cleanHtml('<a href=" JavaScript:alert(1)">x</a>'), 'x');
  assert.equal(cleanHtml('<a href="//evil.com">x</a>'), 'x');
  assert.equal(cleanHtml('<a href="/academy/">x</a>'), '<a href="/academy/">x</a>');
  assert.equal(cleanHtml('<a href="#apply">x</a>'), '<a href="#apply">x</a>');
  assert.equal(
    cleanHtml('<a href="https://codeboxx.ai/faq/">x</a>'),
    '<a href="https://codeboxx.ai/faq/">x</a>'
  );
  assert.equal(
    cleanHtml('<a href="https://example.com" target="_self">x</a>'),
    '<a href="https://example.com" target="_blank" rel="noopener">x</a>'
  );
  assert.equal(
    cleanHtml('<a href="mailto:a@b.c">m</a>'),
    '<a href="mailto:a@b.c" target="_blank" rel="noopener">m</a>'
  );
});

test('pictures: https only, lazy, with an alt', () => {
  assert.equal(
    cleanHtml('<img src="https://x.com/a.jpg" style="width:900px" width="640">'),
    '<img src="https://x.com/a.jpg" width="640" loading="lazy" decoding="async" alt="">'
  );
  assert.equal(cleanHtml('<img src="http://x.com/a.jpg">'), '');
  assert.equal(cleanHtml('<img src="data:image/png;base64,AAA">'), '');
});

test('video players: YouTube and Vimeo only, in a 16:9 frame', () => {
  assert.equal(
    cleanHtml('<iframe src="https://www.youtube.com/embed/abc" width="560"></iframe>'),
    '<div class="lp-html-video"><iframe src="https://www.youtube.com/embed/abc" loading="lazy" allow="fullscreen; picture-in-picture" title="Video"></iframe></div>'
  );
  assert.equal(cleanHtml('<iframe src="https://evil.com/x"></iframe>'), '');
});

test('tables keep their structure and scroll on their own', () => {
  assert.equal(
    cleanHtml('<table border="1" style="w"><tr><td colspan="2" bgcolor="red">a</td></tr></table>'),
    '<div class="post-table-wrap"><table class="post-table"><tr><td colspan="2">a</td></tr></table></div>'
  );
});

test('ids survive for #anchor links when they are plain words', () => {
  assert.equal(cleanHtml('<h2 id="pricing">P</h2>'), '<h2 id="pricing" class="h2">P</h2>');
  assert.equal(cleanHtml('<h2 id="1 bad">P</h2>'), '<h2 class="h2">P</h2>');
});

test('a whole pasted page keeps only its body content', () => {
  assert.equal(
    cleanHtml(
      '<!DOCTYPE html><html><head><title>T</title><style>b{}</style></head><body><!-- c --><p>Body</p></body></html>'
    ),
    '<p class="pbody">Body</p>'
  );
});

test("pasted eyebrows and pills become the site's pill, the first one numbered", () => {
  const pillHtml = (n, label) =>
    '<p class="script-title"><span class="script-title-index">' +
    (n ? `<span>${n}</span><span>&mdash;</span>` : '') +
    `<span class="script-title-label">${label}</span></span></p>`;
  assert.equal(
    cleanHtml('<p class="eyebrow eyebrow-brand">Banana</p><h1 class="band-title">T</h1>', {
      index: '02',
    }),
    pillHtml('02', 'Banana') + '<h2 class="h2">T</h2>'
  );
  assert.equal(
    cleanHtml('<span class="pill">A</span><div class="badge">B <b>b</b></div>', { index: '01' }),
    pillHtml('01', 'A') + pillHtml('', 'B <b>b</b>')
  );
  assert.equal(cleanHtml('<p class="eyebrow">E</p>'), pillHtml('', 'E'));
  assert.equal(cleanHtml('<p class="tag-cloud">x</p>'), '<p class="pbody">x</p>');
  // An empty eyebrow is no pill.
  assert.equal(cleanHtml('<p class="eyebrow"></p>ok'), '<p class="pbody"></p>ok');
});
