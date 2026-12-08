import React, { useMemo, memo } from 'react';
import { motion } from 'framer-motion';
import { Edit2, FolderOutput, X } from 'lucide-react';
import { useImageDimensions } from '../../hooks/useImageDimensions';
import { getAdaptiveModalStyle } from '../../utils/image';
import { PromptViewer } from '../prompts/PromptViewer';
import { PromptForm } from '../prompts/PromptForm';

export const PromptDetailModal = memo(({
  editingPrompt,
  isAdmin,
  isViewingFavorite,
  isLocalEditing,
  commonTags,
  setCommonTags,
  onSavePrompt,
  onDeletePrompt,
  onOpenMoveModal,
  onSubmissionAction,
  onLocalAction,
  onClose,
}) => {
  const firstImage = useMemo(() => {
    if (!editingPrompt) return null;
    const images =
      Array.isArray(editingPrompt.images) && editingPrompt.images.length > 0
        ? editingPrompt.images
        : editingPrompt.image
        ? [editingPrompt.image]
        : [];
    return images.length > 0 ? images[0] : null;
  }, [editingPrompt]);

  const {
    orientation: imageOrientation,
    aspectRatio: imageAspectRatio,
    isLoading: isImageLoading,
  } = useImageDimensions(firstImage);

  const adaptiveModalStyle = useMemo(() => {
    if (!firstImage || isImageLoading) {
      return { maxWidth: '768px' };
    }
    return getAdaptiveModalStyle(imageOrientation, imageAspectRatio);
  }, [firstImage, imageOrientation, imageAspectRatio, isImageLoading]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 md:p-5 bg-black/55 dark:bg-black/75"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className="bg-surface-elevated surface-hairline w-full max-h-[92vh] md:max-h-[94vh] rounded-2xl md:rounded-2.5xl overflow-hidden flex flex-col p-4 md:p-6 shadow-panel"
        style={adaptiveModalStyle}
      >
        <div className="flex justify-between items-center mb-3 md:mb-4 border-b border-line pb-3 gap-2">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-8 h-8 md:w-9 md:h-9 bg-accent-soft border border-accent/20 rounded-xl flex items-center justify-center text-accent-ink shrink-0">
              <Edit2 size={15} />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-extrabold text-base md:text-lg text-ink truncate">
                {editingPrompt && !isAdmin && !isLocalEditing
                  ? editingPrompt.title
                  : editingPrompt
                  ? '编辑盒子'
                  : '新建盒子'}
              </h3>
              {isViewingFavorite && editingPrompt && (
                <span className="shrink-0 text-[10px] font-semibold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 px-2 py-0.5 rounded-full hidden sm:inline">
                  本地收藏
                </span>
              )}
            </div>
          </div>

          {isAdmin && editingPrompt && editingPrompt.id && (
            <button
              type="button"
              onClick={() => onOpenMoveModal(editingPrompt)}
              className="px-3 py-1.5 bg-accent-soft text-accent-ink border border-accent/25 hover:bg-accent hover:text-white dark:hover:text-slate-950 text-xs font-semibold rounded-xl transition-all flex items-center gap-1 shrink-0"
            >
              <FolderOutput size={13} />
              <span className="hidden sm:inline">移动分区</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-surface-muted hover:bg-line text-ink-muted hover:text-ink transition-colors shrink-0"
            aria-label="关闭弹窗"
          >
            <X size={17} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 md:pr-2">
          {isAdmin ? (
            <PromptForm
              initialData={editingPrompt}
              commonTags={commonTags}
              setCommonTags={setCommonTags}
              onSave={onSavePrompt}
              onDelete={onDeletePrompt}
            />
          ) : isLocalEditing ? (
            <PromptForm
              initialData={editingPrompt}
              commonTags={commonTags}
              setCommonTags={setCommonTags}
              onSave={onSavePrompt}
            />
          ) : editingPrompt && !isViewingFavorite ? (
            <PromptViewer
              prompt={editingPrompt}
              onSubmissionAction={onSubmissionAction}
              orientation={imageOrientation}
              isFromFavorite={false}
            />
          ) : editingPrompt && isViewingFavorite ? (
            <PromptViewer
              prompt={editingPrompt}
              onSubmissionAction={onSubmissionAction}
              orientation={imageOrientation}
              isFromFavorite={true}
              onLocalAction={onLocalAction}
            />
          ) : (
            <PromptForm
              initialData={null}
              commonTags={commonTags}
              setCommonTags={setCommonTags}
              onSave={onSavePrompt}
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
});
