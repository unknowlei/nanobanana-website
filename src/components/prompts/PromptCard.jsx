import React, { useState, useEffect, useRef, memo } from 'react';
import { motion } from 'framer-motion';
import { Image as ImageIcon, Layers, Heart, EyeOff, Check, Square, Copy } from 'lucide-react';
import { LazyImage } from '../ui/LazyImage';
import { copyTextToClipboard } from '../../utils/promptData';
import { useToast } from '../ui/ToastProvider';

export const PromptCard = memo(({
  prompt,
  isAdmin,
  draggedItem,
  dragOverTarget,
  handleDragStart,
  handleDragEnd,
  handleDragOver,
  handleDragEnter,
  handleDrop,
  onClick,
  isFavorite,
  onToggleFavorite,
  isNew,
  isSelected = false,
  onToggleSelect = null,
  onBlacklist = null,
}) => {
  const toast = useToast();
  const tags = Array.isArray(prompt.tags) ? prompt.tags : [];
  const images = Array.isArray(prompt.images) && prompt.images.length > 0
    ? prompt.images
    : (prompt.image ? [prompt.image] : []);

  const [currentImgIdx, setCurrentImgIdx] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const hoverTimeout = useRef(null);
  const cardRef = useRef(null);

  const handleMouseEnter = () => {
    hoverTimeout.current = setTimeout(() => setIsHovering(true), 220);
  };

  const handleMouseLeave = () => {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    setIsHovering(false);
    setCurrentImgIdx(0);
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  useEffect(() => {
    if (images.length <= 1 || !isHovering) return;
    const interval = setInterval(() => {
      setCurrentImgIdx((prev) => (prev + 1) % images.length);
    }, 1250);
    return () => clearInterval(interval);
  }, [images.length, isHovering]);

  useEffect(() => {
    return () => {
      if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    };
  }, []);

  const handleQuickCopy = async (e) => {
    e.stopPropagation();
    const ok = await copyTextToClipboard(prompt.content || '');
    if (ok) {
      setJustCopied(true);
      toast.success(`已复制「${prompt.title || '提示词'}」`);
      setTimeout(() => setJustCopied(false), 1600);
    } else {
      toast.error('复制失败，请手动打开复制');
    }
  };

  const isDragTarget = dragOverTarget === prompt.id && draggedItem?.type === 'PROMPT';
  const isBeingDragged = draggedItem?.data?.id === prompt.id;

  return (
    <div
      ref={cardRef}
      draggable={isAdmin}
      onDragStart={(e) => handleDragStart(e, 'PROMPT', prompt)}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragEnter={(e) => handleDragEnter(e, prompt.id)}
      onDrop={(e) => handleDrop(e, prompt.id, 'PROMPT')}
      onClick={(e) => {
        e.stopPropagation();
        onClick(prompt);
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      className={`card-spotlight card-visibility gpu-accelerated group bg-surface rounded-2xl overflow-hidden cursor-pointer aspect-[3/4] flex flex-col relative border transition-all duration-300 ease-out ${
        isDragTarget
          ? 'border-accent ring-2 ring-accent/40 scale-[1.03] z-20 shadow-float'
          : isSelected
          ? 'border-emerald-500 ring-2 ring-emerald-500/30 shadow-gallery-hover'
          : 'border-line shadow-gallery hover:shadow-gallery-hover hover:-translate-y-1 hover:border-line-strong'
      } ${isBeingDragged ? 'opacity-35 grayscale' : ''}`}
    >
      {/* Admin Multi-Select Checkbox */}
      {isAdmin && onToggleSelect && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(prompt.id);
          }}
          className={`absolute top-2.5 left-2.5 z-30 w-7 h-7 rounded-full border flex items-center justify-center shadow-sm transition-all ${
            isSelected
              ? 'bg-emerald-500 text-white border-emerald-500 scale-105'
              : 'bg-surface/90 text-ink-muted border-line hover:text-emerald-500 hover:border-emerald-400'
          }`}
          title={isSelected ? '取消选择' : '选择提示词'}
        >
          {isSelected ? <Check size={14} strokeWidth={2.6} /> : <Square size={13} />}
        </button>
      )}

      {/* Artwork Frame */}
      <div className="flex-1 bg-surface-muted relative overflow-hidden">
        {images.length > 0 ? (
          <>
            <LazyImage
              src={images[currentImgIdx]}
              width={600}
              alt={prompt.title}
              className="absolute inset-0 w-full h-full pointer-events-none"
              imgClassName="group-hover:scale-[1.035] transition-transform duration-500 ease-out"
            />

            {/* Soft top gradient for legibility of badges */}
            <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            {/* Multi-image Segmented Story Progress Bar */}
            {images.length > 1 && (
              <div
                className={`absolute top-2 left-2.5 right-2.5 flex gap-1 z-20 transition-opacity duration-300 pointer-events-none ${
                  isHovering ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {images.slice(0, 8).map((_, idx) => (
                  <div key={idx} className="h-[2.5px] flex-1 rounded-full bg-white/30 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-white transition-all duration-300 ${
                        idx === currentImgIdx ? 'w-full' : idx < currentImgIdx ? 'w-full opacity-60' : 'w-0'
                      }`}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Multi-image count pill */}
            {images.length > 1 && (
              <div className="absolute bottom-2.5 left-2.5 bg-black/55 backdrop-blur-md text-white font-mono text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm pointer-events-none">
                <Layers size={10} />
                <span>
                  {currentImgIdx + 1}/{images.length}
                </span>
              </div>
            )}

            {/* Variant Badge */}
            {prompt.similar && prompt.similar.length > 0 && (
              <div className="absolute top-2.5 right-2.5 bg-ink/80 dark:bg-black/75 backdrop-blur-md text-white font-mono text-[10px] px-2 py-0.5 rounded-full font-semibold shadow-sm border border-white/15 pointer-events-none">
                +{prompt.similar.length} 变体
              </div>
            )}

            {/* NEW Badge */}
            {isNew && (
              <div className="absolute top-2.5 left-2.5 z-20 bg-emerald-500 text-white font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full shadow-sm tracking-wider pointer-events-none">
                NEW
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-ink-subtle gap-2 pointer-events-none">
            <div className="p-3 rounded-2xl bg-surface border border-line">
              <ImageIcon size={18} strokeWidth={1.6} />
            </div>
            <span className="font-mono text-[10px]">NO PREVIEW</span>
          </div>
        )}

        {/* Hover Floating Quick-Action Pill on Artwork Corner (never squeezes footer tags) */}
        <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={handleQuickCopy}
            className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center shadow-sm border border-white/15 transition-colors ${
              justCopied
                ? 'bg-emerald-500 text-white'
                : 'bg-black/55 hover:bg-black/75 text-white'
            }`}
            title="快捷复制提示词"
          >
            {justCopied ? <Check size={12} strokeWidth={2.6} /> : <Copy size={12} />}
          </motion.button>

          {onBlacklist && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={(e) => {
                e.stopPropagation();
                onBlacklist(prompt);
              }}
              className="w-7 h-7 rounded-full bg-black/55 hover:bg-rose-500 text-white backdrop-blur-md flex items-center justify-center shadow-sm border border-white/15 transition-colors"
              title="拉黑隐藏"
            >
              <EyeOff size={12} />
            </motion.button>
          )}
        </div>
      </div>

      {/* Editorial Card Footer */}
      <div className="px-3.5 py-2.5 bg-surface border-t border-line flex flex-col justify-center gap-1.5 relative z-20">
        <h3 className="font-bold text-[13px] leading-snug truncate text-ink group-hover:text-accent-ink transition-colors">
          {prompt.title || '未命名提示词'}
        </h3>

        <div className="flex items-center justify-between gap-2 min-h-[26px]">
          <div className="flex items-center gap-1 overflow-hidden flex-1 min-w-0">
            {tags.slice(0, 2).map((t) =>
              typeof t === 'string' ? (
                <span
                  key={t}
                  className="shrink-0 whitespace-nowrap text-[10.5px] font-medium bg-surface-muted text-ink-muted px-2 py-0.5 rounded-md border border-line"
                >
                  {t}
                </span>
              ) : null
            )}
            {tags.length === 0 && prompt.contributor && (
              <span className="text-[10.5px] text-ink-subtle truncate">
                by {prompt.contributor}
              </span>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.8 }}
            animate={isFavorite ? { scale: [1, 1.25, 1] } : { scale: 1 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(prompt);
            }}
            className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isFavorite
                ? 'text-rose-500 bg-rose-500/12'
                : 'text-ink-subtle hover:text-rose-500 hover:bg-surface-muted'
            }`}
            title={isFavorite ? '取消收藏' : '收藏到右侧栏'}
          >
            <Heart size={14} fill={isFavorite ? 'currentColor' : 'none'} />
          </motion.button>
        </div>
      </div>
    </div>
  );
});
