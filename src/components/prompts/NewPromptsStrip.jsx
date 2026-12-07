import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Sparkles } from 'lucide-react';
import { PromptCard } from './PromptCard';

export const NewPromptsStrip = ({
  newPrompts,
  isCollapsed,
  onToggleCollapsed,
  showNsfwInNew,
  setShowNsfwInNew,
  showRestrictedInNew,
  setShowRestrictedInNew,
  isAdmin,
  onCardClick,
  isFavorite,
  onToggleFavorite,
  onBlacklist,
}) => {
  if (!newPrompts || newPrompts.length === 0) return null;

  return (
    <section className="mb-8 rounded-2.5xl bg-accent-soft/75 dark:bg-accent-soft/55 border border-accent/25 p-5 sm:p-6 shadow-gallery">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <button
          type="button"
          onClick={onToggleCollapsed}
          className="flex items-center gap-3 group text-left"
        >
          <span
            className={`w-8 h-8 rounded-xl bg-surface border border-accent/25 text-accent-ink flex items-center justify-center transition-transform duration-300 ${
              isCollapsed ? '-rotate-90' : ''
            }`}
          >
            <ChevronDown size={15} />
          </span>
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-accent" />
            <h3 className="font-extrabold text-ink text-base tracking-tight">NEW! 近期新增</h3>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-accent text-white dark:text-slate-950">
              {newPrompts.length}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 text-xs" onClick={(e) => e.stopPropagation()}>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-line text-ink-muted hover:text-ink cursor-pointer transition-colors select-none">
            <input
              type="checkbox"
              checked={showNsfwInNew}
              onChange={(e) => setShowNsfwInNew(e.target.checked)}
              className="w-3.5 h-3.5 rounded accent-teal-600"
            />
            <span className="font-medium">显示 NSFW</span>
          </label>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-line text-ink-muted hover:text-ink cursor-pointer transition-colors select-none">
            <input
              type="checkbox"
              checked={showRestrictedInNew}
              onChange={(e) => setShowRestrictedInNew(e.target.checked)}
              className="w-3.5 h-3.5 rounded accent-teal-600"
            />
            <span className="font-medium">显示猎奇</span>
          </label>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5 pt-5">
              {newPrompts.map((prompt) => (
                <PromptCard
                  key={`new-${prompt.id}`}
                  prompt={prompt}
                  isAdmin={isAdmin}
                  draggedItem={null}
                  dragOverTarget={null}
                  handleDragStart={() => {}}
                  handleDragEnd={() => {}}
                  handleDragOver={() => {}}
                  handleDragEnter={() => {}}
                  handleDrop={() => {}}
                  onClick={onCardClick}
                  isFavorite={isFavorite(prompt.id)}
                  onToggleFavorite={onToggleFavorite}
                  onBlacklist={onBlacklist}
                  isNew={true}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
