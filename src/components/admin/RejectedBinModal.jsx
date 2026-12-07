import React from 'react';
import { motion } from 'framer-motion';
import { Trash2, X, RefreshCw } from 'lucide-react';

export const RejectedBinModal = ({
  rejectedSubmissions,
  isLoading,
  onRestore,
  onDeleteForever,
  onClose,
}) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-sm"
    onClick={onClose}
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="bg-surface-elevated surface-hairline w-full max-w-2xl rounded-2.5xl shadow-panel overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex justify-between items-center p-5 border-b border-line bg-surface">
        <h3 className="text-base font-extrabold text-ink flex items-center gap-2">
          <Trash2 size={18} className="text-rose-500" />
          驳回投稿 ({rejectedSubmissions.length})
          <span className="font-mono text-[11px] text-ink-subtle font-normal ml-1">保留 7 天自动清空</span>
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-2 hover:bg-surface-muted rounded-xl text-ink-muted hover:text-ink transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-4 max-h-[65vh] overflow-y-auto custom-scrollbar">
        {isLoading ? (
          <div className="py-12 text-center text-ink-subtle flex flex-col items-center gap-2">
            <RefreshCw size={20} className="animate-spin text-accent" />
            <span className="text-xs">加载中...</span>
          </div>
        ) : rejectedSubmissions.length === 0 ? (
          <div className="text-center py-12 text-ink-subtle">
            <Trash2 size={36} className="mx-auto mb-2 opacity-30" />
            <p className="text-xs">暂无驳回投稿</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {rejectedSubmissions.map((item) => (
              <div key={item.id} className="bg-surface rounded-2xl p-3.5 border border-line">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-ink truncate">{item.title || '未命名投稿'}</div>
                    <div className="font-mono text-[11px] text-ink-subtle mt-1">
                      投稿人: {item.contributor || '匿名'} · 驳回时间:{' '}
                      {item.processedAt ? new Date(item.processedAt).toLocaleString() : '-'}
                    </div>
                    <div className="text-xs text-ink-muted mt-2 line-clamp-2 font-mono">{item.content || ''}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRestore(item.id)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-xs font-semibold hover:bg-emerald-500/20 transition-colors"
                    >
                      恢复待审
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteForever(item.id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-xs font-semibold hover:bg-rose-500/20 transition-colors"
                    >
                      彻底删除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  </motion.div>
);
