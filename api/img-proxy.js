// Vercel Serverless Function - 安全受限图片中转代理（带 503 重试与 Vercel 30天边缘缓存）
const ALLOWED_HOSTS = new Set([
  'i.ibb.co',
  'ibb.co',
  'files.catbox.moe',
  'catbox.moe',
  'raw.githubusercontent.com',
  'cdn.jsdelivr.net',
  'firebasestorage.googleapis.com',
  'iili.io',
  'freeimage.host',
  'images-ng.pixai.art',
  'image.karuichin.online',
]);

async function fetchWithRetry(url, retries = 2) {
  let lastResponse = null;
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timer);
      lastResponse = res;
      if (res.ok) return res;
      // 404/410 不再重试，直接返回
      if (res.status === 404 || res.status === 410) return res;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
    }
    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
    }
  }

  if (lastResponse) return lastResponse;
  throw lastError || new Error('Upstream fetch failed');
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).end('Method not allowed');
  }

  const rawUrl = typeof req.query?.url === 'string' ? req.query.url.trim() : '';
  if (!rawUrl) {
    return res.status(400).end('Missing url');
  }

  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return res.status(400).end('Invalid url');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return res.status(400).end('Unsupported protocol');
  }

  if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    return res.status(403).end('Host not allowed');
  }

  try {
    const upstream = await fetchWithRetry(parsed.toString(), 2);
    if (!upstream.ok) {
      // 仅对 404 做短缓存，避免 503 临时限流被长期缓存
      res.setHeader(
        'Cache-Control',
        upstream.status === 404 ? 'public, s-maxage=3600' : 'no-store'
      );
      return res.status(upstream.status).end(`Upstream HTTP ${upstream.status}`);
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    if (!contentType.toLowerCase().startsWith('image/') && !contentType.includes('octet-stream')) {
      return res.status(502).end('Not an image');
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', buffer.length);
    res.setHeader(
      'Cache-Control',
      'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800'
    );
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (req.method === 'HEAD') {
      return res.status(200).end();
    }
    return res.status(200).send(buffer);
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(504).end('Upstream timeout');
  }
}
