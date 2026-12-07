import React, { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Sparkles } from 'lucide-react';

const ConfirmContext = createContext(null);

export const ConfirmProvider = ({ children }) => {
  const [dialog, setDialog] = useState(null);

  const confirm = useCallback((options) => {
    const normalized = typeof options === 'string'
      ? { title: '请确认操作', message: options }
      : options;

    return new Promise((resolve) => {
      setDialog({
        title: normalized.title || '请确认操作',
        message: normalized.message || '',
        confirmText: normalized.confirmText || '确认',
        cancelText: normalized.cancelText || '取消',
        danger: Boolean(normalized.danger),
        resolve,
      });
    });
  }, []);

  const handleClose = (result) => {
    if (dialog?.resolve) dialog.resolve(result);
    setDialog(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AnimatePresence>
        {dialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[11500] flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-sm"
            onClick={() => handleClose(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2.5xl bg-surface-elevated surface-hairline shadow-panel p-6"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    dialog.danger
                      ? 'bg-rose-500/12 text-rose-500 dark:text-rose-400'
                      : 'bg-accent/12 text-accent-ink'
                  }`}
                >
                  {dialog.danger ? <AlertTriangle size={20} /> : <Sparkles size={19} />}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold text-ink">{dialog.title}</h3>
                  {dialog.message && (
                    <p className="mt-1.5 text-sm text-ink-muted leading-relaxed whitespace-pre-wrap">
                      {dialog.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2.5 mt-6">
                <button
                  onClick={() => handleClose(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-surface-muted text-ink-muted hover:text-ink transition-colors"
                >
                  {dialog.cancelText}
                </button>
                <button
                  onClick={() => handleClose(true)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all active:scale-[0.97] ${
                    dialog.danger
                      ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-sm'
                      : 'bg-cta text-cta-ink hover:opacity-90 shadow-sm'
                  }`}
                >
                  {dialog.confirmText}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    return (opts) => Promise.resolve(window.confirm(typeof opts === 'string' ? opts : opts.message));
  }
  return ctx;
};
