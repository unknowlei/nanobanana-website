import React from 'react';
import { motion } from 'framer-motion';
import {
  Lock, Unlock, Send, Download, Upload, Plus, Trash2, Clock,
  ClipboardCopy, RefreshCw, Sparkles, Film
} from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';

const NAV_ITEMS = [
  { id: 'PROMPTS', label: '提示词', icon: Sparkles },
  { id: 'GIF_MAKER', label: '动图', icon: Film },
];

export const Header = ({
  currentView,
  setCurrentView,
  isDark,
  onToggleTheme,
  isLoading,
  isSyncing,
  currentUser,
  isAdmin,
  onLogin,
  onLogout,
  onOpenSubmission,
  onFetchCloud,
  onSyncGitHub,
  onCreatePrompt,
  rejectedCount,
  onOpenRejectedBin,
  isPendingPanelOpen,
  onTogglePendingPanel,
  onClipboardImport,
  onExport,
  onImport,
  isScrolled,
  children,
}) => {
  return (
    <header
      className={`sticky top-0 z-30 transition-all duration-300 border-b ${
        isScrolled
          ? 'bg-canvas/88 dark:bg-canvas/85 backdrop-blur-xl border-line shadow-sm'
          : 'bg-canvas/72 dark:bg-canvas/70 backdrop-blur-md border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand + Spring View Switcher */}
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <motion.button
            type="button"
            onClick={() => setCurrentView('PROMPTS')}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            className="flex items-center gap-2.5 text-left group shrink-0"
            title="返回首页"
          >
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 dark:from-amber-400 dark:via-yellow-400 dark:to-orange-400 flex items-center justify-center shadow-sm ring-1 ring-black/5 dark:ring-white/15 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
              <span className="text-lg leading-none select-none">🍌</span>
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <h1 className="text-base sm:text-[17px] font-extrabold tracking-tight text-ink">
                  大香蕉
                </h1>
                <span className="hidden md:inline-block w-1.5 h-1.5 rounded-full bg-accent" />
              </div>
              <span className="block font-mono text-[9.5px] font-medium tracking-[0.18em] uppercase text-ink-subtle">
                Prompt Box
              </span>
            </div>
          </motion.button>

          {/* Spring Segmented View Switcher */}
          <nav
            aria-label="主视图切换"
            className="flex items-center p-1 rounded-xl bg-surface-muted/90 border border-line"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentView(item.id)}
                  className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="header-active-nav-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-surface shadow-sm border border-line"
                    />
                  )}
                  <Icon
                    size={13}
                    className={`relative z-10 transition-colors ${
                      active ? 'text-accent' : 'text-ink-subtle'
                    }`}
                  />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Status + Theme + Auth + Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {isLoading && (
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-accent-soft text-accent-ink border border-accent/20">
              <RefreshCw size={11} className="animate-spin" />
              同步中
            </span>
          )}
          {isSyncing && (
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <Upload size={11} className="animate-pulse" />
              上传中
            </span>
          )}

          {/* Day / Night Theme Toggle */}
          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />

          {/* Auth Button */}
          {!currentUser ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onLogin}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-surface border border-line hover:border-line-strong text-ink-muted hover:text-ink transition-all shadow-sm"
            >
              <Lock size={12} />
              <span className="hidden xs:inline sm:inline">登录</span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-accent text-white dark:text-slate-950 shadow-sm hover:opacity-90 transition-all"
              title="点击登出"
            >
              <Unlock size={12} />
              <span className="max-w-[90px] truncate">{isAdmin ? '管理员' : currentUser.email}</span>
            </motion.button>
          )}

          {/* Guest Submit Button */}
          {!isAdmin && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => onOpenSubmission('create')}
              className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold bg-accent-soft text-accent-ink border border-accent/25 hover:bg-accent hover:text-white dark:hover:text-slate-950 transition-all"
            >
              <Send size={12} />
              <span className="hidden sm:inline">投稿</span>
            </motion.button>
          )}

          <div className="h-4 w-px bg-ink/10 mx-0.5 hidden sm:block" />

          {/* Pull from GitHub */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => onFetchCloud(true)}
            title="从 GitHub 拉取最新数据"
            className="w-9 h-9 rounded-full flex items-center justify-center bg-surface border border-line text-ink-muted hover:text-accent hover:border-accent/35 transition-all"
          >
            <Download size={15} />
          </motion.button>

          {/* Admin Sync to GitHub */}
          {isAdmin && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onSyncGitHub}
              disabled={isSyncing}
              title="同步到 GitHub"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all disabled:opacity-50"
            >
              <Upload size={15} />
            </motion.button>
          )}

          {/* Create Prompt CTA */}
          {currentView === 'PROMPTS' && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={onCreatePrompt}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cta text-cta-ink shadow-sm hover:opacity-90 transition-all"
            >
              <Plus size={14} strokeWidth={2.5} />
              <span className="hidden sm:inline">新建</span>
            </motion.button>
          )}

          {/* Admin Utility Cluster */}
          {isAdmin && (
            <div className="flex items-center gap-1 pl-1">
              <button
                type="button"
                onClick={onOpenRejectedBin}
                className="relative w-9 h-9 rounded-full flex items-center justify-center bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white border border-rose-500/20 transition-all"
                title="驳回垃圾桶"
              >
                <Trash2 size={15} />
                {rejectedCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-mono font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center shadow-sm">
                    {rejectedCount > 9 ? '9+' : rejectedCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onTogglePendingPanel}
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all ${
                  isPendingPanelOpen
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                }`}
                title="待审核投稿"
              >
                <Clock size={15} />
              </button>
              <button
                type="button"
                onClick={onClipboardImport}
                title="剪贴板一键导入"
                className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center bg-surface border border-line text-ink-muted hover:text-ink hover:border-line-strong transition-all"
              >
                <ClipboardCopy size={15} />
              </button>
              <button
                type="button"
                onClick={onExport}
                title="导出 JSON"
                className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center bg-surface border border-line text-ink-muted hover:text-ink hover:border-line-strong transition-all"
              >
                <Download size={15} />
              </button>
              <label
                title="导入 JSON"
                className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center bg-surface border border-line text-ink-muted hover:text-ink hover:border-line-strong cursor-pointer transition-all"
              >
                <Upload size={15} />
                <input type="file" accept=".json" className="hidden" onChange={onImport} />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Sub-header slot (FilterBar) */}
      {children}
    </header>
  );
};
