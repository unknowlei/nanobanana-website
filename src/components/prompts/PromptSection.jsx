import React, { useState, useEffect, useRef, memo } from 'react';
import {
  GripVertical, ChevronDown, FolderOutput, Edit2, Trash2, UploadCloud
} from 'lucide-react';
import { PromptCard } from './PromptCard';

const VIRTUALIZE_THRESHOLD = 30;
const OVERSCAN_ROWS = 3;

const getGridMetrics = (viewportWidth, containerWidth) => {
  const cols =
    viewportWidth >= 1280 ? 5 : viewportWidth >= 1024 ? 4 : viewportWidth >= 768 ? 3 : 2;
  const gap = viewportWidth >= 640 ? 20 : 16;
  const usableWidth = containerWidth > 0 ? containerWidth : Math.min(viewportWidth - 48, 1200);
  const cardWidth = Math.max(120, (usableWidth - gap * (cols - 1)) / cols);
  // PromptCard uses exact aspect-[3/4], so height = width * 4 / 3
  const cardHeight = cardWidth * (4 / 3);
  const rowStride = cardHeight + gap;
  return { cols, gap, rowStride };
};

export const PromptSection = memo(({
  section,
  isAdmin,
  draggedItem,
  dragOverTarget,
  handleDragStart,
  handleDragEnd,
  handleDragOver,
  handleDragEnter,
  handleDrop,
  onToggleSection,
  selectedPromptIds,
  onBulkMovePrompts,
  onClearSelection,
  onEditSection,
  onDeleteSection,
  onCardClick,
  favoriteIdSet,
  onToggleFavorite,
  onBlacklist,
  isNewItem,
  onTogglePromptSelect,
}) => {
  const gridRef = useRef(null);
  const rafRef = useRef(null);

  const prompts = section.prompts || [];
  const shouldVirtualize = !section.isCollapsed && prompts.length > VIRTUALIZE_THRESHOLD;

  const [windowState, setWindowState] = useState({
    cols: 5,
    rowStride: 320,
    startRow: 0,
    endRow: 6,
    isOffscreen: false,
  });

  useEffect(() => {
    if (!shouldVirtualize) return;

    const computeWindow = () => {
      const el = gridRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 800;
      const viewportWidth = window.innerWidth || 1280;
      const { cols, rowStride } = getGridMetrics(viewportWidth, rect.width);
      const totalRows = Math.ceil(prompts.length / cols);
      const overscanPx = rowStride * OVERSCAN_ROWS;

      // Entire section far outside viewport -> mount 0 cards while preserving exact height!
      if (rect.bottom < -overscanPx || rect.top > viewportHeight + overscanPx) {
        setWindowState((prev) =>
          prev.isOffscreen && prev.cols === cols && Math.abs(prev.rowStride - rowStride) < 1
            ? prev
            : { cols, rowStride, startRow: 0, endRow: -1, isOffscreen: true }
        );
        return;
      }

      const scrollOffset = -rect.top;
      const startRow = Math.max(0, Math.floor((scrollOffset - overscanPx) / rowStride));
      const endRow = Math.min(
        totalRows - 1,
        Math.ceil((scrollOffset + viewportHeight + overscanPx) / rowStride)
      );

      setWindowState((prev) =>
        !prev.isOffscreen &&
        prev.startRow === startRow &&
        prev.endRow === endRow &&
        prev.cols === cols &&
        Math.abs(prev.rowStride - rowStride) < 1
          ? prev
          : { cols, rowStride, startRow, endRow, isOffscreen: false }
      );
    };

    const scheduleCompute = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        computeWindow();
      });
    };

    computeWindow();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleCompute) : null;
    if (ro && gridRef.current) ro.observe(gridRef.current);

    window.addEventListener('scroll', scheduleCompute, { passive: true });
    window.addEventListener('resize', scheduleCompute, { passive: true });

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('scroll', scheduleCompute);
      window.removeEventListener('resize', scheduleCompute);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [shouldVirtualize, prompts.length]);

  const isSectionDragTarget = dragOverTarget === section.id && draggedItem?.type === 'SECTION';
  const isAreaDragTarget = dragOverTarget === section.id && draggedItem?.type === 'PROMPT';

  let visiblePrompts = prompts;
  let paddingTop = 0;
  let paddingBottom = 0;

  if (shouldVirtualize) {
    const totalRows = Math.ceil(prompts.length / windowState.cols);
    if (windowState.isOffscreen || windowState.endRow < windowState.startRow) {
      visiblePrompts = [];
      paddingTop = totalRows * windowState.rowStride;
      paddingBottom = 0;
    } else {
      const clampedStartRow = Math.min(windowState.startRow, Math.max(0, totalRows - 1));
      const clampedEndRow = Math.min(windowState.endRow, Math.max(0, totalRows - 1));
      const startIndex = clampedStartRow * windowState.cols;
      const endIndex = Math.min(prompts.length, (clampedEndRow + 1) * windowState.cols);
      visiblePrompts = prompts.slice(startIndex, endIndex);
      paddingTop = clampedStartRow * windowState.rowStride;
      paddingBottom = Math.max(0, (totalRows - 1 - clampedEndRow) * windowState.rowStride);
    }
  }

  return (
    <section
      id={`section-${section.id}`}
      onDragOver={isAdmin ? handleDragOver : undefined}
      onDragEnter={isAdmin ? (e) => handleDragEnter(e, section.id) : undefined}
      onDrop={isAdmin ? (e) => handleDrop(e, section.id, 'SECTION') : undefined}
      className={`group mb-7 rounded-2.5xl bg-surface/92 dark:bg-surface/90 p-5 sm:p-6 border transition-colors duration-200 scroll-mt-36 ${
        isSectionDragTarget
          ? 'border-accent ring-4 ring-accent/15 scale-[1.005] shadow-float'
          : 'border-line shadow-gallery hover:border-line-strong'
      }`}
    >
      {/* Section Header */}
      <div className="flex justify-between items-center gap-3 select-none">
        <div className="flex items-center flex-1 min-w-0">
          {isAdmin && (
            <div
              draggable
              onDragStart={(e) => handleDragStart(e, 'SECTION', section)}
              onDragEnd={handleDragEnd}
              className="mr-2.5 text-ink-subtle hover:text-accent cursor-grab active:cursor-grabbing p-1 transition-colors"
              title="拖拽排序分区"
            >
              <GripVertical size={18} />
            </div>
          )}

          <button
            type="button"
            onClick={() => onToggleSection(section)}
            className="flex items-center gap-3 text-left group/title min-w-0"
          >
            <span
              className={`w-8 h-8 rounded-xl bg-surface-muted border border-line text-ink-muted group-hover/title:text-accent-ink group-hover/title:border-accent/30 flex items-center justify-center shrink-0 transition-transform duration-300 ${
                section.isCollapsed ? '-rotate-90' : ''
              }`}
            >
              <ChevronDown size={15} />
            </span>

            <div className="flex items-center gap-2.5 min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-ink tracking-tight truncate group-hover/title:text-accent-ink transition-colors">
                {section.title}
              </h2>

              {section.isRestricted && (
                <span className="shrink-0 text-[10px] font-bold bg-rose-500/12 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-md border border-rose-500/25">
                  重口警示
                </span>
              )}

              <span className="shrink-0 font-mono text-[11px] font-semibold bg-surface-muted text-ink-subtle px-2.5 py-0.5 rounded-full border border-line">
                {prompts.length}
              </span>
            </div>
          </button>
        </div>

        {/* Admin Actions */}
        {isAdmin && (
          <div className="flex items-center gap-1.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
            {selectedPromptIds.size > 0 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onBulkMovePrompts(section.id);
                  }}
                  className="text-emerald-700 dark:text-emerald-300 bg-emerald-500/12 hover:bg-emerald-500/20 px-2.5 py-1.5 rounded-xl transition-colors text-xs font-semibold flex items-center gap-1 border border-emerald-500/25"
                >
                  <FolderOutput size={13} />
                  移动选中 ({selectedPromptIds.size})
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClearSelection();
                  }}
                  className="text-ink-muted bg-surface-muted hover:text-ink px-2.5 py-1.5 rounded-xl transition-colors text-xs font-semibold"
                >
                  清空
                </button>
              </>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEditSection(section);
              }}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-ink-muted hover:text-accent-ink hover:bg-accent-soft transition-colors"
              title="分区设置"
            >
              <Edit2 size={14} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteSection(section);
              }}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-ink-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              title="删除分区"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Row-Virtualized Prompt Grid */}
      {!section.isCollapsed && (
        <div
          ref={gridRef}
          onDragOver={isAdmin ? handleDragOver : undefined}
          onDragEnter={isAdmin ? (e) => handleDragEnter(e, section.id) : undefined}
          onDrop={isAdmin ? (e) => handleDrop(e, section.id, 'SECTION_AREA') : undefined}
          style={
            shouldVirtualize
              ? { paddingTop: `${paddingTop}px`, paddingBottom: `${paddingBottom}px` }
              : undefined
          }
          className={`mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 min-h-[120px] rounded-2xl ${
            isAreaDragTarget ? 'bg-accent-soft/60 ring-2 ring-accent/40 p-2 -m-2' : ''
          }`}
        >
          {visiblePrompts.map((prompt) => (
            <PromptCard
              key={prompt.id}
              prompt={prompt}
              sectionId={section.id}
              isAdmin={isAdmin}
              isDragTarget={dragOverTarget === prompt.id && draggedItem?.type === 'PROMPT'}
              isBeingDragged={draggedItem?.data?.id === prompt.id}
              handleDragStart={handleDragStart}
              handleDragEnd={handleDragEnd}
              handleDragOver={handleDragOver}
              handleDragEnter={handleDragEnter}
              handleDrop={handleDrop}
              onClick={onCardClick}
              isFavorite={favoriteIdSet.has(prompt.id)}
              onToggleFavorite={onToggleFavorite}
              onBlacklist={onBlacklist}
              isNew={isNewItem(prompt.id, prompt.updatedAt)}
              isSelected={isAdmin && selectedPromptIds.has(prompt.id)}
              onToggleSelect={isAdmin ? onTogglePromptSelect : null}
            />
          ))}

          {prompts.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center text-ink-subtle text-sm py-10 border border-dashed border-line-strong rounded-2xl bg-surface-muted/40 pointer-events-none">
              <UploadCloud size={28} className="mb-2 opacity-50 text-accent" />
              <span>{isAdmin ? '拖拽提示词到这里' : '该分区暂无内容'}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
});
