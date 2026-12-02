// Background videos of the landing pages' heroes (sectionHero.video in Sanity), optimized at build
// time: Sanity stores an upload as is (no transcoding), and an editor's phone or camera file can
// weigh 100 MB or more. Before `astro build` (astro.config.mjs), prepareLandingMedia() reads every
// hero video from Sanity and, with ffmpeg, makes a web copy of each one: at most 30 seconds, at
// most 1920 px wide, 30 fps, H.264 without sound, fast start, plus a JPEG poster frame. Each video
// is converted once: copies are cached in .cache/lp-media/ by Sanity asset ID (an asset never
// changes under its ID; the deploy workflow keeps that folder between runs), and the ones in use are
// copied to public/lp-media/, which the build copies to dist/.
//
// Without ffmpeg (a local build, usually) or when a conversion fails, the page falls back to the
// uploaded file on Sanity's CDN: heavier, still correct. LandingHero.astro asks optimizedVideo()
// which applies.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CACHE_DIR = path.resolve('.cache/lp-media');
const PUBLIC_DIR = path.resolve('public/lp-media');
const URL_BASE = '/lp-media/';
const FFMPEG = process.env.FFMPEG_PATH || 'ffmpeg';

function hasFfmpeg() {
  return spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' }).status === 0;
}

function ffmpeg(args) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error((r.stderr || 'ffmpeg failed').trim().slice(0, 500));
}

// A Sanity asset ID is "file-<sha1>-<ext>": safe as a file name.
const baseName = (id) => id.replace(/[^\w-]/g, '');

async function convert(asset) {
  const name = baseName(asset._id);
  const mp4 = path.join(CACHE_DIR, name + '.mp4');
  const jpg = path.join(CACHE_DIR, name + '.jpg');
  if (fs.existsSync(mp4) && fs.existsSync(jpg)) return name;
  const src = path.join(CACHE_DIR, name + '.src');
  const res = await fetch(asset.url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' on ' + asset.url);
  fs.writeFileSync(src, Buffer.from(await res.arrayBuffer()));
  try {
    ffmpeg([
      '-i', src,
      '-t', '30',
      '-an',
      '-vf', "scale='min(1920,iw)':-2,fps=30",
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '27', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      mp4 + '.part.mp4',
    ]); // prettier-ignore
    ffmpeg(['-ss', '1', '-i', mp4 + '.part.mp4', '-frames:v', '1', '-q:v', '4', jpg]);
    fs.renameSync(mp4 + '.part.mp4', mp4);
  } finally {
    fs.rmSync(src, { force: true });
    fs.rmSync(mp4 + '.part.mp4', { force: true });
  }
  return name;
}

export async function prepareLandingMedia({ projectId, dataset, apiVersion, token }) {
  fs.rmSync(PUBLIC_DIR, { recursive: true, force: true });
  if (!projectId) return;
  const query =
    '*[_type == "landingPage" && !(_id in path("drafts.**"))]' +
    '{"v": sections[_type == "sectionHero" && defined(video.asset)].video.asset->{_id, url}}';
  let assets;
  try {
    const url =
      'https://' +
      projectId +
      '.apicdn.sanity.io/v' +
      apiVersion +
      '/data/query/' +
      dataset +
      '?query=' +
      encodeURIComponent(query);
    const res = await fetch(url, { headers: token ? { Authorization: 'Bearer ' + token } : {} });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const { result } = await res.json();
    assets = [...new Map((result || []).flatMap((p) => p.v || []).map((a) => [a._id, a])).values()];
  } catch (err) {
    console.warn('[lp-media] could not list the hero videos:', err.message);
    return;
  }
  if (!assets.length) return;
  if (!hasFfmpeg()) {
    console.warn('[lp-media] ffmpeg not found: hero videos use their uploaded files');
    return;
  }
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  const used = new Set();
  for (const asset of assets) {
    try {
      const name = await convert(asset);
      used.add(name);
      for (const ext of ['.mp4', '.jpg']) {
        fs.copyFileSync(path.join(CACHE_DIR, name + ext), path.join(PUBLIC_DIR, name + ext));
      }
      const mb = fs.statSync(path.join(CACHE_DIR, name + '.mp4')).size / 1e6;
      console.log('[lp-media] ' + asset._id + ': ' + mb.toFixed(1) + ' MB');
    } catch (err) {
      console.warn('[lp-media] ' + asset._id + ' kept as uploaded:', err.message);
    }
  }
  // Drop cached copies of videos no hero uses any more, so the cache doesn't grow forever.
  for (const file of fs.readdirSync(CACHE_DIR)) {
    if (!used.has(file.replace(/\.(mp4|jpg)$/, ''))) fs.rmSync(path.join(CACHE_DIR, file));
  }
}

// The optimized copy of a hero video, { mp4, poster } (site paths), or null when there is none.
export function optimizedVideo(assetId) {
  if (!assetId) return null;
  const name = baseName(assetId);
  if (!fs.existsSync(path.join(PUBLIC_DIR, name + '.mp4'))) return null;
  return { mp4: URL_BASE + name + '.mp4', poster: URL_BASE + name + '.jpg' };
}
