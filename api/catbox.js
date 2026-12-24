// Vercel Serverless Function - 稳定永久图床上传（主通道：GitHub uploads 独立媒体分支，自动防触发部署）
const GITHUB_REPO = (process.env.GITHUB_REPO || 'unknowlei/nanobanana-website').trim();
const GITHUB_UPLOAD_BRANCH = (process.env.GITHUB_UPLOAD_BRANCH || 'uploads').trim();
const FIREBASE_BUCKET = 'nano-banana-d0fe0.firebasestorage.app';

const ALLOWED_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif']);

const parseImageData = (raw) => {
  const match = typeof raw === 'string' ? raw.match(/^data:(image\/[\w.+-]+);base64,(.+)$/) : null;
  if (match) {
    const mime = match[1];
    let ext = (mime.split('/')[1] || 'png').toLowerCase().replace('jpeg', 'jpg');
    if (!ALLOWED_EXT.has(ext)) ext = 'png';
    return { mime, ext, base64: match[2].replace(/\s/g, '') };
  }
  return { mime: 'image/png', ext: 'png', base64: String(raw || '').replace(/\s/g, '') };
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { image } = req.body || {};
    if (!image) {
      return res.status(400).json({ success: false, error: 'No image provided' });
    }

    const { mime, ext, base64 } = parseImageData(image);
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length === 0) {
      return res.status(400).json({ success: false, error: 'Invalid image data' });
    }
    if (buffer.length > 4 * 1024 * 1024) {
      return res.status(413).json({ success: false, error: '图片过大，请压缩至 4MB 以内' });
    }

    const errors = {};

    // 通道 1（主通道）：上传至项目自有 GitHub 独立媒体分支 `uploads`（永久免费、不封 IP、不触发部署）
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    if (GITHUB_TOKEN) {
      try {
        const now = new Date();
        const ym = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
        const rand = Math.random().toString(36).slice(2, 10);
        const filePath = `images/${ym}/${Date.now()}_${rand}.${ext}`;
        const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}`;

        const ghRes = await fetch(apiUrl, {
          method: 'PUT',
          headers: {
            Authorization: `token ${GITHUB_TOKEN}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json',
            'User-Agent': 'NanobananaPromptBox/1.0',
          },
          body: JSON.stringify({
            message: `upload: ${filePath}`,
            content: base64,
            branch: GITHUB_UPLOAD_BRANCH,
          }),
        });

        if (ghRes.ok) {
          const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${GITHUB_UPLOAD_BRANCH}/${filePath}`;
          return res.status(200).json({ success: true, url: rawUrl, provider: 'github' });
        }
        const errJson = await ghRes.json().catch(() => ({}));
        errors.github = errJson?.message || `HTTP ${ghRes.status}`;
      } catch (e) {
        errors.github = e.message;
      }
    } else {
      errors.github = 'GITHUB_TOKEN not configured';
    }

    // 通道 2：Freeimage.host 兜底
    const freeimageKey = process.env.FREEIMAGE_API_KEY?.trim();
    if (freeimageKey) {
      try {
        const body = new URLSearchParams();
        body.append('key', freeimageKey);
        body.append('action', 'upload');
        body.append('source', base64);
        body.append('format', 'json');

        const fiRes = await fetch('https://freeimage.host/api/1/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'Mozilla/5.0 (compatible; NanobananaPromptBox/1.0)',
          },
          body: body.toString(),
        });
        const fiJson = await fiRes.json();
        const url = fiJson?.image?.url || fiJson?.image?.display_url;
        if (fiRes.ok && url && url.startsWith('http')) {
          return res.status(200).json({ success: true, url, provider: 'freeimage' });
        }
        errors.freeimage = fiJson?.error?.message || `HTTP ${fiRes.status}`;
      } catch (e) {
        errors.freeimage = e.message;
      }
    } else {
      errors.freeimage = 'FREEIMAGE_API_KEY not configured';
    }

    // 通道 3：Firebase Storage 兜底
    try {
      const fileName = `submissions/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${FIREBASE_BUCKET}/o?uploadType=media&name=${encodeURIComponent(fileName)}`;
      const fbRes = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': mime },
        body: buffer,
      });
      if (fbRes.ok) {
        const fbJson = await fbRes.json();
        const token = fbJson.downloadTokens;
        const publicUrl = token
          ? `https://firebasestorage.googleapis.com/v0/b/${FIREBASE_BUCKET}/o/${encodeURIComponent(fbJson.name)}?alt=media&token=${encodeURIComponent(token)}`
          : `https://firebasestorage.googleapis.com/v0/b/${FIREBASE_BUCKET}/o/${encodeURIComponent(fbJson.name)}?alt=media`;
        return res.status(200).json({ success: true, url: publicUrl, provider: 'firebase' });
      }
      errors.firebase = `HTTP ${fbRes.status}`;
    } catch (e) {
      errors.firebase = e.message;
    }

    // 通道 4：Catbox 兜底
    try {
      const formData = new FormData();
      formData.append('reqtype', 'fileupload');
      const blob = new Blob([buffer], { type: mime });
      formData.append('fileToUpload', blob, `image.${ext}`);

      const cbRes = await fetch('https://catbox.moe/user/api.php', {
        method: 'POST',
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        body: formData,
      });
      const text = (await cbRes.text()).trim();
      if (text.startsWith('https://')) {
        return res.status(200).json({ success: true, url: text, provider: 'catbox' });
      }
      errors.catbox = text;
    } catch (e) {
      errors.catbox = e.message;
    }

    return res.status(500).json({
      success: false,
      error: '所有图床通道上传均失败',
      details: errors,
    });
  } catch (error) {
    console.error('Image upload error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
}
