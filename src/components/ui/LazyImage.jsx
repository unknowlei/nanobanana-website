import React, { useState, useMemo, useEffect, useRef, memo } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getOptimizedUrl } from '../../utils/image';

export const LazyImage = memo(({ src, alt, className = '', imgClassName = '', width = 400, objectFit = 'cover', ...props }) => {
  const rawSrc = typeof src === 'string' ? src.trim() : '';
  const optimizedSrc = useMemo(() => getOptimizedUrl(rawSrc, width), [rawSrc, width]);

  const [useRawFallback, setUseRawFallback] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef(null);

  const activeSrc = useRawFallback ? rawSrc : (optimizedSrc || rawSrc);

  useEffect(() => {
    setUseRawFallback(false);
    setHasError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [rawSrc, optimizedSrc]);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [activeSrc]);

  const hasExplicitPosition = /\b(absolute|fixed|sticky)\b/.test(className);
  const wrapperClass = `${hasExplicitPosition ? '' : 'relative '}overflow-hidden bg-surface-muted ${className}`;

  if (!activeSrc || hasError) {
    return (
      <div className={`flex items-center justify-center text-ink-subtle ${wrapperClass}`}>
        <ImageIcon size={20} strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <div className={wrapperClass}>
      {!isLoaded && <div className="absolute inset-0 shimmer-surface z-10 pointer-events-none" />}
      <img
        ref={imgRef}
        src={activeSrc}
        alt={alt || ''}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (!useRawFallback && rawSrc && activeSrc !== rawSrc) {
            setUseRawFallback(true);
          } else {
            setHasError(true);
          }
        }}
        className={`w-full h-full ${objectFit === 'contain' ? 'object-contain' : 'object-cover'} transition-all duration-300 ease-out ${
          isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.02]'
        } ${imgClassName}`}
        {...props}
      />
    </div>
  );
});
