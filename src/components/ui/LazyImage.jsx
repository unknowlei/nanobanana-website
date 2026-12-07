import React, { useState, useMemo, useEffect, useRef, memo } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getOptimizedUrl } from '../../utils/image';

export const LazyImage = memo(({ src, alt, className = '', imgClassName = '', width = 400, objectFit = 'cover', ...props }) => {
  const optimizedSrc = useMemo(() => getOptimizedUrl(src, width), [src, width]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setHasError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [optimizedSrc]);

  if (!optimizedSrc || hasError) {
    return (
      <div className={`flex items-center justify-center bg-surface-muted text-ink-subtle ${className}`}>
        <ImageIcon size={20} strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-surface-muted ${className}`}>
      {!isLoaded && <div className="absolute inset-0 shimmer-surface z-10 pointer-events-none" />}
      <img
        ref={imgRef}
        src={optimizedSrc}
        alt={alt || ''}
        loading="lazy"
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`w-full h-full ${objectFit === 'contain' ? 'object-contain' : 'object-cover'} transition-all duration-500 ease-out ${
          isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]'
        } ${imgClassName}`}
        {...props}
      />
    </div>
  );
});
