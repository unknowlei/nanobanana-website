import { useState, useEffect } from 'react';
import { getOptimizedUrl } from '../utils/image';

export const useImageDimensions = (imageUrl) => {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0, aspectRatio: 1, orientation: 'square' });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!imageUrl) {
      setDimensions({ width: 0, height: 0, aspectRatio: 1, orientation: 'square' });
      setIsLoading(false);
      return;
    }

    let isActive = true;
    setIsLoading(true);
    const img = new Image();

    img.onload = () => {
      if (!isActive) return;
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      const aspectRatio = width / height;

      let orientation = 'square';
      if (aspectRatio > 1.2) orientation = 'landscape';
      else if (aspectRatio < 0.8) orientation = 'portrait';

      setDimensions({ width, height, aspectRatio, orientation });
      setIsLoading(false);
    };

    img.onerror = () => {
      if (!isActive) return;
      setDimensions({ width: 0, height: 0, aspectRatio: 1, orientation: 'square' });
      setIsLoading(false);
    };

    img.src = getOptimizedUrl(imageUrl, 1200) || imageUrl;

    return () => {
      isActive = false;
      img.onload = null;
      img.onerror = null;
      img.removeAttribute('src');
    };
  }, [imageUrl]);

  return { ...dimensions, isLoading };
};
