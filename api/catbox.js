// Vercel Serverless Function - 多通道永久图床上传（绕过国内客户端限制与单图床封禁）
const FREEIMAGE_API_KEY = process.env.FREEIMAGE_API_KEY || '6d207e02198a847aa98d0a2a901485a5';
const FIREBASE_BUCKET = 'nano-banana-d0fe0.firebasestorage.app';

const parseImageData = (raw) => {
  const match = typeof raw === 'string' ? raw.match(/^data:(image\/[\w.+-]+);base64,(.+)$/) : null;
  if (match) {
    const mime = match[1];
    const ext = mime.split('/')[1]?.replace('jpeg', 'jpg').replace('svg+xml', 'svg') || 'png';
    return { mime, ext, base64: match[2] };
  }
  return { mime: 'image/png', ext: 'png', base64: String(raw || '') };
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
    const errors = {};

    // 通道 1: Freeimage.host (iili.io 永久直链，对 Vercel 机房稳定兼容且完美适配 wsrv.nl)
    try {
      const body = new URLSearchParams();
      body.append('key', FREEIMAGE_API_KEY);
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

    // 通道 2: Firebase Storage REST API (项目自有存储桶)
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

    // 通道 3: Catbox.moe (带标准请求头尝试)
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

    // 通道 4: 自定义环境变量 ImgBB Key（若站长后续在 Vercel 配置了新 Key）
    if (process.env.IMGBB_API_KEY) {
      try {
        const imgbbBody = new URLSearchParams();
        imgbbBody.append('image', base64);
        const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${process.env.IMGBB_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: imgbbBody.toString(),
        });
        const imgbbJson = await imgbbRes.json();
        if (imgbbJson?.success && imgbbJson?.data?.url) {
          return res.status(200).json({ success: true, url: imgbbJson.data.url, provider: 'imgbb' });
        }
        errors.imgbb = imgbbJson?.error?.message || `HTTP ${imgbbRes.status}`;
      } catch (e) {
        errors.imgbb = e.message;
      }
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
