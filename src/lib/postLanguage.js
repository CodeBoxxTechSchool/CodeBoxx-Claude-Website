// A blog post in English or French: Sanity's post documents carry the French translation in
// titleFr, excerptFr and contentFr (see toPost in sanityContent.js).

// A post has a French version once it has a French title and body; until then its French page
// shows the English post and names the English page as canonical (see pages/fr/blogue/[slug]).
export function isTranslated(post) {
  return Boolean(post.titleFr && post.contentFr && post.contentFr.length);
}

// The post's title, short SEO title, excerpt and body in `lang`, falling back to English.
export function localizePost(post, lang) {
  if (lang !== 'fr' || !isTranslated(post)) return post;
  return {
    ...post,
    title: post.titleFr,
    seoTitle: post.seoTitleFr || '',
    excerpt: post.excerptFr || post.excerpt,
    content: post.contentFr,
  };
}

// A post trimmed to what a listing card renders — drops `content` (the full
// Portable Text body), which is most of a post's size. Lists passed to a React
// island get serialized into the page's HTML, so shipping full posts made the
// homepage and /blog HTML ~1.6 MB each.
// `lang` 'fr' gives the French title and excerpt, where the post has them.
export function toPostCard(post, lang = 'en') {
  const { title, slug, category, author, date, excerpt, featuredImage, fallbackImage } =
    localizePost(post, lang);
  return { title, slug, category, author, date, excerpt, featuredImage, fallbackImage };
}

// How many of the oldest posts with a picture lend it to posts that have none.
export const FALLBACK_POOL_SIZE = 12;

// A post with no featured image borrows one from the blog's oldest posts (fallbackImage), which
// the cards and the post's hero show faded, so it reads as a backdrop, not the post's own
// picture. Posts without a picture take the pool's pictures in turn, oldest post first, so
// neighbours differ and a new post never changes the picture an older one already had. The
// post's own featuredImage stays null: share previews and structured data never claim the
// borrowed picture.
export function withFallbackImages(posts, poolSize = FALLBACK_POOL_SIZE) {
  if (!Array.isArray(posts)) return posts;
  const when = (p) => p.publishedAt || p.date || '9999';
  const oldestFirst = [...posts].sort((a, b) => when(a).localeCompare(when(b)));
  const pool = oldestFirst
    .filter((p) => p.featuredImage)
    .slice(0, poolSize)
    .map((p) => p.featuredImage);
  if (!pool.length) return posts;
  const borrowed = new Map(
    oldestFirst.filter((p) => !p.featuredImage).map((p, i) => [p, pool[i % pool.length]])
  );
  return posts.map((p) => (borrowed.has(p) ? { ...p, fallbackImage: borrowed.get(p) } : p));
}
