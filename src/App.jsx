import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cloud, CheckSquare, FolderPlus, Edit2, FolderOutput, X, ArrowUpCircle
} from 'lucide-react';
import {
  getPendingSubmissions,
  setSubmissionStatus,
  setSubmissionStatuses,
  deleteSubmissionForever,
  uploadImageToFirebase,
  loginWithGoogle,
  logout,
  onAuthChange,
  getAdminRequestHeaders,
} from './firebase';
import { useTheme } from './hooks/useTheme';
import { useImageDimensions } from './hooks/useImageDimensions';
import { getAdaptiveModalStyle } from './utils/image';
import {
  DATA_SOURCE_URL,
  LOCAL_FALLBACK_URL,
  INITIAL_TAGS,
  INITIAL_SECTIONS,
  INITIAL_NOTES,
  normalizePromptData,
  checkIsNewItem,
} from './utils/promptData';
import { useToast } from './components/ui/ToastProvider';
import { useConfirm } from './components/ui/ConfirmDialog';
import { Header } from './components/layout/Header';
import { FilterBar } from './components/layout/FilterBar';
import { SiteNoticeBanner } from './components/layout/SiteNoticeBanner';
import { NewPromptsStrip } from './components/prompts/NewPromptsStrip';
import { PromptSection } from './components/prompts/PromptSection';
import { PromptViewer } from './components/prompts/PromptViewer';
import { PromptForm } from './components/prompts/PromptForm';
import { FavoritesDrawer } from './components/sidebar/FavoritesDrawer';
import { GifMakerModule } from './components/gif/GifMakerModule';
import { SubmissionModal } from './components/modals/SubmissionModal';
import {
  MoveToSectionModal,
  RestrictedWarningModal,
  BlacklistConfirmModal,
  ImportSectionModal,
  SectionSettingsModal,
} from './components/modals/AuxiliaryModals';
import { PendingSubmissionsPanel } from './components/admin/PendingSubmissionsPanel';
import { SubmissionReviewModal } from './components/admin/SubmissionReviewModal';
import { RejectedBinModal } from './components/admin/RejectedBinModal';

const ITEMS_PER_PAGE = 24;
const LOAD_MORE_SCROLL_THRESHOLD = 0.6;
const LOAD_MORE_REARM_VIEWPORT_RATIO = 0.25;

