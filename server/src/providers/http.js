// Small fetch helpers shared by the platform providers.
export class ProviderError extends Error {
  constructor(platform, message, { status, body, authExpired = false } = {}) {
    super(`${platform}: ${message}`);
    this.platform = platform;
    this.status = status;
    this.body = body;
    this.authExpired = authExpired;
  }
}

function describe(body) {
  if (!body) return '';
  if (typeof body === 'string') return body.slice(0, 300);
  const e = body.error;
  return (
    e?.message || body.error_description || body.message || body.detail || (typeof e === 'string' ? e : '') || body.title || JSON.stringify(body).slice(0, 300)
  );
}

export async function request(platform, url, { method = 'GET', headers = {}, json, form, body, raw = false } = {}) {
  const init = { method, headers: { Accept: 'application/json', ...headers } };
  if (json !== undefined) {
    init.body = JSON.stringify(json);
    init.headers['Content-Type'] = 'application/json';
  } else if (form !== undefined) {
    init.body = new URLSearchParams(Object.entries(form).filter(([, v]) => v != null)).toString();
    init.headers['Content-Type'] = 'application/x-www-form-urlencoded';
  } else if (body !== undefined) {
    init.body = body;
  }
  let res;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(60_000) });
  } catch (err) {
    throw new ProviderError(platform, `network error: ${err.message}`);
  }
  if (raw && res.ok) return res;
  const text = await res.text();
  let data = text;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    /* keep text */
  }
  if (!res.ok) {
    throw new ProviderError(platform, `${res.status} ${describe(data)}`.trim(), {
      status: res.status,
      body: data,
      authExpired: res.status === 401,
    });
  }
  return { data, headers: res.headers, status: res.status };
}

const MAX_MEDIA_BYTES = Number(process.env.MAX_MEDIA_BYTES || 256 * 1024 * 1024);

// Downloads media from a public URL so it can be uploaded to a platform that does not fetch URLs itself.
export async function downloadMedia(platform, url) {
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(120_000) });
  } catch (err) {
    throw new ProviderError(platform, `could not download media: ${err.message}`);
  }
  if (!res.ok) throw new ProviderError(platform, `could not download media (${res.status})`);
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_MEDIA_BYTES) throw new ProviderError(platform, 'media file is too large');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_MEDIA_BYTES) throw new ProviderError(platform, 'media file is too large');
  return { buffer: buf, contentType: res.headers.get('content-type') || 'application/octet-stream' };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
