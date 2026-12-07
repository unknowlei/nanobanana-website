// Vercel Serverless Function - Catbox 图床上传（失败时自动服务端回退至 ImgBB）
const IMGBB_API_KEY = process.env.IMGBB_API_KEY || 'd24f035fac70f7c113badcb1f800b248';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { image } = req.body || {};

    if (!image) {
      return res.status(400).json({ success: false, error: 'No image provided' });
    }

    const base64Data = image.replace(/^data:image\/[\w.+-]+;base64,/, '');

    // 1. 优先尝试 Catbox
    let catboxDetails = '';
    try {
      const formData = new FormData();
      formData.append('reqtype', 'fileupload');
      const buffer = Buffer.from(base64Data, 'base64');
      const blob = new Blob([buffer], { type: 'image/png' });
      formData.append('fileToUpload', blob, 'image.png');

      const response = await fetch('https://catbox.moe/user/api.php', {
        method: 'POST',
        body: formData,
      });
      const text = (await response.text()).trim();
      if (text.startsWith('https://')) {
        return res.status(200).json({ success: true, url: text, provider: 'catbox' });
      }
      catboxDetails = text;
    } catch (catboxErr) {
      catboxDetails = catboxErr.message;
    }

    // 2. Catbox 拒绝/失败时，直接从 Vercel 服务端回退到 ImgBB（绕过国内客户端直连限制）
    const imgbbBody = new URLSearchParams();
    imgbbBody.append('image', base64Data);

    const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: imgbbBody.toString(),
    });
    const imgbbJson = await imgbbRes.json();

    if (imgbbJson?.success && imgbbJson?.data?.url) {
      return res.status(200).json({
        success: true,
        url: imgbbJson.data.url,
        provider: 'imgbb',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Image upload failed',
      details: { catbox: catboxDetails, imgbb: imgbbJson?.error || 'unknown' },
    });
  } catch (error) {
    console.error('Image upload error:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
}
