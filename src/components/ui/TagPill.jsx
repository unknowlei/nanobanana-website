import React, { memo } from 'react';
import { motion } from 'framer-motion';

export const TagPill = memo(({ label, onClick, isActive }) => (
  <motion.button
    type="button"
    whileTap={{ scale: 0.94 }}
    onClick={onClick}
    className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer select-none whitespace-nowrap transition-all duration-200 border ${
      isActive
        ? 'bg-accent text-white dark:text-slate-950 border-accent shadow-sm'
        : 'bg-surface/85 text-ink-muted border-line hover:text-ink hover:border-line-strong hover:bg-surface'
    }`}
  >
    <span className="opacity-55 mr-0.5 font-mono text-[10px]">#</span>
    {typeof label === 'string' ? label : 'Tag'}
  </motion.button>
));
