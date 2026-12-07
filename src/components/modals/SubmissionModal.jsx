import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Send, X, Smile, Loader2, Plus } from 'lucide-react';
import { submitPrompt } from '../../firebase';
import { getOptimizedUrl, uploadImageWithFallback, handleImageFallback } from '../../utils/image';
import { useToast } from '../ui/ToastProvider';

export const SubmissionModal = ({
  onClose,
  commonTags = [],
  mode = 'create',
  initialData = null,
  onLocalSubmit = null,
}) => {
  const toast = useToast();
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    images: [],
    tags: [],
    contributor: '',
    notes: '',
  });
  const [isUploading, setIsUploading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [contributorHistory, setContributorHistory] = useState([]);

  useEffect(() => {
    const stored = localStorage.getItem('nanobanana_contributor_history');
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        setContributorHistory(parsed.filter((v) => typeof v === 'string').slice(0, 3));
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (!initialData) return;
    if (mode === 'edit') {
      setFormData({
        title: initialData.title,
        content: initialData.content,
        images: initialData.images || (initialData.image ? [initialData.image] : []),
        tags: Array.isArray(initialData.tags) ? initialData.tags : [],
        contributor: initialData.contributor || '',
        notes: initialData.notes || '',
      });
    } else if (mode === 'edit-variant') {
      const variantData = initialData.variantData || {};
      setFormData({
        title: initialData.title + ` (变体 ${initialData.variantIndex + 1})`,
        content: variantData.content || '',
        images: initialData.images || (initialData.image ? [initialData.image] : []),
        tags: Array.isArray(initialData.tags) ? initialData.tags : [],
        contributor: variantData.contributor || '',
        notes: variantData.notes || '',
      });
    } else if (mode === 'variant') {
      setFormData({
        title: initialData.title + ' (变体)',
        content: '',
        images: initialData.images || (initialData.image ? [initialData.image] : []),
        tags: Array.isArray(initialData.tags) ? initialData.tags : [],
        contributor: '',
        notes: '',
      });
    }
  }, [initialData, mode]);

  const processFiles = async (files) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    for (let i = 0; i < files.length; i++) {
      try {
        const result = await uploadImageWithFallback(files[i]);
        if (result.success) {
          setFormData((prev) => ({ ...prev, images: [...prev.images, result.url] }));
        } else {
          toast.error('上传失败');
        }
      } catch (err) {
        toast.error('网络错误');
      }
    }
    setIsUploading(false);
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    setFormData((prev) => ({ ...prev, images: [...prev.images, urlInput.trim()] }));
    setUrlInput('');
  };

  const removeImage = (idx) => {
    if (mode === 'variant' && initialData && idx < (initialData.images?.length || 0)) {
      toast.warning('变体模式下，原图不可删除');
      return;
    }
    setFormData((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }));
  };

  const toggleTag = (tag) => {
    setFormData((prev) => {
      const tags = prev.tags.includes(tag) ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag];
      return { ...prev, tags };
    });
  };

  const handleDirectSubmit = async () => {
    if (!formData.content.trim()) {
      toast.warning('请至少填写【Prompt 内容】');
      return;
    }

    setIsSending(true);
    try {
      const actionType = mode === 'edit-variant' ? 'edit-variant' : mode;
      const submissionData = {
        title: mode === 'variant' || mode === 'edit-variant' ? initialData.title : formData.title,
        content: formData.content,
        images: formData.images,
        tags: formData.tags,
        contributor: formData.contributor || '匿名',
        notes: formData.notes || '',
        action: actionType,
        targetId: initialData ? initialData.id : null,
        variantIndex: mode === 'edit-variant' ? initialData.variantIndex : null,
        originalTitle: initialData ? initialData.title : null,
        submissionType:
          mode === 'edit-variant'
            ? '修改变体'
            : mode === 'variant'
            ? '新增变体'
            : mode === 'edit'
            ? '修改原贴'
            : '全新投稿',
      };

      const result = await submitPrompt(submissionData);
      if (result.success) {
        const trimmedContributor = (formData.contributor || '').trim();
        if (trimmedContributor) {
          const nextHistory = [trimmedContributor, ...contributorHistory.filter((v) => v !== trimmedContributor)].slice(
            0,
            3
          );
          setContributorHistory(nextHistory);
          localStorage.setItem('nanobanana_contributor_history', JSON.stringify(nextHistory));
        }
        if (typeof onLocalSubmit === 'function') {
          onLocalSubmit(submissionData, initialData);
        }
        toast.success('投稿成功！管理员审核后将生效，并已暂存至右侧收藏栏');
        onClose();
      } else {
        throw new Error(result.error || '提交失败');
      }
    } catch (error) {
      toast.error('投稿失败，请检查网络或稍后重试');
      console.error(error);
    } finally {
      setIsSending(false);
    }
  };

  const safeCommonTags = Array.isArray(commonTags) ? commonTags.filter((t) => typeof t === 'string') : [];
  const modalTitle =
    mode === 'edit-variant'
      ? '修改变体投稿'
      : mode === 'variant'
      ? '新增变体投稿'
      : mode === 'edit'
      ? '修改原投稿'
      : '投稿提示词';

  const inputBase =
    'w-full bg-surface-muted/80 border border-line rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle outline-none focus:bg-surface focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-surface-elevated surface-hairline w-full max-w-lg max-h-[90vh] overflow-y-auto custom-scrollbar rounded-2.5xl p-6 sm:p-7 shadow-panel"
      >
        <div className="flex justify-between items-center mb-5 pb-3 border-b border-line">
          <h3 className="text-lg font-extrabold text-ink flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-accent-soft text-accent-ink flex items-center justify-center">
              <Send size={15} />
            </span>
            {modalTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-ink-muted block mb-1.5">
              标题 {mode !== 'create' && <span className="text-ink-subtle">(不可修改)</span>}
            </label>
            <input
              value={mode === 'variant' ? initialData.title : formData.title}
              disabled={mode !== 'create'}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className={`${inputBase} disabled:opacity-55 disabled:cursor-not-allowed`}
              placeholder="给你的灵感起个名"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-muted block mb-1.5">投稿人 ID（选填）</label>
            <div className="relative">
              <Smile className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle w-4 h-4" />
              <input
                list="contributor-history-list"
                value={formData.contributor}
                onChange={(e) => setFormData({ ...formData, contributor: e.target.value })}
                className={`${inputBase} pl-10`}
                placeholder="匿名"
              />
              <datalist id="contributor-history-list">
                {contributorHistory.map((item, idx) => (
                  <option key={`${item}-${idx}`} value={item} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-muted block mb-1.5">
              Prompt 内容 <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={4}
              className={`${inputBase} font-mono custom-scrollbar`}
              placeholder={mode === 'variant' ? '请输入变体 prompt...' : '必填...'}
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-banana-ink block mb-1.5">作者备注（选填）</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              className="w-full bg-banana-soft/75 border border-banana/30 rounded-xl p-3 text-sm text-banana-ink placeholder:text-banana-ink/50 outline-none focus:border-banana focus:ring-4 focus:ring-banana/15 transition-all"
              placeholder="添加备注说明、使用技巧等..."
            />
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragOver(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              processFiles(e.dataTransfer.files);
            }}
            className={`rounded-2xl border-2 border-dashed p-3 transition-all ${
              isDragOver ? 'border-accent bg-accent-soft/60' : 'border-line-strong'
            }`}
          >
            <label className="text-xs font-semibold text-ink-muted block mb-2 px-1">
              配图 ({formData.images.length}) · {mode === 'variant' ? '新增图片' : '拖拽/多选'}
            </label>
            <div className="grid grid-cols-3 gap-2 mb-2.5">
              {formData.images.map((img, idx) => (
                <div
                  key={idx}
                  className="relative aspect-square rounded-xl overflow-hidden border border-line group bg-surface-muted"
                >
                  <img
                    src={getOptimizedUrl(img, 200) || img}
                    onError={(e) => handleImageFallback(e, img)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    alt=""
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute top-1 right-1 bg-rose-500 text-white p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
              <label
                className={`aspect-square bg-accent-soft/70 text-accent-ink rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-accent-soft transition-all border border-dashed border-accent/40 ${
                  isUploading ? 'opacity-50' : ''
                }`}
              >
                {isUploading ? <Loader2 className="animate-spin w-5 h-5" /> : <Plus className="w-5 h-5" />}
                <span className="text-[10px] font-semibold mt-1 text-center px-1">
                  {isUploading ? '上传中' : '点击/拖入'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={isUploading}
                  onChange={(e) => processFiles(e.target.files)}
                />
              </label>
            </div>
            <div className="flex gap-2">
              <input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                placeholder="或粘贴图片链接"
                className={`${inputBase} py-2 text-xs`}
              />
              <button
                type="button"
                onClick={handleAddUrl}
                disabled={!urlInput.trim()}
                className="px-3 py-1.5 bg-surface-muted text-ink-muted hover:text-ink text-xs font-semibold rounded-xl disabled:opacity-40 shrink-0"
              >
                添加
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-ink-muted block mb-2">标签（选填）</label>
            {safeCommonTags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 p-3 bg-surface-muted/70 rounded-2xl border border-line max-h-32 overflow-y-auto custom-scrollbar">
                {safeCommonTags.map((t) => {
                  const active = formData.tags.includes(t);
                  return (
                    <span
                      key={t}
                      onClick={() => toggleTag(t)}
                      className={`px-3 py-1 text-xs font-semibold rounded-full cursor-pointer transition-all select-none border ${
                        active
                          ? 'bg-accent text-white dark:text-slate-950 border-accent shadow-sm'
                          : 'bg-surface text-ink-muted border-line hover:text-ink'
                      }`}
                    >
                      {t}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-ink-subtle p-3 bg-surface-muted rounded-xl text-center">暂无可用标签</div>
            )}
          </div>

          <button
            type="button"
            onClick={handleDirectSubmit}
            disabled={isUploading || isSending}
            className="w-full py-3 bg-cta text-cta-ink hover:opacity-90 rounded-xl font-bold text-sm shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.99]"
          >
            {isSending ? <Loader2 className="animate-spin w-4 h-4" /> : <Send className="w-4 h-4" />}
            {isSending ? '投递中...' : '立即投稿'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
