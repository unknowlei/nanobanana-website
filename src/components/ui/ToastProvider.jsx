import React, { createContext, useContext, useState, useCallback, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, AlertCircle, AlertTriangle, Sparkles, X } from 'lucide-react';

const ToastContext = createContext(null);

const TONE_STYLES = {
  success: {
    icon: CheckCircle,
    ring: 'border-emerald-500/25 dark:border-emerald-400/25',
    badge: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  },
  error: {
    icon: AlertCircle,
    ring: 'border-rose-500/25 dark:border-rose-400/25',
    badge: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
  },
  warning: {
    icon: AlertTriangle,
    ring: 'border-amber-500/25 dark:border-amber-400/25',
    badge: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
  },
  info: {
    icon: Sparkles,
    ring: 'border-accent/25',
    badge: 'bg-accent/12 text-accent-ink',
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idCounter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback((message, tone = 'info', duration = 3200) => {
    const id = ++idCounter.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    if (duration > 0) {
      window.setTimeout(() => dismiss(id), duration);
    }
    return id;
  }, [dismiss]);

  const api = useMemo(
    () => ({
      show: push,
      success: (msg, duration) => push(msg, 'success', duration),
      error: (msg, duration = 4200) => push(msg, 'error', duration),
      warning: (msg, duration = 3800) => push(msg, 'warning', duration),
      info: (msg, duration) => push(msg, 'info', duration),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[12000] flex flex-col items-center gap-2 pointer-events-none px-4 w-full max-w-md">
        <AnimatePresence mode="popLayout">
          {toasts.map((item) => {
            const tone = TONE_STYLES[item.tone] || TONE_STYLES.info;
            const Icon = tone.icon;
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className={`pointer-events-auto flex items-center gap-2.5 pl-3 pr-2.5 py-2.5 rounded-2xl bg-surface-elevated/95 backdrop-blur-md border shadow-float text-sm text-ink ${tone.ring}`}
              >
                <span className={`w-6 h-6 rounded-xl flex items-center justify-center shrink-0 ${tone.badge}`}>
                  <Icon size={14} />
                </span>
                <span className="font-medium leading-snug">{item.message}</span>
                <button
                  onClick={() => dismiss(item.id)}
                  className="p-1 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-muted transition-colors ml-1"
                  aria-label="关闭通知"
                >
                  <X size={13} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      show: (m) => console.log(m),
      success: (m) => console.log(m),
      error: (m) => console.error(m),
      warning: (m) => console.warn(m),
      info: (m) => console.log(m),
      dismiss: () => {},
    };
  }
  return ctx;
};