export default function App() {
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const confirm = useConfirm();

  const [currentView, setCurrentView] = useState('PROMPTS');
  const [isAdmin, setIsAdmin] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [sections, setSections] = useState(INITIAL_SECTIONS);
  const [commonTags, setCommonTags] = useState(INITIAL_TAGS);
  const [siteNotes, setSiteNotes] = useState(INITIAL_NOTES);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [draggedItem, setDraggedItem] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);

  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [isNotesEditing, setIsNotesEditing] = useState(false);
  const [isSubmissionOpen, setIsSubmissionOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [pendingImportPrompt, setPendingImportPrompt] = useState(null);

  const [editingPrompt, setEditingPrompt] = useState(null);
  const [editingSection, setEditingSection] = useState(null);
  const [targetSectionId, setTargetSectionId] = useState(null);
  const [pendingRestrictedSectionId, setPendingRestrictedSectionId] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isViewingFavorite, setIsViewingFavorite] = useState(false);
  const [isLocalEditing, setIsLocalEditing] = useState(false);
  const [isPendingPanelOpen, setIsPendingPanelOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(330);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const sidebarRef = useRef(null);

  const [submissionMode, setSubmissionMode] = useState('create');
  const [submissionTarget, setSubmissionTarget] = useState(null);

  const [viewingSubmission, setViewingSubmission] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [stagedApprovals, setStagedApprovals] = useState({});
  const [isSubmittingApprovalBatch, setIsSubmittingApprovalBatch] = useState(false);
  const [pendingRefreshKey, setPendingRefreshKey] = useState(0);
  const [pendingListAction, setPendingListAction] = useState(null);
  const [reviewImageUrlInput, setReviewImageUrlInput] = useState('');
  const [isReviewImageUploading, setIsReviewImageUploading] = useState(false);
  const [isReviewImageDragOver, setIsReviewImageDragOver] = useState(false);
  const [reviewDraggingImageIndex, setReviewDraggingImageIndex] = useState(null);
  const [rejectedSubmissions, setRejectedSubmissions] = useState([]);
  const [isRejectedBinOpen, setIsRejectedBinOpen] = useState(false);
  const [isRejectedBinLoading, setIsRejectedBinLoading] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const [isNewSectionCollapsed, setIsNewSectionCollapsed] = useState(true);
  const [showRestrictedInNew, setShowRestrictedInNew] = useState(
    () => localStorage.getItem('nanobanana_new_show_restricted') === 'true'
  );
  const [showNsfwInNew, setShowNsfwInNew] = useState(
    () => localStorage.getItem('nanobanana_new_show_nsfw') === 'true'
  );

  const [moveModalData, setMoveModalData] = useState(null);
  const [selectedPromptIds, setSelectedPromptIds] = useState(() => new Set());
  const [blacklistedPromptIds, setBlacklistedPromptIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('nanobanana_blacklist') || '[]'));
    } catch {
      return new Set();
    }
  });
  const [blacklistConfirmPrompt, setBlacklistConfirmPrompt] = useState(null);
  const [blacklistConfirmOptOut, setBlacklistConfirmOptOut] = useState(false);
  const [suppressBlacklistConfirm, setSuppressBlacklistConfirm] = useState(
    () => localStorage.getItem('nanobanana_blacklist_no_confirm') === 'true'
  );

  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const lastScrollYRef = useRef(0);
  const lastLoadHeightRef = useRef(0);
  const lastLoadScrollYRef = useRef(Number.NEGATIVE_INFINITY);
  const scrollFrameRef = useRef(null);
  const hideBackToTopTimerRef = useRef(null);

  const [isSectionNavOpen, setIsSectionNavOpen] = useState(false);
  const sectionNavRef = useRef(null);

  const [searchHistory, setSearchHistory] = useState([]);
  const [isSearchHistoryOpen, setIsSearchHistoryOpen] = useState(false);
  const [searchMode, setSearchMode] = useState('content');
  const searchInputRef = useRef(null);

  const [lastVisit] = useState(() => {
    const storedLastVisit = localStorage.getItem('nanobanana_last_visit');
    if (storedLastVisit) return parseInt(storedLastVisit, 10);
    return Date.now();
  });

  // Adaptive prompt modal image dimensions
  const editingPromptFirstImage = useMemo(() => {
    if (!isPromptModalOpen || !editingPrompt) return null;
    const images =
      Array.isArray(editingPrompt.images) && editingPrompt.images.length > 0
        ? editingPrompt.images
        : editingPrompt.image
        ? [editingPrompt.image]
        : [];
    return images.length > 0 ? images[0] : null;
  }, [editingPrompt, isPromptModalOpen]);

  const {
    orientation: imageOrientation,
    aspectRatio: imageAspectRatio,
    isLoading: isImageLoading,
  } = useImageDimensions(editingPromptFirstImage);

  const adaptiveModalStyle = useMemo(() => {
    if (!editingPromptFirstImage || isImageLoading) {
      return { maxWidth: '768px' };
    }
    return getAdaptiveModalStyle(imageOrientation, imageAspectRatio);
  }, [editingPromptFirstImage, imageOrientation, imageAspectRatio, isImageLoading]);

  // Global Esc shortcut to close top modal
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (blacklistConfirmPrompt) return setBlacklistConfirmPrompt(null);
      if (moveModalData) return setMoveModalData(null);
      if (viewingSubmission) return setViewingSubmission(null);
      if (isRejectedBinOpen) return setIsRejectedBinOpen(false);
      if (isSubmissionOpen) return setIsSubmissionOpen(false);
      if (isPromptModalOpen) {
        setIsPromptModalOpen(false);
        setIsViewingFavorite(false);
        setIsLocalEditing(false);
        return;
      }
      if (pendingRestrictedSectionId) return setPendingRestrictedSectionId(null);
      if (isImportModalOpen) {
        setIsImportModalOpen(false);
        setPendingImportPrompt(null);
        return;
      }
      if (isSectionModalOpen) return setIsSectionModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    blacklistConfirmPrompt,
    moveModalData,
    viewingSubmission,
    isRejectedBinOpen,
    isSubmissionOpen,
    isPromptModalOpen,
    pendingRestrictedSectionId,
    isImportModalOpen,
    isSectionModalOpen,
  ]);

  // Persist user preferences
  useEffect(() => {
    localStorage.setItem('nanobanana_new_show_restricted', showRestrictedInNew ? 'true' : 'false');
  }, [showRestrictedInNew]);

  useEffect(() => {
    localStorage.setItem('nanobanana_new_show_nsfw', showNsfwInNew ? 'true' : 'false');
  }, [showNsfwInNew]);

  useEffect(() => {
    localStorage.setItem('nanobanana_blacklist', JSON.stringify(Array.from(blacklistedPromptIds)));
  }, [blacklistedPromptIds]);

  useEffect(() => {
    localStorage.setItem('nanobanana_blacklist_no_confirm', suppressBlacklistConfirm ? 'true' : 'false');
  }, [suppressBlacklistConfirm]);

  // Scroll listener (infinite append + back-to-top + header elevation)
  useEffect(() => {
    localStorage.setItem('nanobanana_last_visit', Date.now().toString());
    const handleScroll = () => {
      if (scrollFrameRef.current !== null) return;
      scrollFrameRef.current = window.requestAnimationFrame(() => {
        scrollFrameRef.current = null;

        const currentScrollY = window.scrollY;
        setIsScrolled(currentScrollY > 12);

        const documentHeight = document.documentElement.scrollHeight;
        const scrollProgress =
          documentHeight > 0 ? (currentScrollY + window.innerHeight) / documentHeight : 0;
        const hasScrolledFarEnough =
          currentScrollY - lastLoadScrollYRef.current >=
          window.innerHeight * LOAD_MORE_REARM_VIEWPORT_RATIO;

        if (
          scrollProgress >= LOAD_MORE_SCROLL_THRESHOLD &&
          hasScrolledFarEnough &&
          documentHeight !== lastLoadHeightRef.current
        ) {
          lastLoadScrollYRef.current = currentScrollY;
          lastLoadHeightRef.current = documentHeight;
          setVisibleCount((prev) => prev + ITEMS_PER_PAGE);
        }

        if (currentScrollY < lastScrollYRef.current && currentScrollY > 240) {
          if (hideBackToTopTimerRef.current !== null) {
            window.clearTimeout(hideBackToTopTimerRef.current);
            hideBackToTopTimerRef.current = null;
          }
          setShowBackToTop(true);
        } else if (currentScrollY > lastScrollYRef.current) {
          if (hideBackToTopTimerRef.current !== null) {
            window.clearTimeout(hideBackToTopTimerRef.current);
          }
          hideBackToTopTimerRef.current = window.setTimeout(() => {
            setShowBackToTop(false);
            hideBackToTopTimerRef.current = null;
          }, 1100);
        }
        if (currentScrollY <= 120) {
          setShowBackToTop(false);
        }
        lastScrollYRef.current = currentScrollY;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollFrameRef.current !== null) window.cancelAnimationFrame(scrollFrameRef.current);
      if (hideBackToTopTimerRef.current !== null) window.clearTimeout(hideBackToTopTimerRef.current);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setShowBackToTop(false);
  }, []);

  // Close section nav on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sectionNavRef.current && !sectionNavRef.current.contains(e.target)) {
        setIsSectionNavOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search history
  useEffect(() => {
    const storedHistory = localStorage.getItem('nanobanana_search_history');
    if (storedHistory) {
      try {
        setSearchHistory(JSON.parse(storedHistory));
      } catch (e) {}
    }
  }, []);

  const saveSearchHistory = useCallback((query) => {
    if (!query.trim()) return;
    setSearchHistory((prev) => {
      const filtered = prev.filter((h) => h !== query.trim());
      const newHistory = [query.trim(), ...filtered].slice(0, 5);
      localStorage.setItem('nanobanana_search_history', JSON.stringify(newHistory));
      return newHistory;
    });
  }, []);

  const removeSearchHistory = useCallback((query) => {
    setSearchHistory((prev) => {
      const newHistory = prev.filter((h) => h !== query);
      localStorage.setItem('nanobanana_search_history', JSON.stringify(newHistory));
      return newHistory;
    });
  }, []);

  const scrollToSection = useCallback(
    (sectionId) => {
      const section = sections.find((s) => s.id === sectionId);
      if (!section) return;

      if (section.isRestricted && !isAdmin) {
        setPendingRestrictedSectionId(sectionId);
        setIsSectionNavOpen(false);
        return;
      }

      if (section.isCollapsed) {
        setSections((prev) =>
          prev.map((s) => (s.id === sectionId ? { ...s, isCollapsed: false } : s))
        );
      }

      setTimeout(() => {
        const element = document.getElementById(`section-${sectionId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);

      setIsSectionNavOpen(false);
    },
    [sections, isAdmin]
  );

  // Fetch cloud data with graceful local fallback
  const fetchCloudData = useCallback(
    async (force = true) => {
      if (force) {
        const ok = await confirm({
          title: '从 GitHub 拉取最新数据',
          message: '将强制从云端拉取最新提示词库并覆盖本地缓存，确定继续吗？',
          confirmText: '立即拉取',
        });
        if (!ok) return;
      }

      setIsLoading(true);
      setLoadError(null);
      try {
        let data = null;
        try {
          const res = await fetch(`${DATA_SOURCE_URL}?t=${Date.now()}`);
          if (res.ok) data = await res.json();
        } catch (err) {
          // Fallback to bundled local data.json
        }

        if (!data) {
          const localRes = await fetch(`${LOCAL_FALLBACK_URL}?t=${Date.now()}`);
          if (!localRes.ok) throw new Error('无法加载数据');
          data = await localRes.json();
        }

        const cleanSections = normalizePromptData(data.sections || []);
        setSections(cleanSections);
        setCommonTags(data.commonTags || []);
        if (data.siteNotes) setSiteNotes(data.siteNotes);

        if (force) {
          try {
            localStorage.setItem('nanobanana_sections', JSON.stringify(cleanSections));
            localStorage.setItem('nanobanana_tags', JSON.stringify(data.commonTags || []));
            localStorage.setItem('nanobanana_notes', JSON.stringify(data.siteNotes || ''));
            toast.success('已同步最新云端数据');
          } catch (e) {
            toast.warning('数据已加载，但超出浏览器本地缓存容量');
          }
        }
      } catch (err) {
        if (force) toast.error('同步失败，请检查网络连接');
        setLoadError('当前处于离线模式，未能拉取最新云端数据');
      } finally {
        setIsLoading(false);
      }
    },
    [confirm, toast]
  );

  // Initial local hydration (runs strictly once on mount)
  const hasHydratedRef = useRef(false);
  useEffect(() => {
    if (hasHydratedRef.current) return;
    hasHydratedRef.current = true;

    const localSections = localStorage.getItem('nanobanana_sections');
    const localTags = localStorage.getItem('nanobanana_tags');
    const localNotes = localStorage.getItem('nanobanana_notes');
    const localFavorites = localStorage.getItem('nanobanana_favorites');

    if (localSections) {
      try {
        const parsed = JSON.parse(localSections);
        const initializedSections = normalizePromptData(parsed);
        setSections(initializedSections);
        localStorage.setItem('nanobanana_sections', JSON.stringify(initializedSections));
        if (localTags) setCommonTags(JSON.parse(localTags));
        if (localNotes) setSiteNotes(JSON.parse(localNotes));
      } catch (e) {
        fetchCloudData(false);
      }
    } else {
      fetchCloudData(false);
    }

    if (localFavorites) {
      try {
        setFavorites(JSON.parse(localFavorites));
      } catch (e) {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthChange((user, isAdminUser) => {
      setCurrentUser(user);
      setIsAdmin(isAdminUser);
    });
    return () => unsubscribe();
  }, []);

  // Persist admin data & favorites
  useEffect(() => {
    if (isAdmin) {
      try {
        localStorage.setItem('nanobanana_sections', JSON.stringify(sections));
        localStorage.setItem('nanobanana_tags', JSON.stringify(commonTags));
        localStorage.setItem('nanobanana_notes', JSON.stringify(siteNotes));
        setStorageError(false);
      } catch (e) {
        if (e.name === 'QuotaExceededError') setStorageError(true);
      }
    }
    try {
      localStorage.setItem('nanobanana_favorites', JSON.stringify(favorites));
    } catch (e) {}
  }, [sections, commonTags, siteNotes, isAdmin, favorites]);

  // Sidebar resize mouse events
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingSidebar) return;
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth > 240 && newWidth < window.innerWidth - 100) {
        setSidebarWidth(newWidth);
      }
    };
    const handleMouseUp = () => setIsResizingSidebar(false);
    if (isResizingSidebar) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ew-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingSidebar]);

  // Submission & Admin Handlers
  const openSubmissionModal = useCallback((mode = 'create', data = null) => {
    setSubmissionMode(mode);
    setSubmissionTarget(data);
    setIsSubmissionOpen(true);
    setIsPromptModalOpen(false);
  }, []);

  const findPromptByIdOrTitle = useCallback(
    (targetId, originalTitle) => {
      for (const section of sections) {
        const byId = section.prompts.find((p) => p.id === targetId);
        if (byId) return { prompt: byId, section };
        if (originalTitle) {
          const byTitle = section.prompts.find((p) => p.title === originalTitle);
          if (byTitle) return { prompt: byTitle, section };
        }
      }
      return null;
    },
    [sections]
  );

  const findOriginalSection = useCallback(
    (targetId) => {
      if (!targetId) return null;
      for (const section of sections) {
        if (section.prompts.some((p) => p.id === targetId)) return section;
      }
      return null;
    },
    [sections]
  );

  const applySubmissionToPrompt = useCallback((basePrompt, submission) => {
    const submissionImages = Array.isArray(submission.images) ? submission.images : [];
    const submissionTags = Array.isArray(submission.tags) ? submission.tags : [];
    const mergedBase = {
      ...basePrompt,
      images: Array.isArray(basePrompt.images) ? basePrompt.images : [],
      tags: Array.isArray(basePrompt.tags) ? basePrompt.tags : [],
      similar: Array.isArray(basePrompt.similar) ? basePrompt.similar : [],
    };

    if (submission.action === 'edit') {
      return {
        ...mergedBase,
        title: submission.title || mergedBase.title,
        content: submission.content || mergedBase.content || '',
        images: submissionImages.length > 0 ? submissionImages : mergedBase.images,
        tags: submissionTags.length > 0 ? submissionTags : mergedBase.tags,
        contributor: submission.contributor || mergedBase.contributor || '匿名',
        notes: submission.notes ?? mergedBase.notes ?? '',
      };
    }

    if (submission.action === 'variant' || submission.action === 'edit-variant') {
      const mainImages = mergedBase.images;
      const variantImages = submissionImages.filter((img) => !mainImages.includes(img));
      const newVariant = {
        content: submission.content || '',
        contributor: submission.contributor || '匿名',
        notes: submission.notes || '',
        ...(variantImages.length > 0 ? { images: variantImages } : {}),
      };
      const updatedSimilar = [...mergedBase.similar];
      if (
        submission.action === 'edit-variant' &&
        submission.variantIndex !== null &&
        submission.variantIndex !== undefined &&
        updatedSimilar[submission.variantIndex]
      ) {
        updatedSimilar[submission.variantIndex] = newVariant;
      } else {
        updatedSimilar.push(newVariant);
      }
      return { ...mergedBase, similar: updatedSimilar };
    }

    return {
      id: `local-sub-${Date.now()}`,
      title: submission.title || '未命名提示词',
      content: submission.content || '',
      images: submissionImages,
      tags: submissionTags,
      contributor: submission.contributor || '匿名',
      notes: submission.notes || '',
      similar: [],
    };
  }, []);

  const handleLocalSubmissionSuccess = useCallback(
    (submissionData, sourcePrompt = null) => {
      const localId = `local-sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      let localPrompt;
      if (submissionData.action === 'create') {
        localPrompt = {
          id: localId,
          title: submissionData.title || '未命名提示词',
          content: submissionData.content || '',
          images: Array.isArray(submissionData.images) ? submissionData.images : [],
          tags: Array.isArray(submissionData.tags) ? submissionData.tags : [],
          contributor: submissionData.contributor || '匿名',
          notes: submissionData.notes || '',
          similar: [],
        };
      } else {
        const fallbackPrompt = {
          id: localId,
          title: submissionData.originalTitle || submissionData.title || '未命名提示词',
          content: '',
          images: [],
          tags: [],
          similar: [],
        };
        const basePrompt = sourcePrompt || fallbackPrompt;
        localPrompt = applySubmissionToPrompt(basePrompt, submissionData);
        localPrompt.id = localId;
      }

      const finalLocalPrompt = { ...localPrompt, _localSubmission: true };
      setFavorites((prev) => [finalLocalPrompt, ...prev.filter((i) => i.id !== finalLocalPrompt.id)]);
      if (!isSidebarOpen) setIsSidebarOpen(true);
    },
    [applySubmissionToPrompt, isSidebarOpen]
  );

  const applyApprovedSubmissionToSections = useCallback(
    (sourceSections, submission, sectionId, idSuffix = Date.now()) => {
      const newPrompt = {
        id: `u-${idSuffix}`,
        title: submission.title,
        content: submission.content,
        images: submission.images || [],
        tags: submission.tags || [],
        contributor: submission.contributor || '匿名',
        notes: submission.notes || '',
      };

      const findInSections = (targetId, originalTitle) => {
        for (const section of sourceSections) {
          const byId = section.prompts.find((p) => p.id === targetId);
          if (byId) return { prompt: byId, section };
          if (originalTitle) {
            const byTitle = section.prompts.find((p) => p.title === originalTitle);
            if (byTitle) return { prompt: byTitle, section };
          }
        }
        return null;
      };

      if (submission.action === 'create') {
        return sourceSections.map((sec) =>
          sec.id === sectionId ? { ...sec, prompts: [newPrompt, ...sec.prompts] } : sec
        );
      }

      if (submission.action === 'edit' && submission.targetId) {
        const found = findInSections(submission.targetId, submission.originalTitle);
        if (!found) {
          return sourceSections.map((sec) =>
            sec.id === sectionId ? { ...sec, prompts: [newPrompt, ...sec.prompts] } : sec
          );
        }

        const originalId = found.prompt.id;
        const originalSectionId = found.section.id;
        const updatedPrompt = {
          ...found.prompt,
          title: submission.title,
          content: submission.content,
          images: submission.images || found.prompt.images,
          tags: submission.tags || found.prompt.tags,
          contributor: submission.contributor || found.prompt.contributor,
          notes: submission.notes || found.prompt.notes,
        };

        if (sectionId === originalSectionId) {
          return sourceSections.map((sec) =>
            sec.id === sectionId
              ? { ...sec, prompts: sec.prompts.map((p) => (p.id === originalId ? updatedPrompt : p)) }
              : sec
          );
        }

        return sourceSections.map((sec) => {
          if (sec.id === originalSectionId) {
            return { ...sec, prompts: sec.prompts.filter((p) => p.id !== originalId) };
          }
          if (sec.id === sectionId) {
            return { ...sec, prompts: [updatedPrompt, ...sec.prompts] };
          }
          return sec;
        });
      }

      if ((submission.action === 'variant' || submission.action === 'edit-variant') && submission.targetId) {
        const found = findInSections(submission.targetId, submission.originalTitle);
        if (!found) return sourceSections;
        const originalId = found.prompt.id;

        return sourceSections.map((sec) => ({
          ...sec,
          prompts: sec.prompts.map((p) => {
            if (p.id !== originalId) return p;
            const mainImages = p.images || [];
            const variantImages = (submission.images || []).filter((img) => !mainImages.includes(img));
            const newVariant = {
              content: submission.content,
              contributor: submission.contributor,
              notes: submission.notes || '',
              ...(variantImages.length > 0 ? { images: variantImages } : {}),
            };

            if (
              submission.action === 'edit-variant' &&
              submission.variantIndex !== null &&
              submission.variantIndex !== undefined
            ) {
              const updatedSimilar = [...(p.similar || [])];
              if (updatedSimilar[submission.variantIndex]) updatedSimilar[submission.variantIndex] = newVariant;
              else updatedSimilar.push(newVariant);
              return { ...p, similar: updatedSimilar };
            }

            return { ...p, similar: [...(p.similar || []), newVariant] };
          }),
        }));
      }

      return sourceSections;
    },
    []
  );

  // Admin review images
  const uploadReviewImages = useCallback(
    async (files) => {
      if (!files || files.length === 0) return;
      setIsReviewImageUploading(true);
      try {
        const uploadResults = await Promise.all(
          Array.from(files).map((file) => uploadImageToFirebase(file))
        );
        const validUrls = uploadResults
          .filter((item) => item && item.success && item.url)
          .map((item) => item.url);
        if (validUrls.length > 0) {
          setViewingSubmission((prev) => ({
            ...prev,
            images: [...(Array.isArray(prev?.images) ? prev.images : []), ...validUrls],
          }));
        }
      } catch (error) {
        toast.error('图片上传失败');
      } finally {
        setIsReviewImageUploading(false);
      }
    },
    [toast]
  );

  const removeReviewImage = useCallback((idx) => {
    setViewingSubmission((prev) => ({
      ...prev,
      images: (Array.isArray(prev?.images) ? prev.images : []).filter((_, i) => i !== idx),
    }));
  }, []);

  const addReviewImageByUrl = useCallback(() => {
    const url = reviewImageUrlInput.trim();
    if (!url) return;
    setViewingSubmission((prev) => ({
      ...prev,
      images: [...(Array.isArray(prev?.images) ? prev.images : []), url],
    }));
    setReviewImageUrlInput('');
  }, [reviewImageUrlInput]);

  // Rejected bin
  const loadRejectedSubmissions = useCallback(async () => {
    if (!isAdmin) return;
    setIsRejectedBinLoading(true);
    const result = await getPendingSubmissions('rejected');
    if (!result.success) {
      setIsRejectedBinLoading(false);
      return;
    }

    const now = Date.now();
    const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
    const items = Array.isArray(result.data) ? result.data : [];

    const expired = items.filter((item) => {
      const base = item.processedAt || item.createdAt;
      const time = base ? new Date(base).getTime() : 0;
      return time > 0 && now - time > oneWeekMs;
    });

    if (expired.length > 0) {
      await Promise.all(expired.map((item) => deleteSubmissionForever(item.id)));
    }

    const valid = items.filter((item) => {
      const base = item.processedAt || item.createdAt;
      const time = base ? new Date(base).getTime() : 0;
      if (!time) return true;
      return now - time <= oneWeekMs;
    });

    setRejectedSubmissions(valid);
    setIsRejectedBinLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setRejectedSubmissions([]);
      setIsRejectedBinOpen(false);
      return;
    }
    loadRejectedSubmissions();
  }, [isAdmin, pendingRefreshKey, loadRejectedSubmissions]);

  useEffect(() => {
    if (!viewingSubmission) return;
    const staged = stagedApprovals[viewingSubmission.id];
    setSelectedSection(staged?.sectionId || null);
  }, [viewingSubmission, stagedApprovals]);

  const handleApproveWithSection = useCallback((submission, sectionId) => {
    setStagedApprovals((prev) => ({
      ...prev,
      [submission.id]: { submission, sectionId },
    }));
    setViewingSubmission(null);
    setSelectedSection(null);
    toast.info('已加入暂存确认队列');
  }, [toast]);

  const handleUnstageApproval = useCallback(
    (submissionId) => {
      setStagedApprovals((prev) => {
        const next = { ...prev };
        delete next[submissionId];
        return next;
      });
      if (viewingSubmission?.id === submissionId) {
        setSelectedSection(null);
      }
    },
    [viewingSubmission]
  );

  const handleSubmitApprovalBatch = useCallback(async () => {
    const items = Object.values(stagedApprovals);
    if (items.length === 0) return;
    const ok = await confirm({
      title: '批量提交已确认投稿',
      message: `确定一次性提交 ${items.length} 个已确认投稿并写入对应分区吗？`,
      confirmText: '确认提交',
    });
    if (!ok) return;

    setIsSubmittingApprovalBatch(true);
    const ids = items.map((item) => item.submission.id);
    const result = await setSubmissionStatuses(ids, 'approved');
    setIsSubmittingApprovalBatch(false);

    if (!result.success) {
      toast.error('批量更新投稿状态失败: ' + (result.error || '未知错误'));
      return;
    }

    setSections((prev) =>
      items.reduce((nextSections, item, index) => {
        return applyApprovedSubmissionToSections(
          nextSections,
          item.submission,
          item.sectionId,
          `${Date.now()}-${index}`
        );
      }, prev)
    );
    setStagedApprovals({});
    setViewingSubmission(null);
    setSelectedSection(null);
    setPendingListAction({ type: 'removeMany', ids, at: Date.now() });
    toast.success(`已批量提交 ${items.length} 个投稿`);
  }, [stagedApprovals, confirm, toast, applyApprovedSubmissionToSections]);

  const handleRejectSubmission = useCallback(
    async (submission) => {
      const ok = await confirm({
        title: '驳回投稿',
        message: '确定驳回此投稿并移入 7 天回收站吗？',
        confirmText: '确认驳回',
        danger: true,
      });
      if (!ok) return;
      const submissionId = typeof submission === 'string' ? submission : submission.id;
      const result = await setSubmissionStatus(submissionId, 'rejected');
      if (!result.success) {
        toast.error('更新投稿状态失败: ' + (result.error || '未知错误'));
        return;
      }
      setViewingSubmission(null);
      setStagedApprovals((prev) => {
        const next = { ...prev };
        delete next[submissionId];
        return next;
      });
      setPendingListAction({ type: 'remove', id: submissionId, at: Date.now() });
      if (submission && typeof submission === 'object') {
        setRejectedSubmissions((prev) => [
          { ...submission, status: 'rejected', processedAt: new Date().toISOString() },
          ...prev.filter((item) => item.id !== submissionId),
        ]);
      }
      toast.info('投稿已移入驳回垃圾桶');
    },
    [confirm, toast]
  );

  const handleRestoreRejectedSubmission = useCallback(
    async (submissionId) => {
      const result = await setSubmissionStatus(submissionId, 'pending');
      if (!result.success) {
        toast.error('恢复失败: ' + (result.error || '未知错误'));
        return;
      }
      setRejectedSubmissions((prev) => prev.filter((item) => item.id !== submissionId));
      setPendingRefreshKey((prev) => prev + 1);
      toast.success('已恢复至待审核队列');
    },
    [toast]
  );

  const handleDeleteRejectedForever = useCallback(
    async (submissionId) => {
      const ok = await confirm({
        title: '彻底删除驳回投稿',
        message: '确定彻底删除该投稿吗？此操作不可恢复。',
        confirmText: '彻底删除',
        danger: true,
      });
      if (!ok) return;
      const result = await deleteSubmissionForever(submissionId);
      if (!result.success) {
        toast.error('删除失败: ' + (result.error || '未知错误'));
        return;
      }
      setRejectedSubmissions((prev) => prev.filter((item) => item.id !== submissionId));
      toast.success('已彻底删除');
    },
    [confirm, toast]
  );

  // Auth & GitHub sync
  const handleLogin = async () => {
    const result = await loginWithGoogle();
    if (result.success) {
      if (result.isAdmin) {
        toast.success('管理员登录成功');
      } else {
        toast.error('您不是管理员账户');
        await logout();
      }
    } else {
      toast.error('登录失败: ' + result.error);
    }
  };

  const handleLogout = async () => {
    const result = await logout();
    if (result.success) {
      setIsAdmin(false);
      setCurrentUser(null);
      toast.info('已安全登出');
    }
  };

  const handleSyncToGitHub = async () => {
    const ok = await confirm({
      title: '同步数据到 GitHub',
      message: '确定将当前全部分区、标签与公告同步上传到 GitHub 仓库吗？',
      confirmText: '立即同步',
    });
    if (!ok) return;

    setIsSyncing(true);
    try {
      const response = await fetch('/api/sync-github', {
        method: 'POST',
        headers: await getAdminRequestHeaders(),
        body: JSON.stringify({ sections, commonTags, siteNotes }),
      });
      const result = await response.json();
      if (result.success) toast.success('同步成功！数据已上传到 GitHub');
      else toast.error('同步失败: ' + result.error);
    } catch (error) {
      toast.error('同步失败: ' + error.message);
    } finally {
      setIsSyncing(false);
    }
  };

  // Clipboard JSON Import
  const processImportText = (text) => {
    let jsonStr = text.trim();
    const bracketMatch = text.match(/【(.*?)】/s);
    if (bracketMatch) jsonStr = bracketMatch[1];
    jsonStr = jsonStr.replace(/&quot;/g, '"');
    try {
      const data = JSON.parse(jsonStr);
      if (data.action && data.targetId) {
        const newTimestamp = Date.now().toString();
        let targetFound = false;
        const updatedSections = sections.map((sec) => ({
          ...sec,
          prompts: sec.prompts.map((p) => {
            if (p.id === data.targetId) {
              targetFound = true;
              if (data.action === 'edit') {
                return { ...p, ...data, id: newTimestamp, notes: data.notes || p.notes || '' };
              }
              if (data.action === 'variant') {
                const mainImages = p.images || [];
                const variantImages = (data.images || []).filter((img) => !mainImages.includes(img));
                const newVariant = {
                  content: data.content,
                  contributor: data.contributor,
                  notes: data.notes || '',
                  ...(variantImages.length > 0 ? { images: variantImages } : {}),
                };
                return { ...p, id: newTimestamp, similar: [...(p.similar || []), newVariant] };
              }
            }
            return p;
          }),
        }));

        if (targetFound) {
          setSections(updatedSections);
          toast.success(`成功处理：${data.action === 'edit' ? '修改原贴' : '新增变体'}（已标记为 NEW）`);
          return;
        }
        toast.warning('未找到目标 ID，将作为新提示词导入');
      }

      if (!data.content && !data.title) throw new Error('无效数据');
      const newPrompt = {
        id: `imported-${Date.now()}`,
        title: data.title || '未命名提示词',
        content: data.content,
        images: Array.isArray(data.images) ? data.images : data.image ? [data.image] : [],
        tags: Array.isArray(data.tags) ? data.tags : [],
        contributor: data.contributor || '',
        notes: data.notes || '',
      };
      setPendingImportPrompt(newPrompt);
      setIsImportModalOpen(true);
    } catch (e) {
      toast.error('无法识别 JSON 内容，请确保复制了正确的代码块');
    }
  };

  const handleClipboardImport = async () => {
    try {
      const text = await navigator.clipboard.readText();
      processImportText(text);
    } catch (e) {
      const manualInput = window.prompt('无法自动读取剪贴板。\n请在此手动粘贴 (Ctrl+V) JSON 代码：');
      if (manualInput) processImportText(manualInput);
    }
  };

  const confirmImportToSection = (sectionId) => {
    if (!pendingImportPrompt) return;
    setSections((prev) =>
      prev.map((sec) =>
        sec.id === sectionId ? { ...sec, prompts: [pendingImportPrompt, ...sec.prompts] } : sec
      )
    );
    setIsImportModalOpen(false);
    setPendingImportPrompt(null);
    toast.success('已导入到目标分区');
  };

  // Card, Favorite, Blacklist, Section actions
  const handleCardClick = useCallback((prompt, fromFavorite = false) => {
    setEditingPrompt(prompt);
    setIsViewingFavorite(fromFavorite);
    setIsPromptModalOpen(true);
  }, []);

  const handleLocalAction = useCallback(
    (action, data) => {
      if (action === 'local-edit' || action === 'local-edit-variant') {
        setEditingPrompt(data);
        setIsViewingFavorite(true);
        setIsLocalEditing(true);
      } else if (action === 'local-variant') {
        const newVariant = { content: '', contributor: '', notes: '' };
        const updatedPrompt = { ...data, similar: [...(data.similar || []), newVariant] };
        setFavorites((prev) => prev.map((f) => (f.id === data.id ? updatedPrompt : f)));
        setEditingPrompt(updatedPrompt);
        setIsViewingFavorite(true);
        setIsLocalEditing(true);
      } else if (action === 'local-delete') {
        setFavorites((prev) => prev.filter((f) => f.id !== data.id));
        if (editingPrompt?.id === data.id) {
          setIsPromptModalOpen(false);
          setEditingPrompt(null);
          setIsViewingFavorite(false);
          setIsLocalEditing(false);
        }
        toast.info('已从本地收藏删除');
      }
    },
    [editingPrompt, toast]
  );

  const handleMovePrompt = useCallback(
    (promptId, fromSectionId, toSectionId) => {
      setSections((prev) => {
        const newSections = JSON.parse(JSON.stringify(prev));
        const fromSection = newSections.find((s) => s.id === fromSectionId);
        const toSection = newSections.find((s) => s.id === toSectionId);
        if (!fromSection || !toSection) return prev;
        const promptIndex = fromSection.prompts.findIndex((p) => p.id === promptId);
        if (promptIndex === -1) return prev;
        const [movedPrompt] = fromSection.prompts.splice(promptIndex, 1);
        toSection.prompts.unshift(movedPrompt);
        return newSections;
      });
      toast.success('已移动到目标分区');
    },
    [toast]
  );

  const togglePromptSelection = useCallback((promptId) => {
    setSelectedPromptIds((prev) => {
      const next = new Set(prev);
      next.has(promptId) ? next.delete(promptId) : next.add(promptId);
      return next;
    });
  }, []);

  const clearPromptSelection = useCallback(() => {
    setSelectedPromptIds(new Set());
  }, []);

  const handleBulkMovePrompts = useCallback(
    (toSectionId) => {
      setSections((prev) => {
        const selectedIds = new Set(selectedPromptIds);
        if (selectedIds.size === 0) return prev;
        const newSections = JSON.parse(JSON.stringify(prev));
        const toSection = newSections.find((s) => s.id === toSectionId);
        if (!toSection) return prev;
        const movedPrompts = [];
        newSections.forEach((section) => {
          if (section.id === toSectionId) return;
          const keptPrompts = [];
          section.prompts.forEach((prompt) => {
            if (selectedIds.has(prompt.id)) movedPrompts.push(prompt);
            else keptPrompts.push(prompt);
          });
          section.prompts = keptPrompts;
        });
        if (movedPrompts.length === 0) return prev;
        toSection.prompts = [...movedPrompts, ...toSection.prompts];
        return newSections;
      });
      setSelectedPromptIds(new Set());
      toast.success('已批量移动到目标分区');
    },
    [selectedPromptIds, toast]
  );

  const handleDeletePrompt = useCallback(
    (promptId, sectionId) => {
      setSections((prev) =>
        prev.map((sec) =>
          sec.id === sectionId
            ? { ...sec, prompts: sec.prompts.filter((p) => p.id !== promptId) }
            : sec
        )
      );
      toast.info('提示词已删除');
    },
    [toast]
  );

  const handleSectionToggle = (section) => {
    if (section.isCollapsed && section.isRestricted && !isAdmin) {
      setPendingRestrictedSectionId(section.id);
      return;
    }
    setSections((prev) =>
      prev.map((s) => (s.id === section.id ? { ...s, isCollapsed: !s.isCollapsed } : s))
    );
  };

  const confirmRestrictedOpen = () => {
    if (pendingRestrictedSectionId) {
      setSections((prev) =>
        prev.map((s) =>
          s.id === pendingRestrictedSectionId ? { ...s, isCollapsed: false } : s
        )
      );
      setPendingRestrictedSectionId(null);
    }
  };

  const toggleFavorite = useCallback(
    (prompt) => {
      const exists = favorites.some((p) => p.id === prompt.id);
      setFavorites((prev) =>
        exists ? prev.filter((p) => p.id !== prompt.id) : [prompt, ...prev.filter((p) => p.id !== prompt.id)]
      );
      if (exists) {
        toast.info(`已取消收藏「${prompt.title || '提示词'}」`);
      } else {
        toast.success(`已收藏「${prompt.title || '提示词'}」`);
      }
    },
    [favorites, toast]
  );

  const isFavorite = useCallback((promptId) => favorites.some((f) => f.id === promptId), [favorites]);

  const addToBlacklist = useCallback(
    (prompt) => {
      if (!prompt?.id) return;
      setBlacklistedPromptIds((prev) => new Set([...prev, prompt.id]));
      setFavorites((prev) => prev.filter((item) => item.id !== prompt.id));
      setSelectedPromptIds((prev) => {
        const next = new Set(prev);
        next.delete(prompt.id);
        return next;
      });
      if (editingPrompt?.id === prompt.id) {
        setIsPromptModalOpen(false);
        setEditingPrompt(null);
        setIsViewingFavorite(false);
        setIsLocalEditing(false);
      }
      toast.info(`已隐藏「${prompt.title || '提示词'}」`);
    },
    [editingPrompt, toast]
  );

  const handleBlacklistClick = useCallback(
    (prompt) => {
      if (!prompt?.id) return;
      if (suppressBlacklistConfirm) {
        addToBlacklist(prompt);
        return;
      }
      setBlacklistConfirmPrompt(prompt);
      setBlacklistConfirmOptOut(false);
    },
    [suppressBlacklistConfirm, addToBlacklist]
  );

  const confirmBlacklistPrompt = useCallback(() => {
    if (!blacklistConfirmPrompt) return;
    if (blacklistConfirmOptOut) setSuppressBlacklistConfirm(true);
    addToBlacklist(blacklistConfirmPrompt);
    setBlacklistConfirmPrompt(null);
    setBlacklistConfirmOptOut(false);
  }, [blacklistConfirmPrompt, blacklistConfirmOptOut, addToBlacklist]);

  const isNewItem = useCallback((id) => checkIsNewItem(id, lastVisit), [lastVisit]);

  const handleFavoriteDrop = useCallback((draggedId, targetId) => {
    setFavorites((prev) => {
      const draggedIndex = prev.findIndex((f) => f.id === draggedId);
      const targetIndex = prev.findIndex((f) => f.id === targetId);
      if (draggedIndex === -1 || targetIndex === -1 || draggedIndex === targetIndex) return prev;
      const next = [...prev];
      const [removed] = next.splice(draggedIndex, 1);
      next.splice(targetIndex, 0, removed);
      return next;
    });
  }, []);

  // Filtered sections & counts
  const filteredSections = useMemo(() => {
    return sections
      .map((section) => ({
        ...section,
        prompts: section.prompts.filter((p) => {
          if (blacklistedPromptIds.has(p.id)) return false;
          const q = searchQuery.toLowerCase();
          const tags = Array.isArray(p.tags) ? p.tags : [];
          const titleText = (p.title || '').toLowerCase();
          const contentText = (
            Array.isArray(p.content) ? p.content.join(' ') : p.content || ''
          ).toLowerCase();
          const contributorText = (p.contributor || '').toLowerCase();

          let matchesSearch = true;
          if (q) {
            if (searchMode === 'author') matchesSearch = contributorText.includes(q);
            else if (searchMode === 'title') matchesSearch = titleText.includes(q);
            else matchesSearch = titleText.includes(q) || contentText.includes(q);
          }

          const matchesTags =
            selectedTags.length === 0 || selectedTags.every((t) => tags.includes(t));
          return matchesSearch && matchesTags;
        }),
      }))
      .filter((section) => section.prompts.length > 0 || (searchQuery === '' && selectedTags.length === 0));
  }, [sections, searchQuery, selectedTags, searchMode, blacklistedPromptIds]);

  const totalPromptsCount = useMemo(
    () => sections.reduce((sum, s) => sum + (s.prompts?.length || 0), 0),
    [sections]
  );

  const matchedCount = useMemo(
    () => filteredSections.reduce((sum, s) => sum + s.prompts.length, 0),
    [filteredSections]
  );

  const allNewPrompts = useMemo(() => {
    const result = [];
    sections.forEach((section) => {
      section.prompts.forEach((prompt) => {
        if (!blacklistedPromptIds.has(prompt.id) && isNewItem(prompt.id)) {
          result.push({
            ...prompt,
            fromSection: section.title,
            isRestrictedSection: !!section.isRestricted,
            isNsfwSection: !section.isRestricted && !!section.defaultCollapsed,
          });
        }
      });
    });
    return result;
  }, [sections, isNewItem, blacklistedPromptIds]);

  const newPrompts = useMemo(() => {
    return allNewPrompts.filter((prompt) => {
      if (prompt.isRestrictedSection && !showRestrictedInNew) return false;
      if (prompt.isNsfwSection && !showNsfwInNew) return false;
      return true;
    });
  }, [allNewPrompts, showRestrictedInNew, showNsfwInNew]);

  // Drag & Drop
  const handleDragStart = useCallback(
    (e, type, item, sourceSecId = null) => {
      if (!isAdmin && type !== 'FAVORITE_ITEM') {
        e.preventDefault();
        return;
      }
      setDraggedItem({ type, data: item, sourceSecId });
      e.dataTransfer.effectAllowed = 'move';
      setTimeout(() => {
        if (e.target) e.target.style.opacity = '0.4';
      }, 0);
    },
    [isAdmin]
  );

  const handleDragEnd = useCallback((e) => {
    if (e.target) e.target.style.opacity = '1';
    setDraggedItem(null);
    setDragOverTarget(null);
  }, []);

  const handleDragEnter = useCallback(
    (e, targetId) => {
      e.preventDefault();
      e.stopPropagation();
      if (
        (draggedItem?.type === 'SECTION' && targetId.startsWith('sec-')) ||
        draggedItem?.type === 'PROMPT' ||
        draggedItem?.type === 'FAVORITE_ITEM'
      ) {
        setDragOverTarget(targetId);
      }
    },
    [draggedItem]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const scrollThreshold = 100;
    const scrollSpeed = 15;
    if (e.clientY < scrollThreshold) window.scrollBy(0, -scrollSpeed);
    else if (window.innerHeight - e.clientY < scrollThreshold) window.scrollBy(0, scrollSpeed);
  }, []);

  const handleDrop = useCallback(
    (e, targetId, targetType, targetSecId = null) => {
      e.preventDefault();
      e.stopPropagation();
      setDragOverTarget(null);
      if (!draggedItem) return;
      if (draggedItem.type === 'FAVORITE_ITEM' && targetType === 'FAVORITE_ITEM') {
        handleFavoriteDrop(draggedItem.data.id, targetId);
        return;
      }
      if (!isAdmin) return;
      setSections((prev) => {
        const newSections = JSON.parse(JSON.stringify(prev));
        if (draggedItem.type === 'SECTION' && targetType === 'SECTION') {
          const sIdx = newSections.findIndex((s) => s.id === draggedItem.data.id);
          const tIdx = newSections.findIndex((s) => s.id === targetId);
          if (sIdx !== -1 && tIdx !== -1 && sIdx !== tIdx) {
            const [moved] = newSections.splice(sIdx, 1);
            newSections.splice(tIdx, 0, moved);
          }
        } else if (draggedItem.type === 'PROMPT') {
          const sSec = newSections.find((s) => s.id === draggedItem.sourceSecId);
          if (!sSec) return prev;
          const pIdx = sSec.prompts.findIndex((p) => p.id === draggedItem.data.id);
          if (pIdx === -1) return prev;
          const [moved] = sSec.prompts.splice(pIdx, 1);
          if (targetType === 'PROMPT') {
            const tSec = newSections.find((s) => s.id === targetSecId);
            const tPIdx = tSec.prompts.findIndex((p) => p.id === targetId);
            tSec.prompts.splice(tPIdx, 0, moved);
          } else if (targetType === 'SECTION_AREA') {
            const tSec = newSections.find((s) => s.id === targetId);
            tSec.prompts.push(moved);
          }
        }
        return newSections;
      });
    },
    [draggedItem, isAdmin, handleFavoriteDrop]
  );

  // Save prompt
  const handleSavePrompt = useCallback(
    (promptData) => {
      const newPrompt = { ...promptData, id: promptData.id || `u-${Date.now()}` };
      if (isAdmin) {
        setSections((prev) => {
          if (editingPrompt && editingPrompt.id) {
            let found = false;
            const updated = prev.map((sec) => ({
              ...sec,
              prompts: sec.prompts.map((p) => {
                if (p.id === editingPrompt.id) {
                  found = true;
                  return newPrompt;
                }
                return p;
              }),
            }));
            if (found) return updated;
          }
          const targetId = targetSectionId || prev[0].id;
          return prev.map((sec) =>
            sec.id === targetId ? { ...sec, prompts: [newPrompt, ...sec.prompts] } : sec
          );
        });
        toast.success('已保存提示词');
      } else {
        setFavorites((prev) => {
          const exists = prev.find((p) => p.id === newPrompt.id);
          if (exists) return prev.map((p) => (p.id === newPrompt.id ? newPrompt : p));
          return [newPrompt, ...prev];
        });
        if (!isSidebarOpen) setIsSidebarOpen(true);
        toast.success(isLocalEditing ? '本地收藏已更新' : '创作成功！已保存到右侧收藏栏');
      }
      setIsPromptModalOpen(false);
      setEditingPrompt(null);
      setIsLocalEditing(false);
    },
    [editingPrompt, targetSectionId, isAdmin, isSidebarOpen, isLocalEditing, toast]
  );

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ sections, commonTags, siteNotes }, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'data.json';
    a.click();
    toast.success('已导出 data.json');
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const d = JSON.parse(ev.target.result);
        const ok = await confirm({
          title: '导入 JSON 数据',
          message: '导入将覆盖当前本地缓存中的所有分区与标签数据，确定继续吗？',
          confirmText: '确认覆盖',
          danger: true,
        });
        if (ok) {
          setSections(d.sections || []);
          setCommonTags(d.commonTags || []);
          if (d.siteNotes) setSiteNotes(d.siteNotes);
          toast.success('数据导入成功');
        }
      } catch (err) {
        toast.error('JSON 文件格式无效');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDeleteSection = async (section) => {
    const ok = await confirm({
      title: `删除分区「${section.title}」`,
      message: `该分区内包含 ${section.prompts.length} 个提示词，删除后不可直接撤销，确定删除吗？`,
      confirmText: '确认删除',
      danger: true,
    });
    if (ok) {
      setSections((prev) => prev.filter((s) => s.id !== section.id));
      toast.info(`已删除分区「${section.title}」`);
    }
  };

  const handleSaveSectionSettings = () => {
    if (!editingSection?.title?.trim()) {
      toast.warning('请填写分区名称');
      return;
    }
    const isRestricted = editingSection.isRestricted || false;
    const finalDefaultCollapsed = isRestricted ? true : editingSection.defaultCollapsed || false;
    if (editingSection.id) {
      setSections((prev) =>
        prev.map((s) =>
          s.id === editingSection.id
            ? {
                ...s,
                title: editingSection.title,
                defaultCollapsed: finalDefaultCollapsed,
                isRestricted,
                isCollapsed: finalDefaultCollapsed ? true : s.isCollapsed,
              }
            : s
        )
      );
      toast.success('分区设置已更新');
    } else {
      setSections((prev) => [
        ...prev,
        {
          id: `s-${Date.now()}`,
          title: editingSection.title,
          isCollapsed: finalDefaultCollapsed,
          defaultCollapsed: finalDefaultCollapsed,
          isRestricted,
          prompts: [],
        },
      ]);
      toast.success('新分区已创建');
    }
    setIsSectionModalOpen(false);
  };

  // Compute paginated slice per section cleanly
  let renderedCount = 0;
  const sectionsWithVisiblePrompts = filteredSections.map((section) => {
    if (section.isCollapsed) return { section, visiblePrompts: [] };
    const remaining = Math.max(0, visibleCount - renderedCount);
    const slice = section.prompts.slice(0, remaining);
    renderedCount += slice.length;
    return { section, visiblePrompts: slice };
  });

  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink relative overflow-x-clip selection:bg-accent/20 selection:text-ink">
      {/* Breathing Daylight / Obsidian Ambient Backdrop */}
      <div className="ambient-canvas">
        <div className="ambient-orb ambient-orb-mint" />
        <div className="ambient-orb ambient-orb-yuzu" />
        <div className="ambient-orb ambient-orb-sky" />
      </div>

      {/* Right Resizable Favorites Drawer */}
      <FavoritesDrawer
        sidebarRef={sidebarRef}
        isOpen={isSidebarOpen}
        onOpen={() => setIsSidebarOpen(true)}
        onClose={() => setIsSidebarOpen(false)}
        sidebarWidth={sidebarWidth}
        onStartResize={() => setIsResizingSidebar(true)}
        favorites={favorites}
        dragOverTarget={dragOverTarget}
        handleDragStart={handleDragStart}
        handleDragOver={handleDragOver}
        handleDragEnter={handleDragEnter}
        handleDrop={handleDrop}
        onCardClick={handleCardClick}
        onToggleFavorite={toggleFavorite}
        onCreateLocalPrompt={() => {
          setEditingPrompt(null);
          setIsViewingFavorite(false);
          setIsPromptModalOpen(true);
        }}
      />

      {/* Sticky Top Header + Filter Bar */}
      <Header
        currentView={currentView}
        setCurrentView={setCurrentView}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        isLoading={isLoading}
        isSyncing={isSyncing}
        currentUser={currentUser}
        isAdmin={isAdmin}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onOpenSubmission={openSubmissionModal}
        onFetchCloud={fetchCloudData}
        onSyncGitHub={handleSyncToGitHub}
        onCreatePrompt={() => {
          setEditingPrompt(null);
          setIsViewingFavorite(false);
          setIsLocalEditing(false);
          setTargetSectionId(sections.length > 0 ? sections[0].id : null);
          setIsPromptModalOpen(true);
        }}
        rejectedCount={rejectedSubmissions.length}
        onOpenRejectedBin={() => {
          setIsRejectedBinOpen(true);
          loadRejectedSubmissions();
        }}
        isPendingPanelOpen={isPendingPanelOpen}
        onTogglePendingPanel={() => setIsPendingPanelOpen(!isPendingPanelOpen)}
        onClipboardImport={handleClipboardImport}
        onExport={handleExport}
        onImport={handleImport}
        isScrolled={isScrolled}
      >
        {currentView === 'PROMPTS' && (
          <FilterBar
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            searchMode={searchMode}
            setSearchMode={setSearchMode}
            searchInputRef={searchInputRef}
            isSearchHistoryOpen={isSearchHistoryOpen}
            setIsSearchHistoryOpen={setIsSearchHistoryOpen}
            searchHistory={searchHistory}
            saveSearchHistory={saveSearchHistory}
            removeSearchHistory={removeSearchHistory}
            sectionNavRef={sectionNavRef}
            isSectionNavOpen={isSectionNavOpen}
            setIsSectionNavOpen={setIsSectionNavOpen}
            sections={sections}
            scrollToSection={scrollToSection}
            commonTags={commonTags}
            selectedTags={selectedTags}
            onToggleTag={(tag) =>
              setSelectedTags((prev) =>
                prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
              )
            }
            onClearTags={() => setSelectedTags([])}
            matchedCount={searchQuery ? matchedCount : null}
          />
        )}
      </Header>

      {/* Main Content Stage */}
      <main
        className="max-w-7xl mx-auto px-4 sm:px-6 py-7 pb-24 relative z-10 transition-[margin] duration-300"
        style={isSidebarOpen && isDesktop ? { marginRight: `${sidebarWidth}px` } : undefined}
      >
        {loadError && !isAdmin && (
          <div className="mb-6 px-4 py-3 bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-semibold rounded-2xl flex items-center gap-2">
            <Cloud size={15} />
            {loadError}
          </div>
        )}

        {storageError && (
          <div className="mb-6 px-4 py-3 bg-banana-soft border border-banana/35 text-banana-ink text-xs font-semibold rounded-2xl flex items-center gap-2">
            <CheckSquare size={15} />
            <span>本地缓存已满！请尽快点击右上角【导出按钮】保存数据。</span>
          </div>
        )}

        {currentView === 'GIF_MAKER' ? (
          <GifMakerModule />
        ) : (
          <>
            <SiteNoticeBanner
              siteNotes={siteNotes}
              setSiteNotes={setSiteNotes}
              isAdmin={isAdmin}
              isNotesEditing={isNotesEditing}
              setIsNotesEditing={setIsNotesEditing}
              totalPromptsCount={totalPromptsCount}
              sectionsCount={sections.length}
            />

            <NewPromptsStrip
              newPrompts={newPrompts}
              isCollapsed={isNewSectionCollapsed}
              onToggleCollapsed={() => setIsNewSectionCollapsed(!isNewSectionCollapsed)}
              showNsfwInNew={showNsfwInNew}
              setShowNsfwInNew={setShowNsfwInNew}
              showRestrictedInNew={showRestrictedInNew}
              setShowRestrictedInNew={setShowRestrictedInNew}
              isAdmin={isAdmin}
              onCardClick={handleCardClick}
              isFavorite={isFavorite}
              onToggleFavorite={toggleFavorite}
              onBlacklist={handleBlacklistClick}
            />

            <AnimatePresence>
              {isAdmin && isPendingPanelOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="mb-8 rounded-2.5xl bg-banana-soft/60 border border-banana/30 p-5 sm:p-6 shadow-gallery"
                >
                  <PendingSubmissionsPanel
                    onViewSubmission={setViewingSubmission}
                    refreshKey={pendingRefreshKey}
                    listAction={pendingListAction}
                    stagedApprovals={stagedApprovals}
                    onSubmitApprovedBatch={handleSubmitApprovalBatch}
                    onUnstageApproval={handleUnstageApproval}
                    isSubmittingBatch={isSubmittingApprovalBatch}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {sectionsWithVisiblePrompts.map(({ section, visiblePrompts }) => (
              <PromptSection
                key={section.id}
                section={section}
                visiblePrompts={visiblePrompts}
                isAdmin={isAdmin}
                draggedItem={draggedItem}
                dragOverTarget={dragOverTarget}
                handleDragStart={handleDragStart}
                handleDragEnd={handleDragEnd}
                handleDragOver={handleDragOver}
                handleDragEnter={handleDragEnter}
                handleDrop={handleDrop}
                onToggleSection={handleSectionToggle}
                selectedPromptIds={selectedPromptIds}
                onBulkMovePrompts={handleBulkMovePrompts}
                onClearSelection={clearPromptSelection}
                onEditSection={(sec) => {
                  setEditingSection(sec);
                  setIsSectionModalOpen(true);
                }}
                onDeleteSection={handleDeleteSection}
                onCardClick={handleCardClick}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
                onBlacklist={handleBlacklistClick}
                isNewItem={isNewItem}
                onTogglePromptSelect={togglePromptSelection}
              />
            ))}

            {filteredSections.length === 0 && (searchQuery || selectedTags.length > 0) && (
              <div className="text-center py-16 px-4 rounded-2.5xl bg-surface surface-hairline">
                <p className="text-sm font-bold text-ink mb-1">没有找到匹配的提示词</p>
                <p className="text-xs text-ink-subtle mb-4">试试切换搜索维度、更换关键词或清除标签筛选</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedTags([]);
                  }}
                  className="px-4 py-2 rounded-xl bg-cta text-cta-ink text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  重置全部筛选
                </button>
              </div>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingSection({ title: '' });
                  setIsSectionModalOpen(true);
                }}
                className="w-full py-5 border-2 border-dashed border-line-strong rounded-2.5xl text-ink-muted hover:text-accent-ink hover:border-accent/50 hover:bg-accent-soft/40 flex items-center justify-center gap-2.5 transition-all duration-300 group mb-8"
              >
                <span className="w-9 h-9 bg-surface border border-line rounded-full flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                  <FolderPlus size={16} />
                </span>
                <span className="font-semibold text-sm">新建一个分区</span>
              </button>
            )}

            {renderedCount >= visibleCount && (
              <div className="flex items-center justify-center py-8 gap-2 text-ink-subtle text-xs font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-ping" />
                下滑继续加载更多提示词...
              </div>
            )}
          </>
        )}
      </main>

      {/* Floating Back-to-Top Button */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.9 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.92 }}
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-40 w-11 h-11 bg-cta text-cta-ink rounded-full shadow-float flex items-center justify-center transition-opacity hover:opacity-90"
            title="回到顶部"
          >
            <ArrowUpCircle size={20} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Modals */}
      <AnimatePresence>
        {isSubmissionOpen && (
          <SubmissionModal
            onClose={() => setIsSubmissionOpen(false)}
            commonTags={commonTags}
            mode={submissionMode}
            initialData={submissionTarget}
            onLocalSubmit={handleLocalSubmissionSuccess}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewingSubmission && (
          <SubmissionReviewModal
            viewingSubmission={viewingSubmission}
            setViewingSubmission={setViewingSubmission}
            sections={sections}
            selectedSection={selectedSection}
            setSelectedSection={setSelectedSection}
            findPromptByIdOrTitle={findPromptByIdOrTitle}
            findOriginalSection={findOriginalSection}
            reviewImageUrlInput={reviewImageUrlInput}
            setReviewImageUrlInput={setReviewImageUrlInput}
            isReviewImageUploading={isReviewImageUploading}
            isReviewImageDragOver={isReviewImageDragOver}
            setIsReviewImageDragOver={setIsReviewImageDragOver}
            reviewDraggingImageIndex={reviewDraggingImageIndex}
            setReviewDraggingImageIndex={setReviewDraggingImageIndex}
            uploadReviewImages={uploadReviewImages}
            removeReviewImage={removeReviewImage}
            addReviewImageByUrl={addReviewImageByUrl}
            onApproveWithSection={handleApproveWithSection}
            onRejectSubmission={handleRejectSubmission}
            onClose={() => setViewingSubmission(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {blacklistConfirmPrompt && (
          <BlacklistConfirmModal
            prompt={blacklistConfirmPrompt}
            optOut={blacklistConfirmOptOut}
            setOptOut={setBlacklistConfirmOptOut}
            onCancel={() => {
              setBlacklistConfirmPrompt(null);
              setBlacklistConfirmOptOut(false);
            }}
            onConfirm={confirmBlacklistPrompt}
          />
        )}
      </AnimatePresence>

      {/* Adaptive Prompt Detail / Edit Modal */}
      <AnimatePresence>
        {isPromptModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              setIsPromptModalOpen(false);
              setIsViewingFavorite(false);
              setIsLocalEditing(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-2.5 md:p-5 bg-black/50 dark:bg-black/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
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
                    onClick={() => {
                      const currentSection = sections.find((s) =>
                        s.prompts.some((p) => p.id === editingPrompt.id)
                      );
                      if (currentSection) {
                        setMoveModalData({ prompt: editingPrompt, currentSectionId: currentSection.id });
                      }
                    }}
                    className="px-3 py-1.5 bg-accent-soft text-accent-ink border border-accent/25 hover:bg-accent hover:text-white dark:hover:text-slate-950 text-xs font-semibold rounded-xl transition-all flex items-center gap-1 shrink-0"
                  >
                    <FolderOutput size={13} />
                    <span className="hidden sm:inline">移动分区</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsPromptModalOpen(false);
                    setIsViewingFavorite(false);
                    setIsLocalEditing(false);
                  }}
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
                    onSave={handleSavePrompt}
                    onDelete={(id) => {
                      const currentSection = sections.find((s) => s.prompts.some((p) => p.id === id));
                      if (currentSection) handleDeletePrompt(id, currentSection.id);
                      setIsPromptModalOpen(false);
                    }}
                  />
                ) : isLocalEditing ? (
                  <PromptForm
                    initialData={editingPrompt}
                    commonTags={commonTags}
                    setCommonTags={setCommonTags}
                    onSave={handleSavePrompt}
                  />
                ) : editingPrompt && !isViewingFavorite ? (
                  <PromptViewer
                    prompt={editingPrompt}
                    onSubmissionAction={openSubmissionModal}
                    orientation={imageOrientation}
                    isFromFavorite={false}
                  />
                ) : editingPrompt && isViewingFavorite ? (
                  <PromptViewer
                    prompt={editingPrompt}
                    onSubmissionAction={openSubmissionModal}
                    orientation={imageOrientation}
                    isFromFavorite={true}
                    onLocalAction={handleLocalAction}
                  />
                ) : (
                  <PromptForm
                    initialData={null}
                    commonTags={commonTags}
                    setCommonTags={setCommonTags}
                    onSave={handleSavePrompt}
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {moveModalData && (
          <MoveToSectionModal
            prompt={moveModalData.prompt}
            sections={sections}
            currentSectionId={moveModalData.currentSectionId}
            onMove={handleMovePrompt}
            onClose={() => setMoveModalData(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingRestrictedSectionId && (
          <RestrictedWarningModal
            onCancel={() => setPendingRestrictedSectionId(null)}
            onConfirm={confirmRestrictedOpen}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isRejectedBinOpen && (
          <RejectedBinModal
            rejectedSubmissions={rejectedSubmissions}
            isLoading={isRejectedBinLoading}
            onRestore={handleRestoreRejectedSubmission}
            onDeleteForever={handleDeleteRejectedForever}
            onClose={() => setIsRejectedBinOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isImportModalOpen && (
          <ImportSectionModal
            sections={sections}
            onSelect={confirmImportToSection}
            onClose={() => {
              setIsImportModalOpen(false);
              setPendingImportPrompt(null);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSectionModalOpen && editingSection && (
          <SectionSettingsModal
            editingSection={editingSection}
            setEditingSection={setEditingSection}
            onCancel={() => setIsSectionModalOpen(false)}
            onConfirm={handleSaveSectionSettings}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
