import { createToken, getCredentials, jsonResponse } from './_lib/auth.mjs';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { user, password } = getCredentials();
    if (body.user !== user || body.password !== password) {
      return jsonResponse({ error: 'Usuario o clave incorrectos' }, 401);
    }
    return jsonResponse({ token: createToken(user) });
  } catch (err) {
    console.error('POST /api/login error:', err);
    return jsonResponse({ error: 'Error interno' }, 500);
  }
}
