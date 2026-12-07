import React from 'react';
import {
  GripVertical, ChevronDown, FolderOutput, Edit2, Trash2, UploadCloud
} from 'lucide-react';
import { PromptCard } from './PromptCard';

export const PromptSection = ({
  section,
  visiblePrompts,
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
  isFavorite,
  onToggleFavorite,
  onBlacklist,
  isNewItem,
  onTogglePromptSelect,
}) => {
  const isSectionDragTarget = dragOverTarget === section.id && draggedItem?.type === 'SECTION';
  const isAreaDragTarget = dragOverTarget === section.id && draggedItem?.type === 'PROMPT';

  return (
    <section
      id={`section-${section.id}`}
      onDragOver={handleDragOver}
      onDragEnter={(e) => handleDragEnter(e, section.id)}
      onDrop={(e) => handleDrop(e, section.id, 'SECTION')}
      className={`group mb-7 rounded-2.5xl bg-surface/90 dark:bg-surface/85 p-5 sm:p-6 border transition-all duration-300 scroll-mt-36 ${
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
              className={`w-8 h-8 rounded-xl bg-surface-muted border border-line text-ink-muted group-hover/title:text-accent-ink group-hover/title:border-accent/30 flex items-center justify-center shrink-0 transition-all duration-300 ${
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
                {section.prompts.length}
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

      {/* Collapsible Prompt Grid */}
      {!section.isCollapsed && (
        <div
          onDragOver={handleDragOver}
          onDragEnter={(e) => handleDragEnter(e, section.id)}
          onDrop={(e) => handleDrop(e, section.id, 'SECTION_AREA')}
          className={`mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 min-h-[120px] rounded-2xl transition-all ${
            isAreaDragTarget ? 'bg-accent-soft/60 ring-2 ring-accent/40 p-2 -m-2' : ''
          }`}
        >
          {visiblePrompts.map((prompt) => (
            <PromptCard
              key={prompt.id}
              prompt={prompt}
              isAdmin={isAdmin}
              draggedItem={draggedItem}
              dragOverTarget={dragOverTarget}
              handleDragStart={(e, type, item) => handleDragStart(e, type, item, section.id)}
              handleDragEnd={handleDragEnd}
              handleDragOver={handleDragOver}
              handleDragEnter={handleDragEnter}
              handleDrop={(e, targetId, type) => handleDrop(e, targetId, type, section.id)}
              onClick={onCardClick}
              isFavorite={isFavorite(prompt.id)}
              onToggleFavorite={onToggleFavorite}
              onBlacklist={onBlacklist}
              isNew={isNewItem(prompt.id)}
              isSelected={selectedPromptIds.has(prompt.id)}
              onToggleSelect={onTogglePromptSelect}
            />
          ))}

          {section.prompts.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center text-ink-subtle text-sm py-10 border border-dashed border-line-strong rounded-2xl bg-surface-muted/40 pointer-events-none">
              <UploadCloud size={28} className="mb-2 opacity-50 text-accent" />
              <span>{isAdmin ? '拖拽提示词到这里' : '该分区暂无内容'}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
