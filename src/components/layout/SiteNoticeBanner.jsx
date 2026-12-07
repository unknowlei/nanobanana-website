import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Edit2, Check, ExternalLink } from 'lucide-react';

const renderLinkedText = (text) => {
  if (!text) return '暂无公告...';
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) => {
    if (part.match(urlRegex)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-accent-ink underline decoration-accent/40 underline-offset-4 hover:decoration-accent font-semibold transition-colors"
        >
          <span>{part}</span>
          <ExternalLink size={12} />
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

export const SiteNoticeBanner = ({
  siteNotes,
  setSiteNotes,
  isAdmin,
  isNotesEditing,
  setIsNotesEditing,
  totalPromptsCount,
  sectionsCount,
}) => {
  const renderedContent = useMemo(() => renderLinkedText(siteNotes), [siteNotes]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mb-8 rounded-2.5xl bg-surface surface-hairline p-5 sm:p-6 relative overflow-hidden group"
    >
      {/* Subtle sunlit top-left accent strip */}
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-banana via-accent to-emerald-400 opacity-85" />

      <div className="flex items-start gap-4 relative z-10 pl-2">
        <div className="w-10 h-10 rounded-2xl bg-banana-soft border border-banana/25 text-banana-ink flex items-center justify-center shrink-0">
          <MessageSquare size={18} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2.5">
              <h2 className="font-bold text-ink text-base tracking-tight">关于本站</h2>
              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-muted text-ink-subtle border border-line">
                {sectionsCount} 分区 · {totalPromptsCount} 提示词
              </span>
            </div>

            {isAdmin && !isNotesEditing && (
              <button
                type="button"
                onClick={() => setIsNotesEditing(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent-ink hover:underline opacity-70 group-hover:opacity-100 transition-opacity"
              >
                <Edit2 size={12} />
                编辑公告
              </button>
            )}
          </div>

          {isNotesEditing ? (
            <div className="space-y-2.5">
              <textarea
                className="w-full bg-surface-muted/80 border border-line-strong rounded-xl p-3 text-sm text-ink focus:border-accent focus:ring-4 focus:ring-accent/10 outline-none transition-all custom-scrollbar"
                rows={4}
                value={siteNotes}
                onChange={(e) => setSiteNotes(e.target.value)}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsNotesEditing(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-cta text-cta-ink hover:opacity-90 transition-all"
                >
                  <Check size={13} />
                  完成编辑
                </button>
              </div>
            </div>
          ) : (
            <div className="text-ink-muted text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
              {renderedContent}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
};
