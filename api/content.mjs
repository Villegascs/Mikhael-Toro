import { isAuthorized, jsonResponse } from './_lib/auth.mjs';
import { readContent, writeContent } from './_lib/storage.mjs';

export async function GET() {
  try {
    const data = await readContent();
    return jsonResponse(data);
  } catch (err) {
    console.error('GET /api/content error:', err);
    return jsonResponse({ error: 'Error cargando contenido' }, 500);
  }
}

export async function PUT(request) {
  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'No autorizado' }, 401);
  }
  try {
    const data = await request.json();
    await writeContent(data);
    return jsonResponse({ ok: true });
  } catch (err) {
    if (err.message === 'BLOB_NOT_CONFIGURED') {
      return jsonResponse(
        { error: 'Conecta Vercel Blob (Storage -> Blob) en el proyecto de Vercel para guardar cambios desde /admin.' },
        503
      );
    }
    console.error('PUT /api/content error:', err);
    return jsonResponse({ error: 'Error guardando contenido' }, 500);
  }
}
