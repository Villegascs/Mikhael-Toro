import fs from 'node:fs';
import path from 'node:path';
import { put, list } from '@vercel/blob';

const CONTENT_BLOB_PATH = 'site/content.json';

function readDefaultContent() {
  try {
    const file = path.join(process.cwd(), 'data', 'content.json');
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {
      gallery: { left: '2021', right: 'Nacional\nde Downhill\n(Venezuela)', images: ['/img/about.png'] },
      career: { title: 'CAREER\nHIGHLIGHTS', subtitle: '3× Venezuelan National Champion', image: '/img/about.png' },
      logos: [],
    };
  }
}

export function hasBlobStorage() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export async function readContent() {
  if (hasBlobStorage()) {
    try {
      const { blobs } = await list({ prefix: CONTENT_BLOB_PATH, limit: 1 });
      const match = blobs.find(b => b.pathname === CONTENT_BLOB_PATH) || blobs[0];
      if (match?.url) {
        const res = await fetch(match.url, { cache: 'no-store' });
        if (res.ok) return await res.json();
      }
    } catch (err) {
      console.error('Error leyendo content.json desde Vercel Blob:', err);
    }
  }
  return readDefaultContent();
}

export async function writeContent(data) {
  if (!hasBlobStorage()) {
    throw new Error('BLOB_NOT_CONFIGURED');
  }
  await put(CONTENT_BLOB_PATH, JSON.stringify(data, null, 2), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

export async function uploadImage(filename, buffer, contentType) {
  if (!hasBlobStorage()) {
    throw new Error('BLOB_NOT_CONFIGURED');
  }
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const blob = await put(`uploads/${safeName}`, buffer, {
    access: 'public',
    addRandomSuffix: true,
    contentType,
  });
  return blob.url;
}
