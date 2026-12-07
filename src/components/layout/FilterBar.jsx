import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, History, List, ChevronDown, AlertTriangle, Sparkles, RotateCcw } from 'lucide-react';
import { TagPill } from '../ui/TagPill';

const SEARCH_MODES = [
  { id: 'author', label: '按作者' },
  { id: 'title', label: '按标题' },
  { id: 'content', label: '按内容' },
];

export const FilterBar = ({
  searchQuery,
  setSearchQuery,
  searchMode,
  setSearchMode,
  searchInputRef,
  isSearchHistoryOpen,
  setIsSearchHistoryOpen,
  searchHistory,
  saveSearchHistory,
  removeSearchHistory,
  sectionNavRef,
  isSectionNavOpen,
  setIsSectionNavOpen,
  sections,
  scrollToSection,
  commonTags,
  selectedTags,
  onToggleTag,
  onClearTags,
  matchedCount,
}) => {
  // Press '/' to focus search bar quickly
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchInputRef]);

  return (
    <div className="border-t border-line bg-surface/55 dark:bg-surface/45">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center gap-3">
        {/* Search Input + Mode & History Popover */}
        <div className="relative w-full sm:w-80 shrink-0 group">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle group-focus-within:text-accent transition-colors pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={
              searchMode === 'author'
                ? '按作者搜索...'
                : searchMode === 'title'
                ? '按标题搜索...'
                : '搜索提示词（标题+内容）...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearchHistoryOpen(true)}
            onBlur={() => setTimeout(() => setIsSearchHistoryOpen(false), 180)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchQuery.trim()) {
                saveSearchHistory(searchQuery);
                setIsSearchHistoryOpen(false);
              } else if (e.key === 'Escape') {
                searchInputRef.current?.blur();
                setIsSearchHistoryOpen(false);
              }
            }}
            className="w-full pl-9 pr-14 py-2 bg-surface border border-line rounded-xl text-sm text-ink placeholder:text-ink-subtle outline-none focus:border-accent/60 focus:ring-4 focus:ring-accent/10 transition-all"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {searchQuery ? (
              <>
                {typeof matchedCount === 'number' && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-accent-soft text-accent-ink font-semibold">
                    {matchedCount}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 rounded-md text-ink-subtle hover:text-ink hover:bg-surface-muted transition-colors"
                  aria-label="清除搜索"
                >
                  <X size={13} />
                </button>
              </>
            ) : (
              <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-mono font-semibold text-ink-subtle bg-surface-muted border border-line rounded-md select-none">
                /
              </kbd>
            )}
          </div>

          <AnimatePresence>
            {isSearchHistoryOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="absolute top-full left-0 right-0 mt-2 bg-surface-elevated surface-hairline rounded-2xl shadow-float z-50 overflow-hidden"
              >
                <div className="p-3 border-b border-line">
                  <div className="font-mono text-[10px] uppercase tracking-wider font-semibold text-ink-subtle mb-2">
                    搜索维度
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-surface-muted">
                    {SEARCH_MODES.map((m) => {
                      const active = searchMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setSearchMode(m.id)}
                          className={`relative py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="search-mode-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className="absolute inset-0 rounded-lg bg-surface shadow-sm border border-line"
                            />
                          )}
                          <span className="relative z-10">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="px-3 py-2 text-[11px] font-semibold text-ink-subtle flex items-center gap-1.5 border-b border-line">
                  <History size={12} />
                  最近搜索
                </div>

                {searchHistory.length === 0 ? (
                  <div className="px-3 py-4 text-xs text-ink-subtle text-center">暂无搜索历史</div>
                ) : (
                  <div className="py-1">
                    {searchHistory.map((history, idx) => (
                      <div
                        key={`${history}-${idx}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setSearchQuery(history);
                          setIsSearchHistoryOpen(false);
                        }}
                        className="flex items-center justify-between px-3 py-2 hover:bg-surface-muted cursor-pointer group transition-colors"
                      >
                        <span className="text-sm text-ink-muted group-hover:text-ink truncate">{history}</span>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSearchHistory(history);
                          }}
                          className="p-1 text-ink-subtle hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Section Quick-Jump Dropdown */}
        <div className="relative shrink-0" ref={sectionNavRef}>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => setIsSectionNavOpen(!isSectionNavOpen)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
              isSectionNavOpen
                ? 'bg-surface text-accent-ink border-accent/40 shadow-sm'
                : 'bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong'
            }`}
          >
            <List size={14} />
            <span>子区导航</span>
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${isSectionNavOpen ? 'rotate-180' : ''}`}
            />
          </motion.button>

          <AnimatePresence>
            {isSectionNavOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="absolute top-full left-0 mt-2 bg-surface-elevated surface-hairline rounded-2xl shadow-float z-50 min-w-[220px] max-h-[60vh] overflow-y-auto custom-scrollbar"
              >
                <div className="px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-wider font-semibold text-ink-subtle border-b border-line">
                  快速跳转分区
                </div>
                <div className="p-1.5 space-y-0.5">
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => scrollToSection(section.id)}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-surface-muted flex items-center justify-between gap-3 group transition-colors"
                    >
                      <span className="text-xs font-semibold text-ink-muted group-hover:text-ink flex items-center gap-1.5 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-ink-subtle/40 group-hover:bg-accent transition-colors shrink-0" />
                        <span className="truncate">{section.title}</span>
                        {section.isRestricted && <AlertTriangle size={12} className="text-rose-500 shrink-0" />}
                      </span>
                      <span className="font-mono text-[11px] text-ink-subtle group-hover:text-accent-ink shrink-0">
                        {section.prompts.length}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Tag Filter Ribbon */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Sparkles size={14} className="text-banana shrink-0 hidden sm:block" />
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 pl-1 pr-6 flex-1 mask-fade-x">
            {commonTags.map((tag) => (
              <TagPill
                key={tag}
                label={tag}
                isActive={selectedTags.includes(tag)}
                onClick={() => onToggleTag(tag)}
              />
            ))}
          </div>
          {selectedTags.length > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={onClearTags}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface-muted text-ink-muted hover:text-ink border border-line transition-colors"
              title="清除已选标签"
            >
              <RotateCcw size={11} />
              <span>清除</span>
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
};
