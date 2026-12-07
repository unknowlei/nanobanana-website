import React from 'react';
import { motion } from 'framer-motion';
import {
  X, RefreshCw, Plus, UploadCloud, MessageSquare, AlertTriangle, AlertCircle, CheckCircle, Trash2
} from 'lucide-react';
import { getOptimizedUrl, handleImageFallback } from '../../utils/image';

export const SubmissionReviewModal = ({
  viewingSubmission,
  setViewingSubmission,
  sections,
  selectedSection,
  setSelectedSection,
  findPromptByIdOrTitle,
  findOriginalSection,
  reviewImageUrlInput,
  setReviewImageUrlInput,
  isReviewImageUploading,
  isReviewImageDragOver,
  setIsReviewImageDragOver,
  reviewDraggingImageIndex,
  setReviewDraggingImageIndex,
  uploadReviewImages,
  removeReviewImage,
  addReviewImageByUrl,
  onApproveWithSection,
  onRejectSubmission,
  onClose,
}) => {
  if (!viewingSubmission) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9999] flex items-start justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="bg-surface-elevated surface-hairline w-full max-w-4xl my-8 rounded-2.5xl shadow-panel overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-surface border-b border-line p-5 flex justify-between items-start gap-3">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={viewingSubmission.title || ''}
              onChange={(e) => setViewingSubmission({ ...viewingSubmission, title: e.target.value })}
              className="text-lg font-extrabold text-ink bg-transparent w-full border border-transparent hover:border-line focus:border-accent focus:bg-surface-muted/50 rounded-xl px-2.5 py-1 outline-none transition-colors"
              placeholder="输入标题"
            />
            <div className="flex items-center gap-3 mt-2 px-2.5">
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  viewingSubmission.action === 'create'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : viewingSubmission.action === 'edit'
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                }`}
              >
                {viewingSubmission.submissionType}
              </span>
              <span className="text-xs text-ink-muted">投稿人: {viewingSubmission.contributor}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-surface-muted rounded-xl text-ink-muted hover:text-ink transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Images Drag & Reorder */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsReviewImageDragOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsReviewImageDragOver(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsReviewImageDragOver(false);
              uploadReviewImages(e.dataTransfer.files);
            }}
            className={`rounded-2xl border-2 border-dashed p-3.5 transition-all ${
              isReviewImageDragOver ? 'border-accent bg-accent-soft/50' : 'border-line-strong bg-surface-muted/40'
            }`}
          >
            <div className="flex justify-between items-center mb-3">
              <div className="text-xs font-bold text-ink-muted">
                配图 ({Array.isArray(viewingSubmission.images) ? viewingSubmission.images.length : 0})
              </div>
              <div className="text-[11px] text-ink-subtle">拖拽上传 / 粘贴链接 / 拖拽排序</div>
            </div>

            {Array.isArray(viewingSubmission.images) && viewingSubmission.images.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                {viewingSubmission.images.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    draggable
                    onDragStart={() => setReviewDraggingImageIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (reviewDraggingImageIndex === null || reviewDraggingImageIndex === idx) return;
                      setViewingSubmission((prev) => {
                        const next = Array.isArray(prev?.images) ? [...prev.images] : [];
                        const [moved] = next.splice(reviewDraggingImageIndex, 1);
                        next.splice(idx, 0, moved);
                        return { ...prev, images: next };
                      });
                      setReviewDraggingImageIndex(null);
                    }}
                    onDragEnd={() => setReviewDraggingImageIndex(null)}
                    className="relative aspect-square rounded-xl overflow-hidden border border-line bg-surface cursor-grab active:cursor-grabbing"
                  >
                    <img
                      src={getOptimizedUrl(img, 400) || img}
                      onError={(e) => handleImageFallback(e, img)}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      alt={`preview-${idx}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeReviewImage(idx)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/65 hover:bg-rose-500 text-white transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}

                <label className="aspect-square rounded-xl border-2 border-dashed border-line-strong bg-surface flex flex-col items-center justify-center cursor-pointer transition-all hover:border-accent hover:bg-accent-soft/40 text-ink-muted hover:text-accent-ink">
                  {isReviewImageUploading ? <RefreshCw size={20} className="animate-spin mb-1" /> : <Plus size={22} className="mb-1" />}
                  <span className="text-[10px] font-semibold">{isReviewImageUploading ? '上传中...' : '点击添加'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    disabled={isReviewImageUploading}
                    onChange={(e) => uploadReviewImages(e.target.files)}
                  />
                </label>
              </div>
            ) : (
              <label className="h-28 rounded-xl border-2 border-dashed border-line-strong bg-surface flex flex-col items-center justify-center cursor-pointer transition-all mb-3 hover:border-accent hover:bg-accent-soft/40 text-ink-muted">
                {isReviewImageUploading ? <RefreshCw size={20} className="animate-spin mb-1" /> : <UploadCloud size={22} className="mb-1" />}
                <span className="text-xs font-semibold">{isReviewImageUploading ? '上传中...' : '点击或拖拽上传图片'}</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  disabled={isReviewImageUploading}
                  onChange={(e) => uploadReviewImages(e.target.files)}
                />
              </label>
            )}

            <div className="flex gap-2">
              <input
                value={reviewImageUrlInput}
                onChange={(e) => setReviewImageUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addReviewImageByUrl()}
                placeholder="粘贴图片链接"
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-surface border border-line text-ink focus:border-accent outline-none"
              />
              <button
                type="button"
                onClick={addReviewImageByUrl}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-surface-muted hover:bg-accent-soft text-ink-muted hover:text-accent-ink transition-colors"
              >
                添加
              </button>
            </div>
          </div>

          {/* Prompt Content */}
          <div>
            <div className="font-mono text-[11px] font-semibold text-ink-subtle mb-2 uppercase tracking-wider">
              Prompt 内容
            </div>
            <textarea
              value={viewingSubmission.content || ''}
              onChange={(e) => setViewingSubmission({ ...viewingSubmission, content: e.target.value })}
              className="w-full bg-surface-muted/80 rounded-xl p-3.5 text-sm text-ink font-mono leading-relaxed border border-line focus:border-accent outline-none transition-colors custom-scrollbar"
              rows={6}
              placeholder="输入 Prompt 内容"
            />
          </div>

          {/* Notes */}
          <div>
            <div className="font-mono text-[11px] font-semibold text-banana-ink mb-2 uppercase tracking-wider flex items-center gap-1">
              <MessageSquare size={12} />
              作者备注
            </div>
            <textarea
              value={viewingSubmission.notes || ''}
              onChange={(e) => setViewingSubmission({ ...viewingSubmission, notes: e.target.value })}
              className="w-full bg-banana-soft/75 rounded-xl p-3 text-sm text-banana-ink font-sans leading-relaxed border border-banana/30 focus:border-banana outline-none transition-colors"
              rows={2}
              placeholder="输入作者备注..."
            />
          </div>

          {/* Tags */}
          <div>
            <div className="font-mono text-[11px] font-semibold text-ink-subtle mb-2 uppercase tracking-wider">
              标签
            </div>
            <div className="flex flex-wrap gap-2">
              {viewingSubmission.tags &&
                viewingSubmission.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="bg-surface-muted border border-line text-ink-muted px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() =>
                        setViewingSubmission({
                          ...viewingSubmission,
                          tags: viewingSubmission.tags.filter((_, i) => i !== idx),
                        })
                      }
                      className="hover:text-rose-500"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
            </div>
          </div>

          {/* Target Prompt Matching Status */}
          {(viewingSubmission.action === 'variant' ||
            viewingSubmission.action === 'edit-variant' ||
            viewingSubmission.action === 'edit') &&
            viewingSubmission.targetId &&
            (() => {
              const found = findPromptByIdOrTitle(viewingSubmission.targetId, viewingSubmission.originalTitle);
              const isVariant = viewingSubmission.action === 'variant' || viewingSubmission.action === 'edit-variant';

              return (
                <div className={`border-t border-line pt-4 ${!found ? 'bg-rose-500/5 -mx-5 px-5 py-4' : ''}`}>
                  <div className="text-sm font-bold text-ink mb-2 flex items-center gap-2">
                    {isVariant ? '目标提示词' : '原提示词'}
                    {!found && <AlertTriangle size={14} className="text-rose-500" />}
                  </div>

                  {found ? (
                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-xl mb-3">
                      <div className="flex items-center gap-3">
                        {found.prompt.images && found.prompt.images.length > 0 && (
                          <img
                            src={getOptimizedUrl(found.prompt.images[0], 80) || found.prompt.images[0]}
                            onError={(e) => handleImageFallback(e, found.prompt.images[0])}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover"
                            alt=""
                          />
                        )}
                        <div>
                          <div className="font-bold text-sm text-emerald-700 dark:text-emerald-300">
                            {found.prompt.title}
                          </div>
                          <div className="text-xs text-emerald-600/80 dark:text-emerald-400/80">
                            所在分区：{found.section.title}
                          </div>
                          {found.prompt.similar && found.prompt.similar.length > 0 && (
                            <div className="text-xs text-ink-subtle">已有 {found.prompt.similar.length} 个变体</div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 mb-3">
                      <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-xl text-xs text-rose-600 dark:text-rose-400">
                        <div className="font-bold flex items-center gap-1 mb-1">
                          <AlertCircle size={14} />
                          未找到原提示词
                        </div>
                        <div>
                          原 ID: <code className="bg-rose-500/15 px-1.5 py-0.5 rounded">{viewingSubmission.targetId}</code>
                          {viewingSubmission.originalTitle && (
                            <>
                              {' '}| 原标题: <span className="font-semibold">{viewingSubmission.originalTitle}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {isVariant && (
                        <div>
                          <div className="text-xs font-semibold text-ink-muted mb-1.5">手动选择目标提示词：</div>
                          <select
                            className="w-full p-2.5 bg-surface border border-line rounded-xl text-sm text-ink focus:border-accent outline-none"
                            value={viewingSubmission.targetId}
                            onChange={(e) => {
                              const newTargetId = e.target.value;
                              let newTitle = '';
                              sections.forEach((sec) => {
                                const p = sec.prompts.find((item) => item.id === newTargetId);
                                if (p) newTitle = p.title;
                              });
                              setViewingSubmission({
                                ...viewingSubmission,
                                targetId: newTargetId,
                                originalTitle: newTitle,
                              });
                            }}
                          >
                            <option value="">-- 请选择 --</option>
                            {sections.map((section) => (
                              <optgroup key={section.id} label={section.title}>
                                {section.prompts.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.title} {p.similar && p.similar.length > 0 ? `(+${p.similar.length}变体)` : ''}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

          {/* Target Section Picker */}
          <div className="border-t border-line pt-4">
            <div className="text-sm font-bold text-ink mb-2">选择目标分区</div>
            {viewingSubmission.action !== 'create' && viewingSubmission.targetId && (
              <div className="mb-2.5 p-2.5 bg-banana-soft border border-banana/30 rounded-xl text-xs text-banana-ink">
                <span className="font-bold">原分区：</span>
                {findOriginalSection(viewingSubmission.targetId)?.title ||
                  findPromptByIdOrTitle(viewingSubmission.targetId, viewingSubmission.originalTitle)?.section?.title ||
                  '未知分区'}
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[160px] overflow-y-auto custom-scrollbar p-1">
              {sections.map((section) => {
                const active = selectedSection === section.id;
                return (
                  <button
                    type="button"
                    key={section.id}
                    onClick={() => setSelectedSection(section.id)}
                    className={`p-2.5 rounded-xl border transition-all text-left ${
                      active
                        ? 'border-accent bg-accent-soft shadow-sm'
                        : 'border-line bg-surface hover:border-accent/40'
                    }`}
                  >
                    <div className={`font-bold text-xs truncate ${active ? 'text-accent-ink' : 'text-ink'}`}>
                      {section.title}
                    </div>
                    <div className="font-mono text-[10px] text-ink-subtle mt-0.5">{section.prompts.length} 个</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => selectedSection && onApproveWithSection(viewingSubmission, selectedSection)}
              disabled={!selectedSection}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all text-sm"
            >
              <CheckCircle size={16} />
              确认到暂存队列
            </button>
            <button
              type="button"
              onClick={() => onRejectSubmission(viewingSubmission)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-bold transition-all text-sm"
            >
              <Trash2 size={16} />
              驳回删除
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
