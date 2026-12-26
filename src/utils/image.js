import { uploadImageToFirebase } from '../firebase';
import { byteLength, SYNC_LIMIT } from '../../lib/catalog-sync.js';

export const IMGBB_API_KEY = "d24f035fac70f7c113badcb1f800b248";

export const getOptimizedUrl = (url, width = 400) => {
  if (!url || typeof url !== 'string') return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) return trimmed;
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return null;
  if (trimmed.includes('wsrv.nl') || trimmed.includes('/api/img-proxy')) return trimmed;
  return `https://wsrv.nl/?url=${encodeURIComponent(trimmed)}&w=${width}&q=90&output=webp`;
};

export const getPhotonUrl = (url, width = 600) => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return null;
  // Photon (i0.wp.com) does not handle query-string URLs (like Firebase ?alt=media&token=...) reliably
  if (trimmed.includes('?') || trimmed.includes('wsrv.nl') || trimmed.includes('wp.com')) return null;
  const stripped = trimmed.replace(/^https?:\/\//, '');
  return `https://i0.wp.com/${stripped}?w=${width}&quality=88`;
};

export const getVercelProxyUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return null;
  return `/api/img-proxy?url=${encodeURIComponent(trimmed)}`;
};

export const getImageFallbackChain = (url, width = 600) => {
  if (!url || typeof url !== 'string') return [];
  const trimmed = url.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) return [trimmed];
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return [];

  const chain = [];
  const wsrv = getOptimizedUrl(trimmed, width);
  if (wsrv) chain.push(wsrv);

  const photon = getPhotonUrl(trimmed, width);
  if (photon) chain.push(photon);

  const proxy = getVercelProxyUrl(trimmed);
  if (proxy) chain.push(proxy);

  chain.push(trimmed);
  return Array.from(new Set(chain));
};

export const handleImageFallback = (e, rawUrl, width = 400) => {
  const img = e?.currentTarget;
  if (!img || !rawUrl) return;
  const chain = getImageFallbackChain(rawUrl, width);
  if (chain.length === 0) return;

  const currentStep = parseInt(img.dataset.fallbackStep || '0', 10);
  const nextStep = currentStep + 1;
  if (nextStep < chain.length) {
    img.dataset.fallbackStep = String(nextStep);
    img.src = chain[nextStep];
  }
};

export const compressImage = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      if (file.size < 1.0 * 1024 * 1024) {
        resolve(event.target.result);
        return;
      }
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const MAX_WIDTH = 1600;
        let width = img.width;
        let height = img.height;
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
    };
  });
};

export const uploadImageWithFallback = async (file) => {
  const fullBase64 = await compressImage(file);

  // 1. 优先走 Vercel 服务端多通道接口（Freeimage -> Firebase Storage -> Catbox），国内免代理直达
  try {
    const body = JSON.stringify({ image: fullBase64 });
    if (byteLength(body) > SYNC_LIMIT) throw new Error('Image payload exceeds server request limit; using direct storage fallback');
    const res = await fetch('/api/catbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    const json = await res.json();
    if (json.success && json.url) {
      return { success: true, url: json.url };
    }
  } catch (e) {
    console.warn('Server upload API failed, falling back to Firebase Storage', e);
  }

  // 2. 前端兜底：Firebase Storage SDK
  try {
    const fbResult = await uploadImageToFirebase(file, 'submissions');
    if (fbResult?.success && fbResult.url) {
      return { success: true, url: fbResult.url };
    }
  } catch (e) {
    console.warn('Firebase Storage fallback failed', e);
  }

  // 3. 最终兜底：直连 ImgBB
  try {
    const base64Body = fullBase64.split(',')[1];
    const formData = new FormData();
    formData.append('image', base64Body);
    const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    if (json.success && json.data?.url) {
      return { success: true, url: json.data.url };
    }
  } catch (e) {
    console.warn('ImgBB fallback failed', e);
  }

  return { success: false, error: '上传失败，请稍后重试或改用粘贴图片链接' };
};

export const getAdaptiveModalStyle = (orientation, aspectRatio) => {
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
  const isMobile = viewportWidth < 768;
  const viewportPadding = isMobile ? 12 : 24;
  const modalPadding = isMobile ? 16 : 24;
  const useSideLayout = !isMobile && (orientation === 'portrait' || orientation === 'square');

  if (useSideLayout) {
    const maxAvailableHeight = viewportHeight - viewportPadding * 2 - modalPadding * 2 - 80;
    let calculatedImageHeight = Math.min(maxAvailableHeight * 0.95, 800);
    let calculatedImageWidth = calculatedImageHeight * aspectRatio;
    const minContentWidth = 370;
    const maxAvailableWidth = viewportWidth - viewportPadding * 2;
    const maxImageWidth = (maxAvailableWidth - modalPadding * 2) * 0.55;

    if (calculatedImageWidth > maxImageWidth) {
      calculatedImageWidth = maxImageWidth;
      calculatedImageHeight = calculatedImageWidth / aspectRatio;
    }

    let modalWidth = calculatedImageWidth + minContentWidth + modalPadding * 3;
    const maxModalWidth = Math.min(maxAvailableWidth, 1400);
    modalWidth = Math.min(modalWidth, maxModalWidth);
    modalWidth = Math.max(modalWidth, 720);

    return {
      maxWidth: `${modalWidth}px`,
      width: 'auto',
      '--adaptive-image-max-height': `${Math.max(calculatedImageHeight, 300)}px`,
      '--adaptive-layout': 'side',
      '--adaptive-image-width': `${calculatedImageWidth}px`,
    };
  }

  const fixedContentHeight = isMobile ? 200 : 260;
  const maxAvailableImageHeight = viewportHeight - viewportPadding * 2 - fixedContentHeight - modalPadding * 2;
  const maxAvailableWidth = viewportWidth - viewportPadding * 2;
  const maxImageHeightLimit = isMobile ? 400 : 700;

  let calculatedImageHeight = Math.min(maxAvailableImageHeight, maxImageHeightLimit);
  let calculatedImageWidth = calculatedImageHeight * aspectRatio;

  if (calculatedImageWidth > maxAvailableWidth - modalPadding * 2) {
    calculatedImageWidth = maxAvailableWidth - modalPadding * 2;
    calculatedImageHeight = calculatedImageWidth / aspectRatio;
  }

  const imageAreaExtraPadding = isMobile ? 16 : 32;
  let modalWidth = calculatedImageWidth + modalPadding * 2 + imageAreaExtraPadding;
  const minModalWidth = isMobile ? 280 : 520;
  modalWidth = Math.max(modalWidth, minModalWidth);
  const maxModalWidth = Math.min(maxAvailableWidth, 1400);
  modalWidth = Math.min(modalWidth, maxModalWidth);

  return {
    maxWidth: isMobile ? '100%' : `${modalWidth}px`,
    width: isMobile ? '100%' : 'auto',
    '--adaptive-image-max-height': `${Math.max(calculatedImageHeight, isMobile ? 200 : 300)}px`,
    '--adaptive-layout': 'stack',
    '--is-mobile': isMobile ? 'true' : 'false',
  };
};
