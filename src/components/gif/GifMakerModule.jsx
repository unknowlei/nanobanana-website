import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Image as ImageIcon, Upload, Scissors, ArrowUp, ArrowDown, Trash2, Check,
  RefreshCw, Grid, Plus, Film, Play, Pause, Download, Layers, CheckSquare,
  Square, MoveRight, ChevronLeft, ChevronRight, X, MousePointer2
} from 'lucide-react';
import { useGifshot } from '../../hooks/useGifshot';

export const GifMakerModule = () => {
  const gifshotLoaded = useGifshot();
  const [sourceImages, setSourceImages] = useState([]);
  const [framePool, setFramePool] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [selectedFrameIds, setSelectedFrameIds] = useState(new Set());
  const [autoAddToTimeline, setAutoAddToTimeline] = useState(false);
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(4);
  const [fps, setFps] = useState(10);
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [generatedGif, setGeneratedGif] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSlicing, setIsSlicing] = useState(false);

  const [cropTarget, setCropTarget] = useState(null);
  const [selection, setSelection] = useState(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  const intervalRef = useRef(null);
  const cropImgRef = useRef(null);
  const cropContainerRef = useRef(null);

  const handleSourceUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setSourceImages((prev) => [
          ...prev,
          { id: `src-${Date.now()}-${Math.random()}`, src: event.target.result, name: file.name },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleMultiUpload = (e) => {
    const files = Array.from(e.target.files);
    let processedCount = 0;
    files.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const uniqueId = `upload-${Date.now()}-${index}-${Math.random()}`;
        const frame = { id: uniqueId, src: event.target.result, source: 'upload' };
        processedCount++;
        setFramePool((prev) => {
          const newPool = [...prev, frame];
          if (autoAddToTimeline && processedCount === files.length) {
            setTimeline((t) => [
              ...t,
              ...newPool.slice(-files.length).map((f) => ({ ...f, uniqueId: `auto-${f.id}-${Math.random()}` })),
            ]);
          }
          return newPool;
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const processSingleImage = (imgData, r, c) => {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        const frameW = image.width / c;
        const frameH = image.height / r;
        const newFrames = [];
        const canvas = document.createElement('canvas');
        canvas.width = frameW;
        canvas.height = frameH;
        const ctx = canvas.getContext('2d');
        for (let y = 0; y < r; y++) {
          for (let x = 0; x < c; x++) {
            ctx.clearRect(0, 0, frameW, frameH);
            ctx.drawImage(image, x * frameW, y * frameH, frameW, frameH, 0, 0, frameW, frameH);
            newFrames.push({
              id: `slice-${Date.now()}-${x}-${y}-${Math.random()}`,
              src: canvas.toDataURL('image/png'),
            });
          }
        }
        resolve(newFrames);
      };
      image.onerror = () => resolve([]);
      image.src = imgData.src;
    });
  };

  const handleBatchSlice = async () => {
    if (sourceImages.length === 0) return;
    setIsSlicing(true);
    const allResults = await Promise.all(sourceImages.map((img) => processSingleImage(img, rows, cols)));
    const allNewFrames = allResults.flat();
    setFramePool((prev) => [...prev, ...allNewFrames]);
    if (autoAddToTimeline) {
      const timelineFrames = allNewFrames.map((f) => ({ ...f, uniqueId: `auto-${f.id}-${Math.random()}` }));
      setTimeline((prev) => [...prev, ...timelineFrames]);
    }
    setIsSlicing(false);
  };

  const moveSourceImage = (index, direction) => {
    if ((direction === -1 && index === 0) || (direction === 1 && index === sourceImages.length - 1)) return;
    setSourceImages((prev) => {
      const n = [...prev];
      [n[index], n[index + direction]] = [n[index + direction], n[index]];
      return n;
    });
  };

  const addToTimeline = (frame) => {
    setTimeline((prev) => [...prev, { ...frame, uniqueId: `add-${Date.now()}-${Math.random()}` }]);
  };

  const addSelectedToTimeline = () => {
    const selectedFrames = framePool.filter((f) => selectedFrameIds.has(f.id));
    const newTimelineFrames = selectedFrames.map((f) => ({ ...f, uniqueId: `batch-${Date.now()}-${Math.random()}` }));
    setTimeline((prev) => [...prev, ...newTimelineFrames]);
  };

  const moveFrame = (index, direction) => {
    if ((direction === -1 && index === 0) || (direction === 1 && index === timeline.length - 1)) return;
    setTimeline((prev) => {
      const n = [...prev];
      [n[index], n[index + direction]] = [n[index + direction], n[index]];
      return n;
    });
  };

  const handleMouseDown = (e) => {
    if (!cropContainerRef.current) return;
    const rect = cropContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setStartPos({ x, y });
    setSelection({ x, y, w: 0, h: 0 });
    setIsSelecting(true);
  };

  const handleMouseMove = (e) => {
    if (!isSelecting || !cropContainerRef.current) return;
    const rect = cropContainerRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    setSelection({
      x: Math.min(currentX, startPos.x),
      y: Math.min(currentY, startPos.y),
      w: Math.abs(currentX - startPos.x),
      h: Math.abs(currentY - startPos.y),
    });
  };

  const confirmCropSelection = () => {
    if (!selection || !cropImgRef.current) return;
    const img = cropImgRef.current;
    const scaleX = img.naturalWidth / img.clientWidth;
    const scaleY = img.naturalHeight / img.clientHeight;
    const canvas = document.createElement('canvas');
    canvas.width = selection.w * scaleX;
    canvas.height = selection.h * scaleY;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(
      img,
      selection.x * scaleX,
      selection.y * scaleY,
      canvas.width,
      canvas.height,
      0,
      0,
      canvas.width,
      canvas.height
    );
    const newFrame = { id: `manual-${Date.now()}`, src: canvas.toDataURL('image/png') };
    setFramePool((prev) => [...prev, newFrame]);
    if (autoAddToTimeline) addToTimeline(newFrame);
    setSelection(null);
  };

  useEffect(() => {
    if (isPlaying && timeline.length > 0) {
      intervalRef.current = setInterval(() => {
        setPreviewIndex((prev) => (prev + 1) % timeline.length);
      }, 1000 / fps);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isPlaying, fps, timeline.length]);

  const generateGIF = () => {
    if (!gifshotLoaded || timeline.length === 0) return;
    setIsGenerating(true);
    setGeneratedGif(null);
    window.gifshot.createGIF(
      { images: timeline.map((f) => f.src), interval: 1 / fps, gifWidth: 300, gifHeight: 300 },
      (obj) => {
        if (!obj.error) setGeneratedGif(obj.image);
        setIsGenerating(false);
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Manual Crop Lightbox Modal */}
      <AnimatePresence>
        {cropTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-md flex flex-col items-center justify-center p-4"
          >
            <div className="bg-surface-elevated surface-hairline rounded-2.5xl p-3 shadow-panel max-w-4xl w-full relative">
              <div className="absolute top-5 right-5 z-20 flex gap-2">
                <button
                  type="button"
                  onClick={confirmCropSelection}
                  disabled={!selection || selection.w < 5}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold text-xs shadow-lg transition-all disabled:opacity-40 flex items-center gap-1"
                >
                  <Check size={15} />
                  确认裁剪
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCropTarget(null);
                    setSelection(null);
                  }}
                  className="p-2 bg-surface/90 hover:bg-surface-muted rounded-xl text-ink-muted hover:text-ink border border-line transition-all"
                >
                  <X size={18} />
                </button>
              </div>
              <div
                className="relative overflow-hidden rounded-2xl checkerboard-bg select-none flex items-center justify-center min-h-[420px]"
                ref={cropContainerRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={() => setIsSelecting(false)}
                onMouseLeave={() => setIsSelecting(false)}
              >
                <img
                  ref={cropImgRef}
                  src={cropTarget}
                  className="max-h-[70vh] object-contain pointer-events-none pixelated"
                  alt="裁剪目标"
                />
                {selection && (
                  <div
                    className="absolute border-2 border-accent bg-accent/20 pointer-events-none"
                    style={{ left: selection.x, top: selection.y, width: selection.w, height: selection.h }}
                  />
                )}
                {!selection && !isSelecting && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="bg-black/60 text-white px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 backdrop-blur-md">
                      <MousePointer2 size={14} />
                      拖拽框选切片区域
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 4:8 Precision Studio Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (4 cols): Source & Preview */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-surface surface-hairline rounded-2.5xl p-5">
            <h2 className="font-mono text-xs font-bold text-ink-muted uppercase tracking-wider mb-4 flex items-center gap-2">
              <ImageIcon size={15} className="text-accent" />
              模式 A · 角色素材切片
            </h2>

            <div className="space-y-4">
              <div className="relative group">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleSourceUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className="border-2 border-dashed border-line-strong bg-surface-muted/50 rounded-2xl p-6 text-center group-hover:border-accent group-hover:bg-accent-soft/40 transition-all">
                  <div className="flex flex-col items-center text-ink-muted group-hover:text-accent-ink transition-colors">
                    <Upload className="w-7 h-7 mb-2" />
                    <span className="text-xs font-semibold">上传精灵大图（支持多选）</span>
                  </div>
                </div>
              </div>

              {sourceImages.length > 0 && (
                <div className="bg-surface-muted/60 rounded-2xl border border-line overflow-hidden">
                  <div className="px-3.5 py-2 border-b border-line font-mono text-[11px] font-semibold text-ink-subtle flex justify-between">
                    <span>待处理列表 ({sourceImages.length})</span>
                  </div>
                  <div className="max-h-[160px] overflow-y-auto p-2 space-y-1.5 custom-scrollbar">
                    {sourceImages.map((img, idx) => (
                      <div
                        key={img.id}
                        className="flex items-center bg-surface p-2 rounded-xl border border-line group"
                      >
                        <img
                          src={img.src}
                          className="w-8 h-8 object-cover rounded-lg bg-surface-muted mr-2.5 pixelated"
                          alt=""
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs text-ink truncate font-medium">{img.name}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setCropTarget(img.src);
                              setSelection(null);
                            }}
                            className="p-1.5 bg-accent-soft hover:bg-accent text-accent-ink hover:text-white dark:hover:text-slate-950 rounded-lg transition-colors"
                            title="手动框选切片"
                          >
                            <Scissors size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSourceImage(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 hover:bg-surface-muted rounded text-ink-subtle hover:text-ink disabled:opacity-25"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSourceImage(idx, 1)}
                            disabled={idx === sourceImages.length - 1}
                            className="p-1 hover:bg-surface-muted rounded text-ink-subtle hover:text-ink disabled:opacity-25"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSourceImages((p) => p.filter((i) => i.id !== img.id))}
                            className="p-1 hover:bg-rose-500/10 rounded text-ink-subtle hover:text-rose-500"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-surface-muted/60 p-3.5 rounded-2xl border border-line">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-xs font-semibold text-ink-muted">网格切片参数</span>
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <div
                      onClick={() => setAutoAddToTimeline(!autoAddToTimeline)}
                      className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                        autoAddToTimeline ? 'bg-accent border-accent' : 'border-line-strong bg-surface'
                      }`}
                    >
                      {autoAddToTimeline && <Check size={10} className="text-white dark:text-slate-950" />}
                    </div>
                    <span className="text-[11px] text-ink-subtle font-medium">自动加入序列</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="font-mono text-[10px] text-ink-subtle mb-1 block">列 (COLS)</label>
                    <input
                      type="number"
                      value={cols}
                      onChange={(e) => setCols(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-surface border border-line rounded-xl px-3 py-1.5 font-mono text-xs text-ink focus:border-accent outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] text-ink-subtle mb-1 block">行 (ROWS)</label>
                    <input
                      type="number"
                      value={rows}
                      onChange={(e) => setRows(Math.max(1, Number(e.target.value)))}
                      className="w-full bg-surface border border-line rounded-xl px-3 py-1.5 font-mono text-xs text-ink focus:border-accent outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBatchSlice}
                  disabled={sourceImages.length === 0 || isSlicing}
                  className="w-full py-2.5 bg-cta text-cta-ink hover:opacity-90 disabled:opacity-40 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all"
                >
                  {isSlicing ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      切割中...
                    </>
                  ) : (
                    <>
                      <Grid size={13} />
                      自动网格切割
                    </>
                  )}
                </button>
              </div>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-line" />
                <span className="flex-shrink-0 mx-3 font-mono text-ink-subtle text-[10px] font-semibold">OR</span>
                <div className="flex-grow border-t border-line" />
              </div>

              <div>
                <h3 className="font-mono text-[11px] font-semibold text-ink-subtle mb-2 uppercase tracking-wider">
                  模式 B · 直接导入单帧
                </h3>
                <label className="flex items-center justify-center gap-1.5 w-full py-2.5 bg-surface hover:bg-accent-soft text-accent-ink font-semibold rounded-xl cursor-pointer transition-all border border-line hover:border-accent/40 text-xs">
                  <Plus size={14} />
                  导入单张图片（可多选）
                  <input type="file" multiple accept="image/*" onChange={handleMultiUpload} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          {/* Sticky Preview & Export Panel */}
          <div className="bg-surface surface-hairline rounded-2.5xl p-5 sticky top-24">
            <h2 className="font-mono text-xs font-bold text-ink-muted uppercase tracking-wider mb-4 flex items-center gap-2">
              <Film size={15} className="text-banana" />
              实时预览与导出
            </h2>

            <div className="flex flex-col items-center justify-center checkerboard-bg rounded-2xl p-4 mb-4 border border-line min-h-[190px] relative overflow-hidden">
              {timeline.length > 0 ? (
                <img
                  src={timeline[previewIndex % timeline.length]?.src}
                  className="max-w-full max-h-[160px] object-contain pixelated"
                  alt="Preview"
                />
              ) : (
                <div className="font-mono text-ink-subtle text-xs">TIMELINE EMPTY</div>
              )}
              {timeline.length > 0 && (
                <div className="font-mono text-[10px] font-semibold text-ink absolute bottom-2.5 right-2.5 bg-surface/90 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-line">
                  #{String((previewIndex % timeline.length) + 1).padStart(2, '0')} / {String(timeline.length).padStart(2, '0')}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between font-mono text-xs text-ink-muted mb-1.5 font-semibold">
                  <span>帧率 SPEED</span>
                  <span className="text-accent-ink">{fps} FPS</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value))}
                  className="w-full h-1.5 bg-surface-muted rounded-lg cursor-pointer accent-teal-500"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className={`flex-1 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 border transition-all ${
                    isPlaying
                      ? 'bg-banana-soft text-banana-ink border-banana/30'
                      : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                  }`}
                >
                  {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                  {isPlaying ? '暂停' : '播放'}
                </button>
                <button
                  type="button"
                  onClick={generateGIF}
                  disabled={timeline.length === 0 || isGenerating}
                  className="flex-1 bg-cta text-cta-ink hover:opacity-90 disabled:opacity-40 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm"
                >
                  {isGenerating ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
                  {isGenerating ? '渲染中...' : '生成 GIF'}
                </button>
              </div>

              {generatedGif && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pt-4 border-t border-line text-center"
                >
                  <div className="mb-2 text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
                    GIF 渲染完成
                  </div>
                  <div className="flex flex-col items-center gap-3">
                    <img
                      src={generatedGif}
                      className="border border-line shadow-gallery rounded-xl max-h-32 checkerboard-bg"
                      alt="Generated GIF"
                    />
                    <a
                      href={generatedGif}
                      download={`banana-anim-${Date.now()}.gif`}
                      className="text-xs bg-accent text-white dark:text-slate-950 font-semibold px-4 py-2 rounded-full inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                    >
                      <Download size={13} />
                      下载动图文件
                    </a>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column (8 cols): Frame Pool & Timeline */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Frame Pool */}
          <div className="bg-surface surface-hairline rounded-2.5xl overflow-hidden flex flex-col min-h-[360px]">
            <div className="px-5 py-3.5 border-b border-line bg-surface flex flex-wrap justify-between items-center gap-2">
              <div className="flex items-center gap-3">
                <h2 className="font-mono text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-2">
                  <Layers size={15} className="text-accent" />
                  素材池
                </h2>
                {framePool.length > 0 && (
                  <div className="flex items-center gap-2 text-[11px] text-ink-muted bg-surface-muted px-2.5 py-1 rounded-lg border border-line">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFrameIds(
                          selectedFrameIds.size === framePool.length ? new Set() : new Set(framePool.map((f) => f.id))
                        )
                      }
                      className="hover:text-accent-ink flex items-center gap-1 font-semibold"
                    >
                      {selectedFrameIds.size === framePool.length && framePool.length > 0 ? (
                        <CheckSquare size={12} />
                      ) : (
                        <Square size={12} />
                      )}
                      全选
                    </button>
                    <span className="w-px h-3 bg-line-strong" />
                    <span className="font-mono">已选 {selectedFrameIds.size}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {selectedFrameIds.size > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setFramePool((prev) => prev.filter((f) => !selectedFrameIds.has(f.id)));
                        setSelectedFrameIds(new Set());
                      }}
                      className="text-xs text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1 font-semibold"
                    >
                      <Trash2 size={12} />
                      删除
                    </button>
                    <button
                      type="button"
                      onClick={addSelectedToTimeline}
                      className="text-xs bg-accent text-white dark:text-slate-950 px-3 py-1.5 rounded-xl transition-opacity hover:opacity-90 flex items-center gap-1 font-semibold"
                    >
                      <Plus size={12} />
                      加入时间轴
                    </button>
                  </>
                ) : (
                  framePool.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFramePool([])}
                      className="text-xs text-ink-subtle hover:text-rose-500 px-2.5 py-1 rounded-lg hover:bg-rose-500/10 transition-colors"
                    >
                      清空素材池
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="p-4 bg-surface-muted/40 flex-1 overflow-y-auto max-h-[420px] custom-scrollbar">
              {framePool.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-ink-subtle space-y-2 py-14">
                  <Layers className="w-10 h-10 opacity-25 text-accent" />
                  <p className="text-xs">暂无素材，请先在左侧上传精灵图或单帧</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5 select-none">
                  {framePool.map((frame, idx) => {
                    const isSelected = selectedFrameIds.has(frame.id);
                    return (
                      <div
                        key={frame.id}
                        onClick={() => {
                          const n = new Set(selectedFrameIds);
                          n.has(frame.id) ? n.delete(frame.id) : n.add(frame.id);
                          setSelectedFrameIds(n);
                        }}
                        onDoubleClick={() => addToTimeline(frame)}
                        className={`aspect-square rounded-xl border-2 relative group transition-all cursor-pointer overflow-hidden checkerboard-bg ${
                          isSelected
                            ? 'border-accent ring-2 ring-accent/25'
                            : 'border-line hover:border-accent/50'
                        }`}
                      >
                        <img
                          src={frame.src}
                          className="w-full h-full object-contain p-1 pixelated"
                          alt={`Frame ${idx}`}
                        />
                        {isSelected && (
                          <div className="absolute top-1 left-1 bg-accent text-white dark:text-slate-950 p-0.5 rounded-full shadow-sm">
                            <Check size={9} />
                          </div>
                        )}
                        <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 z-10 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              addToTimeline(frame);
                            }}
                            className="bg-cta text-cta-ink p-1 rounded-md shadow-sm"
                            title="添加到时间轴"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Horizontal Filmstrip Timeline */}
          <div className="bg-surface surface-hairline rounded-2.5xl overflow-hidden flex flex-col flex-1">
            <div className="px-5 py-3.5 border-b border-line bg-surface flex justify-between items-center">
              <h2 className="font-mono text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-2">
                <MoveRight size={15} className="text-emerald-500" />
                时间轴序列
                <span className="text-[10px] bg-surface-muted px-2 py-0.5 rounded-full border border-line text-ink-subtle">
                  {timeline.length} FRAMES
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setTimeline([])}
                disabled={timeline.length === 0}
                className="text-xs text-rose-500 hover:bg-rose-500/10 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-35 font-semibold inline-flex items-center gap-1"
              >
                <Trash2 size={12} />
                清空
              </button>
            </div>

            <div className="p-4 overflow-x-auto whitespace-nowrap min-h-[168px] bg-surface-muted/40 flex items-center gap-3 custom-scrollbar">
              {timeline.length === 0 ? (
                <div className="w-full text-center text-ink-subtle text-xs py-12 border border-dashed border-line-strong rounded-2xl bg-surface/60">
                  从上方素材池双击切片，或点击右下角「+」加入时间轴
                </div>
              ) : (
                timeline.map((frame, index) => {
                  const isCurrentFrame = index === previewIndex % timeline.length && isPlaying;
                  return (
                    <div
                      key={frame.uniqueId}
                      className={`inline-flex flex-col w-20 bg-surface rounded-xl border relative group flex-shrink-0 transition-all overflow-hidden ${
                        isCurrentFrame
                          ? 'border-accent ring-2 ring-accent/35 scale-105 z-10 shadow-gallery-hover'
                          : 'border-line hover:border-line-strong'
                      }`}
                    >
                      <div className="h-20 w-full flex items-center justify-center p-1 checkerboard-bg">
                        <img
                          src={frame.src}
                          className="max-w-full max-h-full object-contain pixelated"
                          alt={`Seq ${index}`}
                        />
                      </div>
                      <div className="h-7 flex items-center justify-between px-1 bg-surface border-t border-line">
                        <div className="flex gap-0.5">
                          <button
                            type="button"
                            onClick={() => moveFrame(index, -1)}
                            disabled={index === 0}
                            className="p-0.5 hover:bg-surface-muted rounded text-ink-subtle hover:text-ink disabled:opacity-20"
                          >
                            <ChevronLeft size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFrame(index, 1)}
                            disabled={index === timeline.length - 1}
                            className="p-0.5 hover:bg-surface-muted rounded text-ink-subtle hover:text-ink disabled:opacity-20"
                          >
                            <ChevronRight size={12} />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTimeline((p) => p.filter((_, i) => i !== index))}
                          className="p-0.5 hover:bg-rose-500/15 text-ink-subtle hover:text-rose-500 rounded"
                        >
                          <X size={11} />
                        </button>
                      </div>
                      <div className="absolute top-0 left-0 bg-surface/90 text-ink-subtle text-[9px] px-1.5 py-0.5 rounded-br-lg font-mono border-r border-b border-line">
                        {index + 1}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
