import React, { useState, useMemo } from 'react';
import {
  Plus, X, RefreshCw, Link as LinkIcon, Trash2, Check, MessageSquare
} from 'lucide-react';
import { getOptimizedUrl, uploadImageWithFallback, handleImageFallback } from '../../utils/image';
import { useToast } from '../ui/ToastProvider';
import { useConfirm } from '../ui/ConfirmDialog';

export const PromptForm = ({ initialData, commonTags, setCommonTags, onSave, onDelete }) => {
  const toast = useToast();
  const confirm = useConfirm();

  const getInitialImages = () => {
    if (initialData?.images && initialData.images.length > 0) return initialData.images;
    if (initialData?.image) return [initialData.image];
    return [];
  };

  const [formData, setFormData] = useState({
    id: initialData?.id || '',
    title: initialData?.title || '',
    tags: initialData?.tags || [],
    contributor: initialData?.contributor || '',
    content: initialData?.content || '',
    notes: initialData?.notes || '',
    images: getInitialImages(),
    similar: initialData?.similar || [],
  });
  const [activeTab, setActiveTab] = useState(0);
  const [tagInput, setTagInput] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const currentContent = useMemo(
    () => (activeTab === 0 ? formData.content : formData.similar[activeTab - 1]?.content || ''),
    [formData, activeTab]
  );

  const currentContributor = useMemo(
    () => (activeTab === 0 ? formData.contributor : formData.similar[activeTab - 1]?.contributor || ''),
    [formData, activeTab]
  );

  const currentNotes = useMemo(
    () => (activeTab === 0 ? formData.notes || '' : formData.similar[activeTab - 1]?.notes || ''),
    [formData, activeTab]
  );

  const updateContent = (val) => {
    setFormData((prev) => {
      if (activeTab === 0) return { ...prev, content: val };
      const newSimilar = [...prev.similar];
      if (!newSimilar[activeTab - 1]) newSimilar[activeTab - 1] = { content: '' };
      newSimilar[activeTab - 1] = { ...newSimilar[activeTab - 1], content: val };
      return { ...prev, similar: newSimilar };
    });
  };

  const updateContributor = (val) => {
    setFormData((prev) => {
      if (activeTab === 0) return { ...prev, contributor: val };
      const newSimilar = [...prev.similar];
      if (!newSimilar[activeTab - 1]) newSimilar[activeTab - 1] = { content: '', contributor: '' };
      newSimilar[activeTab - 1] = { ...newSimilar[activeTab - 1], contributor: val };
      return { ...prev, similar: newSimilar };
    });
  };

  const updateNotes = (val) => {
    setFormData((prev) => {
      if (activeTab === 0) return { ...prev, notes: val };
      const newSimilar = [...prev.similar];
      if (!newSimilar[activeTab - 1]) newSimilar[activeTab - 1] = { content: '', notes: '' };
      newSimilar[activeTab - 1] = { ...newSimilar[activeTab - 1], notes: val };
      return { ...prev, similar: newSimilar };
    });
  };

  const addSimilarPage = () => {
    setFormData((prev) => ({ ...prev, similar: [...prev.similar, { content: '' }] }));
    setActiveTab(formData.similar.length + 1);
  };

  const removeSimilarPage = async (index) => {
    const ok = await confirm({
      title: '删除变体页面',
      message: `确定要删除「变体 ${index + 1}」吗？`,
      confirmText: '删除',
      danger: true,
    });
    if (!ok) return;
    setFormData((prev) => ({ ...prev, similar: prev.similar.filter((_, i) => i !== index) }));
    setActiveTab(0);
  };

  const processFiles = async (files) => {
    if (!files || files.length === 0) return;
    setIsCompressing(true);
    for (let i = 0; i < files.length; i++) {
      try {
        const result = await uploadImageWithFallback(files[i]);
        if (result.success) {
          setFormData((prev) => ({ ...prev, images: [...prev.images, result.url] }));
        } else {
          toast.error('图片上传失败');
        }
      } catch (err) {
        toast.error('网络错误，上传失败');
      }
    }
    setIsCompressing(false);
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    setFormData((prev) => ({ ...prev, images: [...prev.images, urlInput.trim()] }));
    setUrlInput('');
  };

  const removeImage = (idxToRemove) => {
    setFormData((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idxToRemove) }));
  };

  const removeCommonTag = async (t) => {
    const ok = await confirm({
      title: '删除全局标签',
      message: `确定要从常用标签列表中删除 "${t}" 吗？`,
      confirmText: '删除',
      danger: true,
    });
    if (ok) setCommonTags((p) => p.filter((x) => x !== t));
  };

  const inputBase =
    'w-full bg-surface-muted/80 border border-line rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle outline-none focus:bg-surface focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold text-ink-muted block mb-1.5">标题</label>
          <input
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="给提示词起个好记的名字"
            className={inputBase}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-ink-muted block mb-1.5">
            投稿人 ({activeTab === 0 ? '主' : `变体 ${activeTab}`})
          </label>
          <input
            value={currentContributor}
            onChange={(e) => updateContributor(e.target.value)}
            placeholder="作者或来源 ID"
            className={inputBase}
          />
        </div>
      </div>

      {/* Variant Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-line no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab(0)}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
            activeTab === 0 ? 'bg-cta text-cta-ink shadow-sm' : 'bg-surface-muted text-ink-muted hover:text-ink'
          }`}
        >
          主页面
        </button>
        {formData.similar.map((_, idx) => (
          <div key={idx} className="relative group">
            <button
              type="button"
              onClick={() => setActiveTab(idx + 1)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === idx + 1
                  ? 'bg-accent text-white dark:text-slate-950 shadow-sm'
                  : 'bg-surface-muted text-ink-muted hover:text-ink'
              }`}
            >
              变体 {idx + 1}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeSimilarPage(idx);
              }}
              className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
            >
              <X size={9} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={addSimilarPage}
          className="px-2.5 py-1.5 rounded-xl bg-surface-muted text-ink-muted hover:bg-accent-soft hover:text-accent-ink transition-all"
          title="新增变体"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Content */}
      <div>
        <label className="font-mono text-[11px] font-semibold text-ink-subtle block mb-1.5 uppercase tracking-wider">
          提示词内容 ({activeTab === 0 ? '主' : `变体 ${activeTab}`})
        </label>
        <textarea
          value={currentContent}
          onChange={(e) => updateContent(e.target.value)}
          rows={5}
          className={`${inputBase} font-mono leading-relaxed custom-scrollbar`}
          placeholder="在此输入 Prompt..."
        />
      </div>

      {/* Notes */}
      <div>
        <label className="font-mono text-[11px] font-semibold text-banana-ink mb-1.5 uppercase tracking-wider flex items-center gap-1">
          <MessageSquare size={12} />
          作者备注 ({activeTab === 0 ? '主' : `变体 ${activeTab}`})
        </label>
        <textarea
          value={currentNotes}
          onChange={(e) => updateNotes(e.target.value)}
          rows={2}
          className="w-full bg-banana-soft/75 border border-banana/30 rounded-xl p-3 text-sm text-banana-ink placeholder:text-banana-ink/50 outline-none focus:border-banana focus:ring-4 focus:ring-banana/15 transition-all"
          placeholder="添加备注说明、使用技巧、比例建议等..."
        />
      </div>

      {/* Images */}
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
        className={`rounded-2xl border-2 border-dashed p-3.5 transition-all ${
          isDragOver ? 'border-accent bg-accent-soft/60' : 'border-line-strong hover:border-accent/50'
        }`}
      >
        <label className="font-mono text-[11px] font-semibold text-ink-subtle block mb-2.5 uppercase tracking-wider">
          配图 ({formData.images.length}) · 全局共享
        </label>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {formData.images.map((img, idx) => (
              <div
                key={idx}
                className="relative aspect-square bg-surface-muted rounded-xl overflow-hidden border border-line group"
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
                  className="absolute top-1.5 right-1.5 bg-rose-500 text-white p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <label
              className={`aspect-square bg-surface hover:bg-accent-soft/60 text-accent-ink rounded-xl cursor-pointer flex flex-col items-center justify-center gap-1 transition-all border border-dashed border-accent/40 ${
                isCompressing ? 'opacity-50' : ''
              }`}
            >
              {isCompressing ? <RefreshCw className="animate-spin" size={18} /> : <Plus size={20} />}
              <span className="text-[10px] font-semibold">{isCompressing ? '上传中' : '添加/拖入'}</span>
              <input
                type="file"
                className="hidden"
                accept="image/*"
                disabled={isCompressing}
                multiple
                onChange={(e) => processFiles(e.target.files)}
              />
            </label>
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex-1 relative">
              <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle w-4 h-4" />
              <input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddUrl()}
                placeholder="或粘贴图片链接"
                className={`${inputBase} pl-9 py-2 text-xs`}
              />
            </div>
            <button
              type="button"
              onClick={handleAddUrl}
              disabled={!urlInput.trim()}
              className="px-3.5 py-2 bg-surface-muted text-ink-muted font-semibold text-xs rounded-xl hover:bg-accent-soft hover:text-accent-ink disabled:opacity-40 transition-colors shrink-0"
            >
              添加链接
            </button>
          </div>
        </div>
      </div>

      {/* Tags */}
      <div>
        <label className="font-mono text-[11px] font-semibold text-ink-subtle block mb-2 uppercase tracking-wider">
          标签
        </label>
        <div className="flex flex-wrap gap-2 p-3 bg-surface-muted/70 rounded-2xl border border-line">
          {commonTags.map((t) => {
            const active = formData.tags.includes(t);
            return (
              <span
                key={t}
                className={`group inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full transition-all font-semibold cursor-pointer border ${
                  active
                    ? 'bg-accent text-white dark:text-slate-950 border-accent shadow-sm'
                    : 'bg-surface text-ink-muted border-line hover:text-ink'
                }`}
              >
                <span
                  onClick={() =>
                    setFormData((p) => ({
                      ...p,
                      tags: p.tags.includes(t) ? p.tags.filter((x) => x !== t) : [...p.tags, t],
                    }))
                  }
                >
                  {t}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeCommonTag(t);
                  }}
                  className={`p-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-rose-500 hover:text-white ${
                    active ? 'text-white/75' : 'text-ink-subtle'
                  }`}
                >
                  <X size={10} />
                </button>
              </span>
            );
          })}
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="+ 回车新建"
            className="w-24 text-xs bg-transparent border-b border-line-strong text-ink placeholder:text-ink-subtle outline-none focus:border-accent px-1.5 py-1 transition-colors"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && tagInput.trim()) {
                if (!commonTags.includes(tagInput.trim())) {
                  setCommonTags([...commonTags, tagInput.trim()]);
                }
                setTagInput('');
              }
            }}
          />
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex justify-between items-center pt-4 border-t border-line">
        {initialData && initialData.id && onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(initialData.id)}
            className="text-rose-500 text-xs font-semibold hover:bg-rose-500/10 px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5"
          >
            <Trash2 size={14} />
            删除提示词
          </button>
        ) : (
          <div />
        )}
        <button
          type="button"
          disabled={isCompressing}
          onClick={() => {
            if (!formData.title.trim()) {
              toast.warning('请填写标题');
              return;
            }
            onSave(formData);
          }}
          className="bg-cta text-cta-ink px-6 py-2.5 rounded-xl text-xs font-bold hover:opacity-90 active:scale-[0.98] transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50"
        >
          <Check size={15} />
          保存盒子
        </button>
      </div>
    </div>
  );
};
