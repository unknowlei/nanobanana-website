import React, { useState, useMemo, useEffect, useRef, memo } from 'react';
import { Image as ImageIcon, RefreshCw } from 'lucide-react';
import { getImageFallbackChain } from '../../utils/image';

export const LazyImage = memo(({ src, alt, className = '', imgClassName = '', width = 400, objectFit = 'cover', ...props }) => {
  const rawSrc = typeof src === 'string' ? src.trim() : '';
  const chain = useMemo(() => getImageFallbackChain(rawSrc, width), [rawSrc, width]);

  const [stepIndex, setStepIndex] = useState(0);
  const [retrySeed, setRetrySeed] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef(null);

  const activeSrc = chain[stepIndex] || '';

  useEffect(() => {
    setStepIndex(0);
    setHasError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [rawSrc, width, retrySeed]);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setIsLoaded(true);
    }
  }, [activeSrc]);

  const hasExplicitPosition = /\b(absolute|fixed|sticky)\b/.test(className);
  const wrapperClass = `${hasExplicitPosition ? '' : 'relative '}overflow-hidden bg-surface-muted ${className}`;

  if (!activeSrc || hasError) {
    return (
      <div className={`flex flex-col items-center justify-center gap-1.5 text-ink-subtle ${wrapperClass}`}>
        <ImageIcon size={20} strokeWidth={1.6} />
        {rawSrc && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setRetrySeed((n) => n + 1);
            }}
            className="pointer-events-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface/90 border border-line text-ink-muted hover:text-ink transition-colors"
            title="原图床繁忙或已失效，点击重试加载"
          >
            <RefreshCw size={9} />
            重试
          </button>
        )}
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
          if (stepIndex + 1 < chain.length) {
            setStepIndex((prev) => prev + 1);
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
