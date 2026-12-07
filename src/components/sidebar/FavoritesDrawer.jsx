import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, ChevronRight, ChevronLeft, Image as ImageIcon, Trash2, GripHorizontal, Plus
} from 'lucide-react';
import { getOptimizedUrl, handleImageFallback } from '../../utils/image';

export const FavoritesDrawer = ({
  sidebarRef,
  isOpen,
  onOpen,
  onClose,
  sidebarWidth,
  onStartResize,
  favorites,
  dragOverTarget,
  handleDragStart,
  handleDragOver,
  handleDragEnter,
  handleDrop,
  onCardClick,
  onToggleFavorite,
  onCreateLocalPrompt,
}) => {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <>
      {/* Resizable Slide-over Drawer */}
      <aside
        ref={sidebarRef}
        className={`fixed top-0 right-0 h-full bg-surface-elevated/96 backdrop-blur-xl shadow-panel z-40 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col border-l border-line ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ width: isMobile ? '86%' : `${sidebarWidth}px` }}
      >
        {/* Desktop Drag Resize Edge */}
        <div
          className="hidden md:flex items-center justify-center absolute -left-1 top-0 bottom-0 w-2 cursor-ew-resize group z-50"
          onMouseDown={onStartResize}
          title="拖拽调整侧边栏宽度"
        >
          <div className="w-[2px] h-12 rounded-full bg-transparent group-hover:bg-accent transition-colors" />
        </div>

        {/* Drawer Header */}
        <div className="px-4 h-16 border-b border-line flex justify-between items-center bg-surface/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center">
              <Heart size={15} fill="currentColor" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-ink leading-tight">我的收藏</h3>
              <span className="font-mono text-[10px] text-ink-subtle">
                {favorites.length} SAVED · 拖拽排序
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            title="收起收藏栏"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
          {favorites.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-ink-subtle text-sm space-y-4 px-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-surface-muted border border-line flex items-center justify-center">
                <Heart size={24} className="text-ink-subtle/60" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-ink-muted text-sm">收藏夹空空如也</p>
                <p className="text-xs text-ink-subtle">点击任意提示词卡片的爱心即可收入囊中</p>
              </div>
              <button
                type="button"
                onClick={onCreateLocalPrompt}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-soft text-accent-ink border border-accent/25 text-xs font-semibold hover:bg-accent hover:text-white dark:hover:text-slate-950 transition-all"
              >
                <Plus size={14} />
                新建本地提示词
              </button>
            </div>
          ) : (
            favorites.map((fav) => (
              <div
                key={fav.id}
                draggable
                onDragStart={(e) => handleDragStart(e, 'FAVORITE_ITEM', fav)}
                onDragOver={handleDragOver}
                onDragEnter={(e) => handleDragEnter(e, fav.id)}
                onDrop={(e) => handleDrop(e, fav.id, 'FAVORITE_ITEM')}
                onClick={() => onCardClick(fav, true)}
                className={`bg-surface p-2.5 rounded-2xl border transition-all cursor-pointer group flex gap-3 relative ${
                  dragOverTarget === fav.id
                    ? 'border-accent ring-2 ring-accent/30 bg-accent-soft/40'
                    : 'border-line hover:border-line-strong hover:shadow-gallery'
                }`}
              >
                <div className="w-16 h-16 bg-surface-muted rounded-xl flex-shrink-0 overflow-hidden border border-line">
                  {fav.images && fav.images.length > 0 ? (
                    <img
                      src={getOptimizedUrl(fav.images[0], 140) || fav.images[0]}
                      onError={(e) => handleImageFallback(e, fav.images[0])}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      alt={fav.title}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-ink-subtle">
                      <ImageIcon size={16} />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-center pr-6">
                  <h4 className="font-bold text-xs text-ink truncate mb-1 group-hover:text-accent-ink transition-colors">
                    {fav.title || '未命名提示词'}
                  </h4>
                  <p className="text-[11px] text-ink-subtle line-clamp-2 leading-relaxed font-mono">
                    {fav.content}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(fav);
                  }}
                  className="absolute top-2 right-2 p-1.5 text-ink-subtle hover:text-rose-500 hover:bg-rose-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                  title="移出收藏"
                >
                  <Trash2 size={12} />
                </button>
                <div className="absolute right-2.5 bottom-2 text-ink-subtle/60 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity">
                  <GripHorizontal size={13} />
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Collapsed Magnetic Bookmark Ear-Tag */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            type="button"
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 20, opacity: 0 }}
            whileHover={{ x: -3 }}
            whileTap={{ scale: 0.95 }}
            onClick={onOpen}
            className="fixed right-0 top-1/2 -translate-y-1/2 bg-surface-elevated/95 backdrop-blur-md border border-r-0 border-line shadow-float py-3 pl-2.5 pr-2 rounded-l-2xl z-30 flex flex-col items-center gap-1.5 group transition-colors hover:border-accent/40"
            title="展开我的收藏"
          >
            <ChevronLeft size={16} className="text-ink-muted group-hover:text-accent transition-colors" />
            <Heart
              size={14}
              className={favorites.length > 0 ? 'text-rose-500 fill-rose-500' : 'text-ink-subtle'}
            />
            {favorites.length > 0 && (
              <span className="font-mono text-[10px] font-bold text-ink bg-surface-muted px-1.5 py-0.5 rounded-full border border-line">
                {favorites.length}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
};
