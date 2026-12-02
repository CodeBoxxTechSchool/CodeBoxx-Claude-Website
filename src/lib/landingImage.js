// A Sanity picture for a landing page (hero backgrounds, Standard Text boxes): the editor's crop
// (rect, in source pixels), WebP/AVIF through the image CDN (auto=format), one width per screen
// in srcset, and the hotspot as object-position. `url` and `dims` come from the GROQ projection
// (asset->url, asset->metadata.dimensions); `image` is the image field itself (crop, hotspot).
export function sanityPicture(url, dims, image, widths = [640, 960, 1280, 1920, 2560]) {
  if (!url) return null;
  const { width: w, height: h } = dims || {};
  const c = image?.crop;
  const rect =
    c && w && h
      ? '&rect=' +
        [
          Math.round(c.left * w),
          Math.round(c.top * h),
          Math.round((1 - c.left - c.right) * w),
          Math.round((1 - c.top - c.bottom) * h),
        ].join(',')
      : '';
  const src = (width) => url + '?w=' + width + '&q=70&auto=format&fit=max' + rect;
  const hs = image?.hotspot;
  return {
    src: src(widths[Math.min(3, widths.length - 1)]),
    srcset: widths.map((x) => src(x) + ' ' + x + 'w').join(', '),
    position: hs ? `${(hs.x * 100).toFixed(1)}% ${(hs.y * 100).toFixed(1)}%` : '50% 50%',
  };
}
