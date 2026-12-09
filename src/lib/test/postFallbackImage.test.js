import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toPostCard, withFallbackImages } from '../postLanguage.js';

const post = (slug, date, featuredImage = null) => ({ slug, title: slug, date, featuredImage });

test('posts with no picture borrow the oldest posts’ pictures in turn', () => {
  const posts = [
    post('new-a', '2026-12-01'),
    post('new-b', '2026-11-01'),
    post('recent', '2026-06-01', 'img-recent'),
    post('new-c', '2026-10-01'),
    post('old-2', '2023-08-17', 'img-old-2'),
    post('old-1', '2023-07-20', 'img-old-1'),
  ];
  const out = withFallbackImages(posts, 2);
  const bySlug = Object.fromEntries(out.map((p) => [p.slug, p]));
  // Oldest imageless post first: new-c, new-b, new-a -> old-1, old-2, old-1.
  assert.equal(bySlug['new-c'].fallbackImage, 'img-old-1');
  assert.equal(bySlug['new-b'].fallbackImage, 'img-old-2');
  assert.equal(bySlug['new-a'].fallbackImage, 'img-old-1');
  // The post's own featuredImage stays empty, and posts with a picture are untouched.
  assert.equal(bySlug['new-a'].featuredImage, null);
  assert.equal(bySlug.recent, posts[2]);
  assert.equal('fallbackImage' in bySlug.recent, false);
  // Order is kept.
  assert.deepEqual(
    out.map((p) => p.slug),
    posts.map((p) => p.slug)
  );
});

test('a newer imageless post does not change an older one’s borrowed picture', () => {
  const base = [post('old-1', '2023-07-20', 'img-1'), post('old-2', '2023-08-17', 'img-2')];
  const before = withFallbackImages([...base, post('x', '2026-10-01')]);
  const after = withFallbackImages([post('y', '2026-12-01'), ...base, post('x', '2026-10-01')]);
  assert.equal(
    after.find((p) => p.slug === 'x').fallbackImage,
    before.find((p) => p.slug === 'x').fallbackImage
  );
});

test('no pictures anywhere, or no posts: nothing is borrowed', () => {
  const posts = [post('a', '2026-01-01'), post('b', '2026-02-01')];
  assert.deepEqual(withFallbackImages(posts), posts);
  assert.deepEqual(withFallbackImages([]), []);
  assert.equal(withFallbackImages(null), null);
});

test('toPostCard carries the borrowed picture', () => {
  const [card] = withFallbackImages([post('a', '2026-01-01'), post('b', '2020-01-01', 'img')])
    .filter((p) => p.slug === 'a')
    .map((p) => toPostCard(p));
  assert.equal(card.fallbackImage, 'img');
  assert.equal(card.featuredImage, null);
});
