import React, { useState, useEffect } from 'react';
import {
  Clock, CheckCircle, Loader2, RefreshCw, Archive, Check, Image as ImageIcon, User
} from 'lucide-react';
import { getPendingSubmissions } from '../../firebase';
import { getOptimizedUrl, handleImageFallback } from '../../utils/image';
import { useToast } from '../ui/ToastProvider';

export const PendingSubmissionsPanel = ({
  onViewSubmission,
  refreshKey,
  listAction,
  stagedApprovals = {},
  onSubmitApprovedBatch,
  onUnstageApproval,
  isSubmittingBatch = false,
}) => {
  const toast = useToast();
  const [submissions, setSubmissions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadSubmissions = async () => {
    setIsLoading(true);
    const result = await getPendingSubmissions();
    if (result.success) {
      setSubmissions(result.data);
    } else {
      toast.error('加载待审核投稿失败: ' + result.error);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadSubmissions();
  }, [refreshKey]);

  useEffect(() => {
    if (!listAction) return;
    if (listAction.type === 'remove') {
      setSubmissions((prev) => prev.filter((sub) => sub.id !== listAction.id));
    } else if (listAction.type === 'removeMany') {
      const ids = new Set(listAction.ids || []);
      setSubmissions((prev) => prev.filter((sub) => !ids.has(sub.id)));
    }
  }, [listAction]);

  const stagedCount = Object.keys(stagedApprovals).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-ink-muted">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
        <span className="ml-2 text-xs font-semibold">加载待审核列表...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-extrabold text-ink flex items-center gap-2">
          <Clock className="w-5 h-5 text-banana" />
          待处理投稿
          <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-surface text-ink-muted border border-line">
            {submissions.length}
          </span>
        </h3>
        <div className="flex items-center gap-2">
          {stagedCount > 0 && (
            <button
              type="button"
              onClick={onSubmitApprovedBatch}
              disabled={isSubmittingBatch}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
            >
              {isSubmittingBatch ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
              提交已确认 ({stagedCount})
            </button>
          )}
          <button
            type="button"
            onClick={loadSubmissions}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-surface border border-line hover:border-line-strong text-ink-muted hover:text-ink transition-colors"
            title="刷新待审核列表"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {submissions.length === 0 ? (
        <div className="text-center py-12 text-ink-subtle">
          <Archive className="w-10 h-10 mx-auto mb-2 opacity-40" />
          <p className="text-xs font-medium">暂无待处理投稿</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              onClick={() => onViewSubmission(sub)}
              className={`group relative bg-surface rounded-2xl overflow-hidden border-2 transition-all duration-300 cursor-pointer hover:shadow-gallery-hover hover:-translate-y-0.5 ${
                stagedApprovals[sub.id]
                  ? 'border-emerald-500 ring-4 ring-emerald-500/15'
                  : 'border-line hover:border-accent/60'
              }`}
            >
              {stagedApprovals[sub.id] && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUnstageApproval(sub.id);
                  }}
                  className="absolute top-2 left-2 z-20 w-7 h-7 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-md transition-colors"
                  title="取消暂存"
                >
                  <Check size={15} />
                </button>
              )}
              <div className="aspect-square bg-surface-muted relative overflow-hidden">
                {sub.images && sub.images.length > 0 ? (
                  <img
                    src={getOptimizedUrl(sub.images[0], 300) || sub.images[0]}
                    onError={(e) => handleImageFallback(e, sub.images[0])}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    alt={sub.title}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-ink-subtle">
                    <ImageIcon className="w-10 h-10 opacity-40" />
                  </div>
                )}
                <div className="absolute top-2 right-2">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold shadow-sm ${
                      sub.action === 'create'
                        ? 'bg-emerald-500 text-white'
                        : sub.action === 'edit'
                        ? 'bg-sky-500 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    {sub.action === 'create' ? '新建' : sub.action === 'edit' ? '修改' : '变体'}
                  </span>
                </div>
              </div>
              <div className="p-3">
                <h4 className="font-bold text-xs text-ink truncate mb-1">{sub.title || '未命名'}</h4>
                <div className="flex items-center text-[11px] text-ink-subtle">
                  <User size={10} className="mr-1 shrink-0" />
                  <span className="truncate">{sub.contributor}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
