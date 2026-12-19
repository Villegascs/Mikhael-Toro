import path from 'node:path';
import { isAuthorized, jsonResponse } from './_lib/auth.mjs';
import { uploadImage } from './_lib/storage.mjs';

const ALLOWED_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
};

export async function POST(request) {
  if (!isAuthorized(request)) {
    return jsonResponse({ error: 'No autorizado' }, 401);
  }
  try {
    const url = new URL(request.url);
    const name = url.searchParams.get('name') || 'image.png';
    const ext = path.extname(name).toLowerCase();
    const contentType = ALLOWED_MIME[ext];
    if (!contentType) {
      return jsonResponse({ error: 'Tipo de archivo no permitido' }, 400);
    }
    const buf = Buffer.from(await request.arrayBuffer());
    const uploadedUrl = await uploadImage(name, buf, contentType);
    return jsonResponse({ url: uploadedUrl });
  } catch (err) {
    if (err.message === 'BLOB_NOT_CONFIGURED') {
      return jsonResponse(
        { error: 'Conecta Vercel Blob (Storage -> Blob) en el proyecto de Vercel para subir imágenes.' },
        503
      );
    }
    console.error('POST /api/upload error:', err);
    return jsonResponse({ error: 'Error subiendo imagen' }, 500);
  }
}
