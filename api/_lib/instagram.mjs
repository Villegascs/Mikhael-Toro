import { readContent } from './storage.mjs';

const DEFAULT_PROFILE_URL = 'https://www.instagram.com/mikhatoro/';

function isSafeHttpsUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (
      h === 'localhost' ||
      h.endsWith('.local') ||
      h.endsWith('.internal') ||
      /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) ||
      h.startsWith('[')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isVideoAsset(url = '') {
  return /\.(mp4|mov|m4v|webm)(\?|$)/i.test(String(url));
}

async function fetchFromGraphApi(token, reelsOnly = true) {
  const endpoint =
    'https://graph.instagram.com/me/media?fields=id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp&limit=24&access_token=' +
    encodeURIComponent(token.trim());

  const res = await fetch(endpoint, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Instagram Graph API HTTP ${res.status}`);
  }

  const payload = await res.json();
  const list = Array.isArray(payload?.data) ? payload.data : [];

  const mapped = list
    .map(m => {
      const isReel = m.media_product_type === 'REELS' || m.media_type === 'VIDEO';
      const image = isReel
        ? (m.thumbnail_url || (!isVideoAsset(m.media_url) ? m.media_url : ''))
        : (m.media_url || m.thumbnail_url || '');
      return {
        id: String(m.id || ''),
        image,
        permalink: m.permalink || DEFAULT_PROFILE_URL,
        caption: (m.caption || '').slice(0, 140),
        timestamp: m.timestamp || null,
        isReel,
      };
    })
    .filter(item => Boolean(item.image));

  if (reelsOnly) {
    const reels = mapped.filter(i => i.isReel);
    if (reels.length > 0) return reels.slice(0, 12);
  }
  return mapped.slice(0, 12);
}

async function fetchFromJsonFeed(feedUrl, reelsOnly = true) {
  if (!isSafeHttpsUrl(feedUrl)) {
    throw new Error('INVALID_FEED_URL');
  }

  const res = await fetch(feedUrl.trim(), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Instagram Feed HTTP ${res.status}`);
  }

  const payload = await res.json();
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.posts)
      ? payload.posts
      : Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload?.items)
          ? payload.items
          : [];

  const mapped = rawList
    .map(p => {
      const mediaType = String(p.mediaType || p.media_type || '').toUpperCase();
      const productType = String(p.mediaProductType || p.media_product_type || '').toUpperCase();
      const permalink = p.permalink || p.url || DEFAULT_PROFILE_URL;
      const isReel = Boolean(
        p.isReel ||
        productType === 'REELS' ||
        mediaType === 'VIDEO' ||
        String(permalink).includes('/reel/')
      );

      const rawMedia = p.mediaUrl || p.media_url || '';
      const image =
        p.sizes?.large?.mediaUrl ||
        p.sizes?.medium?.mediaUrl ||
        p.thumbnailUrl ||
        p.thumbnail_url ||
        p.image ||
        (!isVideoAsset(rawMedia) ? rawMedia : '');

      return {
        id: String(p.id || permalink),
        image,
        permalink,
        caption: String(p.prunedCaption || p.caption || p.title || p.content_text || '').slice(0, 140),
        timestamp: p.timestamp || p.date_published || null,
        isReel,
      };
    })
    .filter(item => Boolean(item.image));

  if (reelsOnly) {
    const reels = mapped.filter(i => i.isReel);
    if (reels.length > 0) return reels.slice(0, 12);
  }
  return mapped.slice(0, 12);
}

export async function getInstagramReels(override = null) {
  const token = (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();
  const envFeedUrl = (process.env.INSTAGRAM_FEED_URL || '').trim();

  if (override && override.feedUrl) {
    const items = await fetchFromJsonFeed(override.feedUrl, override.reelsOnly !== false);
    return { connected: true, provider: 'feed', items };
  }

  let savedIg = {};
  try {
    const content = await readContent();
    savedIg = content?.instagram || {};
  } catch {
    savedIg = {};
  }

  const reelsOnly = override?.reelsOnly !== undefined ? override.reelsOnly : (savedIg.reelsOnly !== false);
  const feedUrl = envFeedUrl || (savedIg.feedUrl || '').trim();

  if (token) {
    const items = await fetchFromGraphApi(token, reelsOnly);
    return { connected: true, provider: 'graph', items };
  }

  if (feedUrl) {
    const items = await fetchFromJsonFeed(feedUrl, reelsOnly);
    return { connected: true, provider: 'feed', items };
  }

  return { connected: false, provider: 'none', items: [] };
}
