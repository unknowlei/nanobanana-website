import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FolderOutput, FolderInput, X, AlertTriangle, EyeOff } from 'lucide-react';

const ModalBackdrop = ({ children, onClose, zIndex = 'z-[100]' }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.16 }}
    onClick={onClose}
    className={`fixed inset-0 ${zIndex} flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 backdrop-blur-sm`}
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 8 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      onClick={(e) => e.stopPropagation()}
      className="w-full flex justify-center"
    >
      {children}
    </motion.div>
  </motion.div>
);

export const MoveToSectionModal = ({ prompt, sections, currentSectionId, onMove, onClose }) => {
  const [selectedSectionId, setSelectedSectionId] = useState(null);

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="bg-surface-elevated surface-hairline w-full max-w-md rounded-2.5xl p-6 shadow-panel">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-extrabold text-ink flex items-center gap-2">
            <FolderOutput className="w-5 h-5 text-accent" />
            移动到其他分区
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <p className="text-xs text-ink-muted mb-4">
          将 <span className="font-bold text-ink">"{prompt.title}"</span> 移动到：
        </p>
        <div className="max-h-[50vh] overflow-y-auto custom-scrollbar space-y-2">
          {sections.map((section) => {
            const isCurrent = section.id === currentSectionId;
            const isSelected = selectedSectionId === section.id;
            return (
              <button
                type="button"
                key={section.id}
                onClick={() => setSelectedSectionId(section.id)}
                disabled={isCurrent}
                className={`w-full text-left px-4 py-3 rounded-xl transition-all font-semibold text-sm flex items-center justify-between border ${
                  isCurrent
                    ? 'bg-surface-muted/60 text-ink-subtle border-line cursor-not-allowed'
                    : isSelected
                    ? 'bg-accent text-white dark:text-slate-950 border-accent shadow-sm'
                    : 'bg-surface text-ink border-line hover:border-accent/50 hover:bg-accent-soft/40'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  {section.title}
                  {isCurrent && (
                    <span className="text-[10px] bg-surface px-1.5 py-0.5 rounded border border-line">当前</span>
                  )}
                </span>
                <span className={`font-mono text-xs ${isSelected ? 'opacity-85' : 'text-ink-subtle'}`}>
                  {section.prompts.length} 个
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2.5 mt-5 pt-4 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-surface-muted text-ink-muted hover:text-ink font-semibold rounded-xl transition-colors text-xs"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              if (selectedSectionId) {
                onMove(prompt.id, currentSectionId, selectedSectionId);
                onClose();
              }
            }}
            disabled={!selectedSectionId}
            className="flex-1 py-2.5 bg-cta text-cta-ink font-semibold rounded-xl hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs flex items-center justify-center gap-1.5"
          >
            <FolderOutput size={14} />
            确认移动
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
};

export const RestrictedWarningModal = ({ onCancel, onConfirm }) => (
  <ModalBackdrop onClose={onCancel} zIndex="z-[60]">
    <div className="bg-surface-elevated border-2 border-rose-500/35 w-full max-w-lg rounded-2.5xl p-6 sm:p-7 shadow-panel">
      <div className="flex items-center justify-center mb-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/12 text-rose-500 flex items-center justify-center border border-rose-500/25">
          <AlertTriangle size={30} />
        </div>
      </div>
      <h3 className="text-lg font-extrabold text-rose-600 dark:text-rose-400 text-center mb-4">
        此子区已被標記為重口（官方聲明）
      </h3>
      <div className="text-sm font-medium text-ink-muted leading-relaxed space-y-2.5 mb-6 text-center font-traditional">
        <p>
          請注意，這子区的內容過於重口味，可能會使人產生惡心、頭暈等不適症狀，亦有可能使閣下情緒有負面影響，因此我們認為這個本子不適合任何人仕觀看。
        </p>
        <p>
          如閣下仍然執意決定要觀看，請閣下自行承受觀看後的後果。若有任何不適症狀，請立刻停止觀看並及時向醫師尋求幫助
        </p>
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 bg-surface-muted text-ink font-semibold rounded-xl border border-line hover:border-line-strong transition-colors text-xs"
        >
          取消 / Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl shadow-sm transition-colors text-xs"
        >
          我已了解，继续观看
        </button>
      </div>
    </div>
  </ModalBackdrop>
);

export const BlacklistConfirmModal = ({
  prompt,
  optOut,
  setOptOut,
  onCancel,
  onConfirm,
}) => (
  <ModalBackdrop onClose={onCancel} zIndex="z-[110]">
    <div className="bg-surface-elevated surface-hairline w-full max-w-md rounded-2.5xl p-6 shadow-panel">
      <div className="flex items-start gap-3.5 mb-4">
        <div className="w-10 h-10 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
          <EyeOff size={19} />
        </div>
        <div className="min-w-0">
          <h3 className="font-bold text-ink text-base">拉黑这个提示词？</h3>
          <p className="text-xs text-ink-muted mt-1 truncate">{prompt.title || '未命名提示词'}</p>
        </div>
      </div>
      <p className="text-sm text-ink-muted leading-relaxed mb-4">
        确认后会从当前浏览器中隐藏该提示词，并从收藏中移除。此操作不会删除仓库数据。
      </p>
      <label className="flex items-center gap-2.5 p-3 rounded-xl bg-surface-muted border border-line text-xs font-medium text-ink-muted cursor-pointer mb-5 select-none">
        <input
          type="checkbox"
          checked={optOut}
          onChange={(e) => setOptOut(e.target.checked)}
          className="w-4 h-4 accent-rose-500 rounded"
        />
        今后不再提醒
      </label>
      <div className="flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl bg-surface-muted text-ink-muted hover:text-ink text-xs font-semibold transition-colors"
        >
          取消
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
        >
          确认拉黑
        </button>
      </div>
    </div>
  </ModalBackdrop>
);

export const ImportSectionModal = ({ sections, onSelect, onClose }) => (
  <ModalBackdrop onClose={onClose} zIndex="z-50">
    <div className="bg-surface-elevated surface-hairline w-full max-w-md rounded-2.5xl p-6 shadow-panel">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-base font-extrabold text-ink flex items-center gap-2">
          <FolderInput className="w-5 h-5 text-accent" />
          选择导入分区
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
        >
          <X size={18} />
        </button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto custom-scrollbar space-y-2">
        {sections.map((section) => (
          <button
            type="button"
            key={section.id}
            onClick={() => onSelect(section.id)}
            className="w-full text-left px-4 py-3 rounded-xl bg-surface hover:bg-accent-soft/60 border border-line hover:border-accent/40 transition-all font-semibold text-sm text-ink flex items-center justify-between group"
          >
            <span className="group-hover:text-accent-ink transition-colors">{section.title}</span>
            <span className="font-mono text-xs text-ink-subtle group-hover:text-accent-ink">
              {section.prompts.length} 个
            </span>
          </button>
        ))}
      </div>
    </div>
  </ModalBackdrop>
);

export const SectionSettingsModal = ({ editingSection, setEditingSection, onCancel, onConfirm }) => (
  <ModalBackdrop onClose={onCancel} zIndex="z-50">
    <div className="bg-surface-elevated surface-hairline p-6 sm:p-7 rounded-2.5xl w-full max-w-sm shadow-panel">
      <h3 className="font-extrabold mb-5 text-lg text-ink">分区设置</h3>
      <div className="space-y-3.5 mb-6">
        <div>
          <label className="text-xs font-semibold text-ink-muted block mb-1.5">分区名称</label>
          <input
            value={editingSection.title}
            onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })}
            className="w-full bg-surface-muted border border-line px-3.5 py-2.5 rounded-xl outline-none focus:bg-surface focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all font-medium text-sm text-ink"
            placeholder="例如：动漫 SFW"
          />
        </div>
        <label className="flex items-center gap-2.5 p-3 bg-surface-muted/80 border border-line rounded-xl cursor-pointer hover:border-line-strong transition-colors select-none">
          <input
            type="checkbox"
            checked={editingSection.defaultCollapsed || false}
            onChange={(e) => setEditingSection({ ...editingSection, defaultCollapsed: e.target.checked })}
            className="w-4 h-4 accent-teal-600 rounded"
          />
          <span className="text-xs font-semibold text-ink-muted">默认折叠（游客模式）</span>
        </label>
        <label className="flex items-center gap-2.5 p-3 bg-rose-500/10 border border-rose-500/25 rounded-xl cursor-pointer hover:bg-rose-500/15 transition-colors select-none">
          <input
            type="checkbox"
            checked={editingSection.isRestricted || false}
            onChange={(e) => setEditingSection({ ...editingSection, isRestricted: e.target.checked })}
            className="w-4 h-4 accent-rose-600 rounded"
          />
          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
            <AlertTriangle size={13} />
            设为猎奇 / 重口分区（警示）
          </span>
        </label>
      </div>
      <div className="flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-surface-muted rounded-xl transition-colors"
        >
          取消
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-5 py-2 text-xs font-bold bg-cta text-cta-ink rounded-xl hover:opacity-90 transition-all shadow-sm"
        >
          确定
        </button>
      </div>
    </div>
  </ModalBackdrop>
);
