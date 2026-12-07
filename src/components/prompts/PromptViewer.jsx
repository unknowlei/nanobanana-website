import React, { useState, useEffect, useMemo, useRef, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, CopyPlus, Edit3, Trash2, Smile,
  FileText, MessageSquare, Copy, Check, Maximize2, ExternalLink, X, Image as ImageIcon
} from 'lucide-react';
import { getOptimizedUrl, getImageFallbackChain, handleImageFallback } from '../../utils/image';
import { copyTextToClipboard } from '../../utils/promptData';
import { useToast } from '../ui/ToastProvider';

export const PromptViewer = memo(({
  prompt,
  onSubmissionAction,
  orientation = 'landscape',
  isFromFavorite = false,
  onLocalAction,
}) => {
  const toast = useToast();
  const tags = Array.isArray(prompt.tags) ? prompt.tags : [];
  const mainImages = Array.isArray(prompt.images) && prompt.images.length > 0
    ? prompt.images
    : (prompt.image ? [prompt.image] : []);

  const [idx, setIdx] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imgFallbackStep, setImgFallbackStep] = useState(0);
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const imgRef = useRef(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    setIdx(0);
    setActiveTab(0);
    setCopied(false);
    setLightboxUrl(null);
  }, [prompt.id]);

  const useSideLayout = !isMobile && (orientation === 'portrait' || orientation === 'square');

  const currentImages = useMemo(() => {
    if (activeTab === 0) return mainImages;
    const variant = prompt.similar?.[activeTab - 1];
    if (variant && Array.isArray(variant.images) && variant.images.length > 0) {
      return variant.images;
    }
    return mainImages;
  }, [prompt, activeTab, mainImages]);

  useEffect(() => {
    if (activeTab !== 0) {
      const variant = prompt.similar?.[activeTab - 1];
      if (variant && Array.isArray(variant.images) && variant.images.length > 0) {
        setIdx(0);
      }
    }
  }, [activeTab, prompt.similar]);

  const safeIdx = currentImages.length > 0 ? Math.min(idx, currentImages.length - 1) : 0;
  const activeImageRawUrl = currentImages[safeIdx] || '';
  const activeImageChain = useMemo(
    () => getImageFallbackChain(activeImageRawUrl, 1200),
    [activeImageRawUrl]
  );
  const activeImageSrc = activeImageChain[imgFallbackStep] || activeImageRawUrl;

  // Ensure cached images immediately appear loaded
  useEffect(() => {
    setImgFallbackStep(0);
    setImgError(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [activeImageRawUrl]);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImgLoaded(true);
    }
  }, [activeImageSrc]);

  useEffect(() => {
    if (currentImages.length <= 1) return;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        setIdx((p) => (p - 1 + currentImages.length) % currentImages.length);
      } else if (e.key === 'ArrowRight') {
        setIdx((p) => (p + 1) % currentImages.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentImages.length]);

  const currentContent = useMemo(() => {
    if (activeTab === 0) return prompt.content || '';
    return prompt.similar?.[activeTab - 1]?.content || '';
  }, [prompt, activeTab]);

  const currentContributor = useMemo(() => {
    if (activeTab === 0) return prompt.contributor;
    return prompt.similar?.[activeTab - 1]?.contributor;
  }, [prompt, activeTab]);

  const currentNotes = useMemo(() => {
    if (activeTab === 0) return prompt.notes || '';
    return prompt.similar?.[activeTab - 1]?.notes || '';
  }, [prompt, activeTab]);

  const handleCopyPrompt = async () => {
    const ok = await copyTextToClipboard(currentContent);
    if (ok) {
      setCopied(true);
      toast.success('提示词已复制到剪贴板');
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error('复制失败，请手动选中复制');
    }
  };

  const handleDoubleClick = () => {
    if (activeImageRawUrl) {
      window.open(activeImageRawUrl, '_blank');
    }
  };

  const imageSection = currentImages.length > 0 ? (
    <div
      className="relative w-full bg-surface-muted rounded-2xl overflow-hidden border border-line flex items-center justify-center group"
      style={{
        minHeight: useSideLayout ? '320px' : '220px',
        maxHeight: 'var(--adaptive-image-max-height, 68vh)',
      }}
    >
      {!imgLoaded && !imgError && (
        <div className="absolute inset-0 shimmer-surface z-10 pointer-events-none" />
      )}

      {imgError ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-ink-subtle">
          <ImageIcon size={24} />
          <span className="font-mono text-xs">图片加载失败</span>
        </div>
      ) : (
        <img
          ref={imgRef}
          src={activeImageSrc}
          alt={prompt.title || '预览图'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            if (imgFallbackStep + 1 < activeImageChain.length) {
              setImgFallbackStep((prev) => prev + 1);
            } else {
              setImgError(true);
            }
          }}
          onDoubleClick={handleDoubleClick}
          title="双击查看原图"
          className={`block max-w-full w-auto h-auto object-contain cursor-zoom-in transition-all duration-300 ${
            imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.985]'
          }`}
          style={{ maxHeight: 'var(--adaptive-image-max-height, 68vh)' }}
        />
      )}

      {/* Top-right floating zoom & open original controls */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          type="button"
          onClick={() => setLightboxUrl(activeImageRawUrl)}
          className="p-2 rounded-xl bg-black/55 hover:bg-black/75 text-white backdrop-blur-md transition-colors"
          title="全屏预览"
        >
          <Maximize2 size={14} />
        </button>
        <a
          href={activeImageRawUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 rounded-xl bg-black/55 hover:bg-black/75 text-white backdrop-blur-md transition-colors"
          title="新标签打开原图"
        >
          <ExternalLink size={14} />
        </a>
      </div>

      {currentImages.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e?.stopPropagation();
              setIdx((p) => (p - 1 + currentImages.length) % currentImages.length);
            }}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-30"
            aria-label="上一张"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e?.stopPropagation();
              setIdx((p) => (p + 1) % currentImages.length);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-30"
            aria-label="下一张"
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md z-30">
            {currentImages.map((_, i) => (
              <button
                type="button"
                key={i}
                onClick={() => setIdx(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === safeIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'
                }`}
                aria-label={`切换到第 ${i + 1} 张`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  ) : (
    <div className="w-full h-48 bg-surface-muted rounded-2xl border border-line flex items-center justify-center text-ink-subtle text-xs font-mono">
      NO PREVIEW IMAGE
    </div>
  );

  const contentSection = (
    <div className={`space-y-4 ${useSideLayout ? 'flex-1 min-w-0 flex flex-col' : ''}`}>
      {/* Tags & Action Buttons */}
      <div className={`flex flex-wrap items-center justify-between gap-3 ${isMobile ? 'gap-2' : ''}`}>
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) =>
            typeof t === 'string' ? (
              <span
                key={t}
                className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/20"
              >
                <span className="font-mono opacity-60 mr-0.5">#</span>
                {t}
              </span>
            ) : null
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {isFromFavorite ? (
            <>
              <button
                type="button"
                onClick={() => onLocalAction && onLocalAction('local-variant', prompt)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
              >
                <CopyPlus size={13} />
                添加变体
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 0) {
                    onLocalAction && onLocalAction('local-edit', prompt);
                  } else {
                    const variant = prompt.similar?.[activeTab - 1];
                    if (variant) {
                      onLocalAction &&
                        onLocalAction('local-edit-variant', {
                          ...prompt,
                          variantIndex: activeTab - 1,
                          variantData: variant,
                        });
                    }
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-banana-soft text-banana-ink border border-banana/30 hover:bg-banana/20 transition-colors"
              >
                <Edit3 size={13} />
                {activeTab === 0 ? '编辑' : '编辑变体'}
              </button>
              <button
                type="button"
                onClick={() => onLocalAction && onLocalAction('local-delete', prompt)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 size={13} />
                删除本地
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSubmissionAction('variant', prompt)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/25 hover:bg-accent hover:text-white dark:hover:text-slate-950 transition-all"
              >
                <CopyPlus size={13} />
                投稿变体
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 0) {
                    onSubmissionAction('edit', prompt);
                  } else {
                    const variant = prompt.similar?.[activeTab - 1];
                    if (variant) {
                      onSubmissionAction('edit-variant', {
                        ...prompt,
                        variantIndex: activeTab - 1,
                        variantData: variant,
                      });
                    }
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-surface-muted text-ink-muted hover:text-ink border border-line hover:border-line-strong transition-all"
              >
                <Edit3 size={13} />
                {activeTab === 0 ? '修改投稿' : '修改变体'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Contributor Pill */}
      {currentContributor && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-muted border border-line text-xs font-semibold text-ink-muted w-fit">
          <Smile size={14} className="text-accent" />
          <span>投稿人：{currentContributor}</span>
        </div>
      )}

      {/* Prompt Content Block with One-Click Copy */}
      <div className={currentNotes ? '' : 'flex-1 flex flex-col min-h-0'}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="font-mono text-[11px] font-semibold text-ink-subtle tracking-wider flex items-center gap-1.5 uppercase">
            <FileText size={12} />
            <span>Prompt Content</span>
            <span className="text-[10px] opacity-70">({currentContent.length} 字)</span>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={handleCopyPrompt}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-sm ${
              copied ? 'bg-emerald-500 text-white' : 'bg-cta text-cta-ink hover:opacity-90'
            }`}
          >
            {copied ? <Check size={13} strokeWidth={2.6} /> : <Copy size={13} />}
            <span>{copied ? '已复制' : '一键复制'}</span>
          </motion.button>
        </div>

        <div
          className={`bg-surface-muted/85 rounded-2xl font-mono border border-line select-all text-ink leading-relaxed whitespace-pre-wrap overflow-y-auto custom-scrollbar ${
            isMobile ? 'p-3.5 text-xs' : 'p-4 text-[13px]'
          } ${
            currentNotes
              ? isMobile
                ? 'max-h-[160px]'
                : 'max-h-[220px]'
              : isMobile
              ? 'flex-1 min-h-[110px] max-h-[260px]'
              : 'flex-1 min-h-[160px] max-h-[420px]'
          }`}
        >
          {currentContent}
        </div>
      </div>

      {/* Author Notes */}
      {currentNotes && (
        <div>
          <div className="font-mono text-[11px] font-semibold text-banana-ink mb-1.5 tracking-wider flex items-center gap-1.5">
            <MessageSquare size={12} />
            作者备注
          </div>
          <div
            className={`bg-banana-soft rounded-xl font-sans border border-banana/30 text-banana-ink leading-relaxed whitespace-pre-wrap overflow-y-auto custom-scrollbar ${
              isMobile ? 'p-2.5 text-xs max-h-[85px]' : 'p-3.5 text-[13px] max-h-[110px]'
            }`}
          >
            {currentNotes}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className={`space-y-4 ${isMobile ? 'space-y-3' : ''}`}>
      {prompt.similar && prompt.similar.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar border-b border-line">
          <button
            type="button"
            onClick={() => setActiveTab(0)}
            className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 0 ? 'text-cta-ink' : 'text-ink-muted hover:text-ink bg-surface-muted/70'
            }`}
          >
            {activeTab === 0 && (
              <motion.span
                layoutId="viewer-variant-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-full bg-cta shadow-sm"
              />
            )}
            <span className="relative z-10">主提示词</span>
          </button>

          {prompt.similar.map((_, i) => {
            const isTabActive = activeTab === i + 1;
            return (
              <button
                type="button"
                key={i}
                onClick={() => setActiveTab(i + 1)}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  isTabActive ? 'text-white dark:text-slate-950' : 'text-ink-muted hover:text-ink bg-surface-muted/70'
                }`}
              >
                {isTabActive && (
                  <motion.span
                    layoutId="viewer-variant-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-accent shadow-sm"
                  />
                )}
                <span className="relative z-10">变体 {i + 1}</span>
              </button>
            );
          })}
        </div>
      )}

      {useSideLayout ? (
        <div className="flex gap-6 items-start" style={{ minHeight: 'var(--adaptive-image-max-height, 360px)' }}>
          <div className="flex-shrink-0" style={{ width: 'var(--adaptive-image-width, 45%)' }}>
            {imageSection}
          </div>
          {contentSection}
        </div>
      ) : (
        <>
          {imageSection}
          {contentSection}
        </>
      )}

      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxUrl(null)}
            className="fixed inset-0 z-[10500] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
              aria-label="关闭大图"
            >
              <X size={20} />
            </button>
            <motion.img
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              src={getOptimizedUrl(lightboxUrl, 1600) || lightboxUrl}
              onError={(e) => handleImageFallback(e, lightboxUrl)}
              referrerPolicy="no-referrer"
              alt={prompt.title}
              className="max-w-[95vw] max-h-[92vh] object-contain rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
