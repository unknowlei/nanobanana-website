import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';

export const ThemeToggle = ({ isDark, onToggle }) => {
  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.04 }}
      title={isDark ? '切换至日间模式（日光画廊）' : '切换至夜间模式（曜石暗房）'}
      aria-label={isDark ? '切换至日间模式' : '切换至夜间模式'}
      className="relative w-9 h-9 rounded-full flex items-center justify-center bg-surface-muted/80 hover:bg-surface-muted border border-line text-ink-muted hover:text-ink transition-colors overflow-hidden"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={{ rotate: -65, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 65, scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22 }}
            className="flex items-center justify-center text-banana"
          >
            <Moon size={16} />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 65, scale: 0.5, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -65, scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 22 }}
            className="flex items-center justify-center text-amber-500"
          >
            <Sun size={16} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};
