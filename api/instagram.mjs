import { metric } from '@vercel/functions';
import { isAuthorized } from './_lib/auth.mjs';
import { getInstagramReels } from './_lib/instagram.mjs';

export async function GET(request) {
  const startedAt = performance.now();
  const url = new URL(request.url);
  const noCache = url.searchParams.get('nocache') === '1';
  let override = null;

  if (noCache && isAuthorized(request)) {
    const qFeed = (url.searchParams.get('feedUrl') || '').trim();
    const qReels = url.searchParams.get('reelsOnly');
    override = {
      feedUrl: qFeed || undefined,
      reelsOnly: qReels !== null ? qReels !== '0' : undefined,
    };
  }

  let provider = 'none';

  try {
    const result = await getInstagramReels(override);
    provider = result.provider;

    metric('instagram.feed.fetch', 1, {
      outcome: result.connected ? 'success' : 'unconfigured',
      provider,
    });

    const cacheHeader = (!noCache && result.connected && result.items.length > 0)
      ? 'public, s-maxage=600, stale-while-revalidate=3600'
      : 'no-store';

    return new Response(
      JSON.stringify({
        connected: result.connected,
        provider: result.provider,
        updatedAt: new Date().toISOString(),
        items: result.items,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': cacheHeader,
        },
      }
    );
  } catch (err) {
    console.error('GET /api/instagram error:', err);
    metric('instagram.feed.fetch', 1, { outcome: 'error', provider });

    return new Response(
      JSON.stringify({
        connected: false,
        error: 'No se pudo obtener el feed de Instagram',
        items: [],
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    );
  } finally {
    metric('instagram.feed.duration_ms', performance.now() - startedAt, { provider });
  }
}
