import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Keyboard,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  AIOverviewData,
  VideoSearchResult,
  VisualResult,
  WebSearchResponse,
  fetchAIOverview,
  sanitizeSearchTopic,
  searchVideoResults,
  searchVisualImagesWithSuggestions,
  searchWebResults,
} from './services/imageSearchService';
import {
  SHORTCUT_PRESETS,
  ShortcutConfig,
  formatShortcut,
  loadShortcutConfig,
  matchesShortcut,
  saveShortcutConfig,
  shortcutFromKeyEvent,
} from './utils/shortcutUtils';
import { AudioInputOption, normalizeAudioInputs } from './utils/loadingProgress';
import {
  SavedStudyCard,
  deleteStudyCard,
  loadAllStudyCards,
  saveStudyCard,
  saveStudyCardsBatch,
} from './utils/studyDeckStorage';
import { TopProgressBar } from './components/TopProgressBar';
import { DualViewContainer } from './components/DualViewContainer';
import { PhotoGridView } from './components/PhotoGridView';
import { WebResultsView } from './components/WebResultsView';
import { VideoResultsView } from './components/VideoResultsView';
import { StudyDeckView } from './components/StudyDeckView';
import { ImageLightboxModal } from './components/ImageLightboxModal';
import { AnnotatorTarget, ImageAnnotatorModal } from './components/ImageAnnotatorModal';

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: any) => void;
  onend: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export type SearchTab = 'overview' | 'photos' | 'web' | 'videos' | 'study';

interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: number;
}

const LANGUAGES = [
  { code: 'en-IN', label: 'Hinglish / English (India)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'es-ES', label: 'Español' },
];

const KEY_OPTIONS = [
  { key: 'Space', code: 'Space' },
  { key: 'V', code: 'KeyV' },
  { key: 'S', code: 'KeyS' },
  { key: 'M', code: 'KeyM' },
  { key: 'K', code: 'KeyK' },
  { key: 'Q', code: 'KeyQ' },
  { key: 'F2', code: 'F2' },
  { key: 'F4', code: 'F4' },
];

const STARTER_TOPICS = [
  'Photosynthesis diagram',
  'Human heart anatomy',
  'Newton second law of motion',
  'Golden retriever puppy',
  'Taj Mahal at sunset',
  'Solar system planets',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<SearchTab>('overview');
  const [inputQuery, setInputQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');

  // Voice, Microphone & Custom Keyboard Shortcut state
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    return localStorage.getItem('vocal_lang') || 'en-IN';
  });
  const [micDevices, setMicDevices] = useState<AudioInputOption[]>([
    { deviceId: 'default', label: 'System Default Microphone' },
  ]);
  const [selectedMicId, setSelectedMicId] = useState<string>(() => {
    return localStorage.getItem('vocal_mic_device_id') || 'default';
  });
  const [isRefreshingMics, setIsRefreshingMics] = useState(false);
  const [micStatusMsg, setMicStatusMsg] = useState<string | null>(null);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  const [voiceShortcut, setVoiceShortcut] = useState<ShortcutConfig>(() => loadShortcutConfig());
  const [isRecordingShortcut, setIsRecordingShortcut] = useState(false);
  const [showSettingsPopover, setShowSettingsPopover] = useState(false);

  // Results state (strictly synced to activeQuery)
  const [images, setImages] = useState<VisualResult[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoadingImages, setIsLoadingImages] = useState(false);
  const [imagesError, setImagesError] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isAnnotateMode, setIsAnnotateMode] = useState(false);
  const [annotateViewMode, setAnnotateViewMode] = useState<'inline' | 'fullscreen'>(() => {
    const saved = localStorage.getItem('vocal_annotate_view_mode');
    return saved === 'fullscreen' ? 'fullscreen' : 'inline';
  });

  const [aiData, setAiData] = useState<AIOverviewData | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [webData, setWebData] = useState<WebSearchResponse | null>(null);
  const [isLoadingWeb, setIsLoadingWeb] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);

  const [videos, setVideos] = useState<VideoSearchResult[]>([]);
  const [isLoadingVideos, setIsLoadingVideos] = useState(false);
  const [videosError, setVideosError] = useState<string | null>(null);

  // Study Deck & Annotator state (persisted in IndexedDB)
  const [studyCards, setStudyCards] = useState<SavedStudyCard[]>([]);
  const [lastUsedChapter, setLastUsedChapter] = useState<string>(() => {
    return localStorage.getItem('vocal_last_chapter') || 'Chapter 1';
  });
  const [annotatorTarget, setAnnotatorTarget] = useState<AnnotatorTarget | null>(null);

  // Recent searches
  const [history, setHistory] = useState<SearchHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('vocal_search_history_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const activeMicStreamRef = useRef<MediaStream | null>(null);
  const micTestCleanupRef = useRef<(() => void) | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const imagesAbortRef = useRef<AbortController | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const webAbortRef = useRef<AbortController | null>(null);
  const videosAbortRef = useRef<AbortController | null>(null);
  const loadedWebQueryRef = useRef<string>('');
  const loadedVideosQueryRef = useRef<string>('');

  // Hydrate saved study cards from IndexedDB on startup
  useEffect(() => {
    loadAllStudyCards().then(setStudyCards).catch(() => {});
  }, []);

  const stopMicTest = useCallback(() => {
    if (micTestCleanupRef.current) {
      micTestCleanupRef.current();
      micTestCleanupRef.current = null;
    }
    setIsTestingMic(false);
    setMicLevel(0);
  }, []);

  const refreshMicDevices = useCallback(async (requestPermission = false) => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      setMicDevices([{ deviceId: 'default', label: 'System Default Microphone' }]);
      return;
    }

    setIsRefreshingMics(true);
    setMicStatusMsg(null);
    try {
      if (requestPermission && navigator.mediaDevices.getUserMedia) {
        try {
          const probeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          probeStream.getTracks().forEach((t) => t.stop());
        } catch {
          setMicStatusMsg('Allow microphone permission in your browser to reveal hardware mic names.');
        }
      }
      const raw = await navigator.mediaDevices.enumerateDevices();
      const normalized = normalizeAudioInputs(raw);
      setMicDevices(normalized);
      setSelectedMicId((prev) =>
        normalized.some((d) => d.deviceId === prev) ? prev : normalized[0].deviceId
      );
    } catch {
      setMicDevices([{ deviceId: 'default', label: 'System Default Microphone' }]);
    } finally {
      setIsRefreshingMics(false);
    }
  }, []);

  useEffect(() => {
    refreshMicDevices(false);
    const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
    if (!md?.addEventListener) return;
    const onDeviceChange = () => refreshMicDevices(false);
    md.addEventListener('devicechange', onDeviceChange);
    return () => {
      md.removeEventListener('devicechange', onDeviceChange);
      stopMicTest();
      activeMicStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [refreshMicDevices, stopMicTest]);

  const handleToggleMicTest = useCallback(async () => {
    if (isTestingMic) {
      stopMicTest();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatusMsg('Microphone test is unavailable in this browser.');
      return;
    }

    setMicStatusMsg(null);
    try {
      const audioConstraint: MediaTrackConstraints | boolean =
        selectedMicId && selectedMicId !== 'default'
          ? { deviceId: { ideal: selectedMicId } }
          : true;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
      // Refresh list now that permission is granted so hardware names appear
      refreshMicDevices(false);

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const buffer = new Uint8Array(analyser.frequencyBinCount);
      let rafId = 0;

      const tick = () => {
        analyser.getByteTimeDomainData(buffer);
        let peak = 0;
        for (let i = 0; i < buffer.length; i++) {
          const v = Math.abs(buffer[i] - 128) / 128;
          if (v > peak) peak = v;
        }
        setMicLevel(Math.min(100, Math.round(peak * 180)));
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
      setIsTestingMic(true);

      micTestCleanupRef.current = () => {
        window.cancelAnimationFrame(rafId);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
      };
    } catch {
      setMicStatusMsg('Could not access that microphone. Check browser mic permissions.');
      stopMicTest();
    }
  }, [isTestingMic, refreshMicDevices, selectedMicId, stopMicTest]);

  useEffect(() => {
    try {
      localStorage.setItem('vocal_search_history_v2', JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    localStorage.setItem('vocal_lang', selectedLanguage);
  }, [selectedLanguage]);

  useEffect(() => {
    localStorage.setItem('vocal_mic_device_id', selectedMicId);
  }, [selectedMicId]);

  useEffect(() => {
    saveShortcutConfig(voiceShortcut);
  }, [voiceShortcut]);

  useEffect(() => {
    localStorage.setItem('vocal_last_chapter', lastUsedChapter);
  }, [lastUsedChapter]);

  useEffect(() => {
    localStorage.setItem('vocal_annotate_view_mode', annotateViewMode);
  }, [annotateViewMode]);

  const existingChapters = useMemo(() => {
    const set = new Set<string>();
    for (const c of studyCards) {
      if (c.chapter) set.add(c.chapter);
    }
    return Array.from(set);
  }, [studyCards]);

  const shortcutLabel = useMemo(() => formatShortcut(voiceShortcut), [voiceShortcut]);

  const tabs: { id: SearchTab; label: string }[] = useMemo(
    () => [
      { id: 'overview', label: 'Overview' },
      { id: 'photos', label: 'Photos' },
      { id: 'web', label: 'Web' },
      { id: 'videos', label: 'Videos' },
      {
        id: 'study',
        label: studyCards.length > 0 ? `Study Deck (${studyCards.length})` : 'Study Deck',
      },
    ],
    [studyCards.length]
  );

  const loadImagesForQuery = useCallback(async (query: string) => {
    imagesAbortRef.current?.abort();
    const controller = new AbortController();
    imagesAbortRef.current = controller;

    setIsLoadingImages(true);
    setImagesError(null);
    setImages([]);
    setSuggestions([]);
    setActiveImageIndex(0);

    try {
      const data = await searchVisualImagesWithSuggestions(query, controller.signal);
      if (controller.signal.aborted) return;
      setImages(data.results);
      setSuggestions(data.suggestions);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setImagesError('Could not load photos right now. Please try again.');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingImages(false);
      }
    }
  }, []);

  const loadAIForQuery = useCallback(async (query: string) => {
    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;

    setIsLoadingAI(true);
    setAiError(null);
    setAiData(null);

    try {
      const overview = await fetchAIOverview(query, controller.signal);
      if (controller.signal.aborted) return;
      setAiData(overview);
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setAiError(err?.message || 'Could not generate AI overview right now.');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingAI(false);
      }
    }
  }, []);

  const loadWebForQuery = useCallback(async (query: string) => {
    webAbortRef.current?.abort();
    const controller = new AbortController();
    webAbortRef.current = controller;

    setIsLoadingWeb(true);
    setWebError(null);

    try {
      const data = await searchWebResults(query, controller.signal);
      if (controller.signal.aborted) return;
      setWebData(data);
      loadedWebQueryRef.current = query;
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setWebError('Could not load web results right now.');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingWeb(false);
      }
    }
  }, []);

  const loadVideosForQuery = useCallback(async (query: string) => {
    videosAbortRef.current?.abort();
    const controller = new AbortController();
    videosAbortRef.current = controller;

    setIsLoadingVideos(true);
    setVideosError(null);

    try {
      const results = await searchVideoResults(query, controller.signal);
      if (controller.signal.aborted) return;
      setVideos(results);
      loadedVideosQueryRef.current = query;
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setVideosError('Could not load videos right now.');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingVideos(false);
      }
    }
  }, []);

  const executeSearch = useCallback(
    (rawQuery: string, targetTab?: SearchTab) => {
      const clean = sanitizeSearchTopic(rawQuery);
      if (!clean) return;

      setInputQuery(clean);
      setActiveQuery(clean);
      setVoiceError(null);
      setIsLightboxOpen(false);
      loadedWebQueryRef.current = '';
      loadedVideosQueryRef.current = '';
      setWebData(null);
      setVideos([]);

      const nextTab = targetTab || (activeTab === 'study' ? 'overview' : activeTab);
      setActiveTab(nextTab);

      loadImagesForQuery(clean);
      loadAIForQuery(clean);

      if (nextTab === 'web') {
        loadWebForQuery(clean);
      } else if (nextTab === 'videos') {
        loadVideosForQuery(clean);
      }

      setHistory((prev) => {
        const filtered = prev.filter((h) => h.query.toLowerCase() !== clean.toLowerCase());
        return [{ id: `${Date.now()}`, query: clean, timestamp: Date.now() }, ...filtered].slice(0, 10);
      });
    },
    [activeTab, loadAIForQuery, loadImagesForQuery, loadVideosForQuery, loadWebForQuery]
  );

  useEffect(() => {
    if (!activeQuery) return;
    if (activeTab === 'web' && loadedWebQueryRef.current !== activeQuery && !isLoadingWeb) {
      loadWebForQuery(activeQuery);
    } else if (activeTab === 'videos' && loadedVideosQueryRef.current !== activeQuery && !isLoadingVideos) {
      loadVideosForQuery(activeQuery);
    }
  }, [activeTab, activeQuery, isLoadingWeb, isLoadingVideos, loadWebForQuery, loadVideosForQuery]);

  const handleClearWorkspace = useCallback(() => {
    imagesAbortRef.current?.abort();
    aiAbortRef.current?.abort();
    webAbortRef.current?.abort();
    videosAbortRef.current?.abort();

    setInputQuery('');
    setActiveQuery('');
    setImages([]);
    setSuggestions([]);
    setImagesError(null);
    setIsLoadingImages(false);
    setActiveImageIndex(0);
    setIsLightboxOpen(false);
    setIsAnnotateMode(false);
    setAiData(null);
    setAiError(null);
    setIsLoadingAI(false);
    setWebData(null);
    setWebError(null);
    setIsLoadingWeb(false);
    setVideos([]);
    setVideosError(null);
    setIsLoadingVideos(false);
    loadedWebQueryRef.current = '';
    loadedVideosQueryRef.current = '';

    if (activeTab === 'study') {
      setActiveTab('overview');
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    setTimeout(() => searchInputRef.current?.focus(), 50);
  }, [activeTab, isListening]);

  const releaseActiveMicStream = useCallback(() => {
    if (activeMicStreamRef.current) {
      activeMicStreamRef.current.getTracks().forEach((t) => t.stop());
      activeMicStreamRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }
    releaseActiveMicStream();
  }, [isListening, releaseActiveMicStream]);

  const startListening = useCallback(async () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Voice search is not supported in this browser. Type your query instead.');
      return;
    }

    // Bind selected hardware microphone device before opening SpeechRecognition
    releaseActiveMicStream();
    if (
      selectedMicId &&
      selectedMicId !== 'default' &&
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        activeMicStreamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: { deviceId: { ideal: selectedMicId } },
        });
      } catch {
        // Continue with browser default mic if chosen device was unplugged
      }
    }

    const recognition: SpeechRecognition = recognitionRef.current || new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = selectedLanguage;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const current = event.results[0]?.[0]?.transcript || '';
      setInputQuery(current);
      if (event.results[0]?.isFinal && current.trim()) {
        executeSearch(current);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      releaseActiveMicStream();
    };

    recognition.onerror = (event: any) => {
      if (event?.error !== 'aborted') {
        setVoiceError('Could not access microphone. Check browser permission or type below.');
      }
      setIsListening(false);
      releaseActiveMicStream();
    };

    recognitionRef.current = recognition;

    try {
      setVoiceError(null);
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      releaseActiveMicStream();
    }
  }, [selectedLanguage, selectedMicId, executeSearch, releaseActiveMicStream]);

  // Live Shortcut Recorder listener
  useEffect(() => {
    if (!isRecordingShortcut) return;
    const onRecordKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setIsRecordingShortcut(false);
        return;
      }
      const next = shortcutFromKeyEvent({
        key: e.key,
        code: e.code,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        metaKey: e.metaKey,
      });
      if (next) {
        setVoiceShortcut(next);
        setIsRecordingShortcut(false);
      }
    };
    window.addEventListener('keydown', onRecordKey, true);
    return () => window.removeEventListener('keydown', onRecordKey, true);
  }, [isRecordingShortcut]);

  // Global keyboard shortcuts (Custom Voice Shortcut, / to focus search, Alt+C to clear)
  useEffect(() => {
    if (isRecordingShortcut || isLightboxOpen || annotatorTarget) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );

      if (e.altKey && e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        handleClearWorkspace();
        return;
      }

      if (
        matchesShortcut(
          {
            key: e.key,
            code: e.code,
            ctrlKey: e.ctrlKey,
            altKey: e.altKey,
            shiftKey: e.shiftKey,
            metaKey: e.metaKey,
          },
          voiceShortcut,
          inInput
        )
      ) {
        e.preventDefault();
        if (isListening) stopListening();
        else startListening();
        return;
      }

      if (!inInput && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isRecordingShortcut,
    isLightboxOpen,
    annotatorTarget,
    voiceShortcut,
    isListening,
    startListening,
    stopListening,
    handleClearWorkspace,
  ]);

  // Study Deck CRUD handlers
  const handleOpenAnnotator = (img: VisualResult) => {
    setIsLightboxOpen(false);
    setAnnotatorTarget({
      title: img.cleanTitle,
      query: activeQuery || img.cleanTitle,
      url: img.url,
      thumbnailUrl: img.thumbnailUrl,
      source: img.source,
      sourceUrl: img.sourceUrl,
    });
  };

  const handleEditSavedCard = (card: SavedStudyCard) => {
    setAnnotatorTarget({
      id: card.id,
      title: card.title,
      query: card.query,
      url: card.originalImageUrl,
      source: card.source,
      sourceUrl: card.sourceUrl,
      existingCard: card,
    });
  };

  const handleSaveStudyCard = async (card: SavedStudyCard) => {
    await saveStudyCard(card);
    setLastUsedChapter(card.chapter);
    setStudyCards((prev) => {
      const idx = prev.findIndex((c) => c.id === card.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = card;
        return next;
      }
      return [...prev, card];
    });
  };

  const handleDeleteStudyCard = async (id: string) => {
    await deleteStudyCard(id);
    setStudyCards((prev) => prev.filter((c) => c.id !== id));
  };

  const handleMoveStudyCard = async (id: string, direction: 'prev' | 'next') => {
    const idx = studyCards.findIndex((c) => c.id === id);
    if (idx < 0) return;
    const swapIdx = direction === 'prev' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= studyCards.length) return;

    const updated = [...studyCards];
    const temp = updated[idx];
    updated[idx] = updated[swapIdx];
    updated[swapIdx] = temp;

    const normalized = updated.map((c, i) => ({ ...c, order: i }));
    setStudyCards(normalized);
    await saveStudyCardsBatch(normalized);
  };

  const handleClearChapter = async (chapter: string | null) => {
    const toRemove = chapter
      ? studyCards.filter((c) => (c.chapter || 'Chapter 1') === chapter)
      : studyCards;
    for (const c of toRemove) {
      await deleteStudyCard(c.id);
    }
    setStudyCards((prev) =>
      chapter ? prev.filter((c) => (c.chapter || 'Chapter 1') !== chapter) : []
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(inputQuery);
  };

  const isAnySearchLoading = isLoadingImages || isLoadingAI || isLoadingWeb || isLoadingVideos;

  return (
    <div className="min-h-screen bg-[#0C0D10] text-[#F4F5F7] flex flex-col">
      {/* YouTube-style top progress bar for immediate loading feedback */}
      <TopProgressBar isLoading={isAnySearchLoading} />

      {/* TOP BAR: Clean 3-Zone Navigation on desktop, unobstructed tab strip on mobile */}
      <header className="sticky top-0 z-30 bg-[#0C0D10]/95 backdrop-blur-md border-b border-white/[0.08]">
        <div className="h-14 w-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Clean single-line brand wordmark */}
          <button
            type="button"
            onClick={handleClearWorkspace}
            className="font-display text-base font-bold tracking-tight text-white hover:text-white/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            VocalSearch
          </button>

          {/* Zone 2 (Desktop): Clean single-line navigation tabs */}
          <nav aria-label="Search sections" className="hidden md:flex items-center gap-6">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-14 px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive ? 'text-white' : 'text-[#8E95A5] hover:text-[#D5DAE4]'
                  }`}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#3B82F6] rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Shortcut & Voice Settings popover + Clear action */}
          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() => {
                setShowSettingsPopover((v) => !v);
                setIsRecordingShortcut(false);
              }}
              aria-label="Voice and keyboard shortcut settings"
              aria-expanded={showSettingsPopover}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[#9BA1AE] hover:text-white hover:bg-white/[0.06] border border-transparent hover:border-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden lg:inline font-mono text-[11px] text-[#B4BAC6]">
                {voiceShortcut.enabled ? shortcutLabel : 'Shortcut Off'}
              </span>
            </button>

            {activeQuery && activeTab !== 'study' && (
              <button
                type="button"
                onClick={handleClearWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181A20] hover:bg-[#22252E] border border-white/[0.1] text-xs font-medium text-[#E2E5EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}

            {/* Compact Voice & Custom Keyboard Shortcut Popover */}
            {showSettingsPopover && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => {
                    setShowSettingsPopover(false);
                    setIsRecordingShortcut(false);
                    stopMicTest();
                  }}
                />
                <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-xl bg-[#16181F] border border-white/[0.1] shadow-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-white">Voice, Microphone &amp; Shortcut</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSettingsPopover(false);
                        setIsRecordingShortcut(false);
                        stopMicTest();
                      }}
                      aria-label="Close settings"
                      className="text-[#858C9B] hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Custom Keyboard Shortcut Editor */}
                  <div className="space-y-2.5 pb-3 border-b border-white/[0.08]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D5DAE4]">
                        <Keyboard className="w-3.5 h-3.5 text-[#60A5FA]" />
                        Voice search shortcut
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9BA1AE] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={voiceShortcut.enabled}
                          onChange={(e) =>
                            setVoiceShortcut((prev) => ({ ...prev, enabled: e.target.checked }))
                          }
                          className="accent-[#3B82F6] w-3.5 h-3.5 rounded"
                        />
                        <span>Enabled</span>
                      </label>
                    </div>

                    {/* Live Record Shortcut Button */}
                    <button
                      type="button"
                      onClick={() => setIsRecordingShortcut((v) => !v)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        isRecordingShortcut
                          ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-white'
                          : 'bg-[#0E1015] border-white/[0.1] text-[#E2E5EC] hover:border-white/25'
                      }`}
                    >
                      <span>
                        {isRecordingShortcut ? 'Press any key combo now…' : 'Record custom shortcut'}
                      </span>
                      <kbd className="px-2 py-0.5 rounded bg-white/[0.08] font-mono text-[11px] text-white">
                        {shortcutLabel}
                      </kbd>
                    </button>

                    {/* Manual Modifier + Key Builder */}
                    <div className="flex items-center gap-1.5">
                      {(['ctrl', 'alt', 'shift'] as const).map((mod) => (
                        <button
                          key={mod}
                          type="button"
                          onClick={() =>
                            setVoiceShortcut((prev) => ({ ...prev, enabled: true, [mod]: !prev[mod] }))
                          }
                          aria-pressed={voiceShortcut[mod]}
                          className={`px-2 py-1.5 rounded-md text-[11px] font-mono uppercase border transition-colors cursor-pointer ${
                            voiceShortcut[mod]
                              ? 'bg-[#3B82F6]/20 border-[#3B82F6] text-[#93C5FD]'
                              : 'bg-[#0E1015] border-white/[0.08] text-[#8E95A5] hover:text-white'
                          }`}
                        >
                          {mod}
                        </button>
                      ))}

                      <select
                        aria-label="Shortcut trigger key"
                        value={
                          KEY_OPTIONS.some((k) => k.key === voiceShortcut.key)
                            ? voiceShortcut.key
                            : 'CUSTOM'
                        }
                        onChange={(e) => {
                          const found = KEY_OPTIONS.find((k) => k.key === e.target.value);
                          if (found) {
                            setVoiceShortcut((prev) => ({
                              ...prev,
                              enabled: true,
                              key: found.key,
                              code: found.code,
                            }));
                          }
                        }}
                        className="flex-1 rounded-md bg-[#0E1015] border border-white/[0.1] px-2 py-1.5 text-xs font-mono text-white outline-none focus:border-[#3B82F6]"
                      >
                        {!KEY_OPTIONS.some((k) => k.key === voiceShortcut.key) && (
                          <option value="CUSTOM">{voiceShortcut.key}</option>
                        )}
                        {KEY_OPTIONS.map((k) => (
                          <option key={k.key} value={k.key}>
                            {k.key}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quick Presets */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {SHORTCUT_PRESETS.map((preset) => {
                        const active = formatShortcut(preset.config) === shortcutLabel;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setVoiceShortcut(preset.config)}
                            className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#3B82F6]/20 border-[#3B82F6]/60 text-[#93C5FD]'
                                : 'bg-[#12141A] border-white/[0.07] text-[#9BA1AE] hover:text-white'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Microphone Input Device Picker + Live Input Test */}
                  <div className="space-y-2 pb-3 border-b border-white/[0.08]">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="mic-device-select"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D5DAE4]"
                      >
                        <Mic className="w-3.5 h-3.5 text-[#60A5FA]" />
                        <span>Microphone input</span>
                      </label>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => refreshMicDevices(true)}
                          disabled={isRefreshingMics}
                          aria-label="Detect microphones"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E1015] border border-white/[0.08] text-[11px] text-[#9BA1AE] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${isRefreshingMics ? 'animate-spin' : ''}`} />
                          <span>Detect</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleMicTest}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                            isTestingMic
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-[#0E1015] border-white/[0.08] text-[#9BA1AE] hover:text-white'
                          }`}
                        >
                          {isTestingMic ? 'Stop Test' : 'Test Mic'}
                        </button>
                      </div>
                    </div>

                    <select
                      id="mic-device-select"
                      aria-label="Microphone input device"
                      value={selectedMicId}
                      onChange={(e) => {
                        setSelectedMicId(e.target.value);
                        if (isTestingMic) stopMicTest();
                      }}
                      className="w-full rounded-lg bg-[#0E1015] border border-white/[0.1] px-2.5 py-2 text-xs text-white outline-none focus:border-[#3B82F6]"
                    >
                      {micDevices.map((mic) => (
                        <option key={mic.deviceId} value={mic.deviceId}>
                          {mic.label}
                        </option>
                      ))}
                    </select>

                    {isTestingMic && (
                      <div className="space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className="h-full bg-emerald-400 origin-left transition-transform duration-75"
                            style={{ transform: `scaleX(${Math.max(0.04, micLevel / 100)})` }}
                          />
                        </div>
                        <p className="text-[11px] text-emerald-300">
                          Listening to selected mic… speak to test input level.
                        </p>
                      </div>
                    )}

                    {micStatusMsg && <p className="text-[11px] text-amber-300">{micStatusMsg}</p>}
                  </div>

                  {/* Recognition Language */}
                  <div className="space-y-1.5 pb-3 border-b border-white/[0.08]">
                    <label htmlFor="voice-lang" className="block text-xs text-[#9BA1AE]">
                      Recognition language
                    </label>
                    <select
                      id="voice-lang"
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="w-full rounded-lg bg-[#0E1015] border border-white/[0.1] px-2.5 py-2 text-xs text-white outline-none focus:border-[#3B82F6]"
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Annotation View Mode Preference: Inline (as it is) vs Full Screen */}
                  <div className="space-y-2">
                    <span className="block text-xs text-[#9BA1AE]">Annotate toggle opens</span>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0E1015] border border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => setAnnotateViewMode('inline')}
                        aria-pressed={annotateViewMode === 'inline'}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          annotateViewMode === 'inline'
                            ? 'bg-[#3B82F6] text-white'
                            : 'text-[#9BA1AE] hover:text-white'
                        }`}
                      >
                        Inline (as it is)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAnnotateViewMode('fullscreen');
                          setIsAnnotateMode(false);
                        }}
                        aria-pressed={annotateViewMode === 'fullscreen'}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          annotateViewMode === 'fullscreen'
                            ? 'bg-[#3B82F6] text-white'
                            : 'text-[#9BA1AE] hover:text-white'
                        }`}
                      >
                        Full Screen
                      </button>
                    </div>
                  </div>

                  {/* Recent Searches */}
                  {history.length > 0 && (
                    <div className="pt-3 border-t border-white/[0.08] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#9BA1AE]">Recent Searches</span>
                        <button
                          type="button"
                          onClick={() => setHistory([])}
                          className="inline-flex items-center gap-1 text-[11px] text-[#858C9B] hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Clear</span>
                        </button>
                      </div>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {history.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setShowSettingsPopover(false);
                              executeSearch(item.query);
                            }}
                            className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-[#D5DAE4] hover:bg-white/[0.06] truncate cursor-pointer"
                          >
                            {item.query}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <nav
          aria-label="Mobile search sections"
          className="flex md:hidden items-center justify-between border-t border-white/[0.06] px-2 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2.5 px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'text-white' : 'text-[#8E95A5]'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute bottom-0 inset-x-2 h-0.5 bg-[#3B82F6] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* MAIN CONTENT */}
      {activeTab === 'study' ? (
        <main className="flex-1 flex flex-col">
          <StudyDeckView
            cards={studyCards}
            onEditCard={handleEditSavedCard}
            onDeleteCard={handleDeleteStudyCard}
            onMoveCard={handleMoveStudyCard}
            onClearChapter={handleClearChapter}
            onGoToSearch={() => setActiveTab('overview')}
          />
        </main>
      ) : !activeQuery ? (
        /* CLEAN FOCUSED HOME / START STATE */
        <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-12">
          <div className="w-full max-w-2xl space-y-8">
            <div className="text-center space-y-2.5">
              <h1
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Search anything by voice or text
              </h1>
              <p className="text-sm sm:text-[15px] text-[#9BA1AE]">
                AI explanations paired with accurate photos you can annotate and export as chapter PDFs.
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-2.5">
              <div
                className={`flex items-center gap-2 rounded-2xl bg-[#14161B] border px-4 py-2.5 transition-colors ${
                  isListening
                    ? 'border-rose-500/70 ring-2 ring-rose-500/20'
                    : 'border-white/[0.12] focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/20'
                }`}
              >
                <Search className="w-5 h-5 text-[#7E8594] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder={
                    isListening
                      ? 'Listening… speak your search'
                      : voiceShortcut.enabled
                      ? `Search photos or diagrams… (Press ${shortcutLabel} to speak)`
                      : 'Search photos, topics, or diagrams…'
                  }
                  aria-label="Search query"
                  className="flex-1 bg-transparent text-base text-white placeholder-[#6D7483] outline-none min-w-0 py-1"
                  autoFocus
                />

                {inputQuery && (
                  <button
                    type="button"
                    onClick={() => setInputQuery('')}
                    aria-label="Clear search text"
                    className="p-1.5 text-[#7E8594] hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={isListening ? stopListening : startListening}
                  aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
                  title={
                    voiceShortcut.enabled
                      ? `Voice search (${shortcutLabel})`
                      : 'Voice search'
                  }
                  className={`p-2.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-500 text-white'
                      : 'bg-[#1D2028] text-[#C8CDD8] hover:text-white hover:bg-[#262A35]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="submit"
                  disabled={!inputQuery.trim()}
                  className="px-4 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </div>

              {voiceError && (
                <p className="text-xs text-rose-300 px-1" role="alert">
                  {voiceError}
                </p>
              )}

              {isListening && (
                <p className="text-xs text-rose-300 px-1">
                  Listening in {LANGUAGES.find((l) => l.code === selectedLanguage)?.label}… speak now.
                </p>
              )}
            </form>

            <div className="space-y-3">
              <p className="text-xs font-medium text-[#7E8594] text-center">Try searching</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {STARTER_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => executeSearch(topic)}
                    className="px-3.5 py-2 rounded-xl bg-[#14161B] hover:bg-[#1C1F27] border border-white/[0.08] hover:border-white/[0.16] text-xs font-medium text-[#D1D5DF] hover:text-white transition-colors cursor-pointer"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            {history.length > 0 && (
              <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#7E8594]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Recent searches
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="hover:text-[#D5DAE4] transition-colors cursor-pointer"
                  >
                    Clear history
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {history.slice(0, 6).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => executeSearch(item.query)}
                      className="px-3 py-1.5 rounded-lg bg-[#121419] hover:bg-[#1B1E26] border border-white/[0.06] text-xs text-[#AEB4C1] hover:text-white transition-colors cursor-pointer"
                    >
                      {item.query}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      ) : (
        /* ACTIVE SEARCH WORKSPACE */
        <main className="flex-1 flex flex-col min-h-0">
          {/* Single Compact Full-Width Search Bar */}
          <div className="bg-[#0F1116] border-b border-white/[0.07] shrink-0">
            <div className="w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-4">
              <form
                onSubmit={handleFormSubmit}
                className={`flex items-center gap-2 flex-1 max-w-2xl rounded-xl bg-[#151820] border px-3.5 py-1 transition-colors ${
                  isListening
                    ? 'border-rose-500/70 ring-2 ring-rose-500/20'
                    : 'border-white/[0.1] focus-within:border-[#3B82F6]'
                }`}
              >
                <Search className="w-4 h-4 text-[#7E8594] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder="Search another topic or photo…"
                  aria-label="Search query"
                  className="flex-1 bg-transparent text-sm text-white placeholder-[#6D7483] outline-none min-w-0 py-1"
                />

                {inputQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputQuery('');
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search text"
                    className="p-1 text-[#7E8594] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={isListening ? stopListening : startListening}
                  aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
                  title={voiceShortcut.enabled ? `Voice search (${shortcutLabel})` : 'Voice search'}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-500 text-white'
                      : 'text-[#9BA1AE] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="submit"
                  disabled={!inputQuery.trim()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </form>

              {voiceShortcut.enabled && (
                <span className="hidden lg:inline text-xs text-[#7E8594] whitespace-nowrap shrink-0">
                  Press <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] font-mono text-[11px] text-[#C8CDD8]">{shortcutLabel}</kbd> to speak
                </span>
              )}
            </div>

            {voiceError && (
              <div className="px-4 sm:px-5 pb-2">
                <p className="text-xs text-rose-300" role="alert">
                  {voiceError}
                </p>
              </div>
            )}
          </div>

          {/* Tab Panels */}
          {activeTab === 'overview' && (
            <DualViewContainer
              query={activeQuery}
              aiData={aiData}
              isLoadingAI={isLoadingAI}
              aiError={aiError}
              onRetryAI={() => loadAIForQuery(activeQuery)}
              images={images}
              suggestions={suggestions}
              activeImageIndex={activeImageIndex}
              onSelectImageIndex={setActiveImageIndex}
              onOpenLightbox={() => setIsLightboxOpen(true)}
              onAnnotateImage={handleOpenAnnotator}
              isAnnotateMode={isAnnotateMode}
              annotateViewMode={annotateViewMode}
              onToggleAnnotateMode={() => {
                if (annotateViewMode === 'fullscreen') {
                  const current = images[activeImageIndex];
                  if (current) handleOpenAnnotator(current);
                } else {
                  setIsAnnotateMode((v) => !v);
                }
              }}
              existingChapters={existingChapters}
              defaultChapter={lastUsedChapter}
              onChapterChange={setLastUsedChapter}
              onSaveInlineCard={handleSaveStudyCard}
              isLoadingImages={isLoadingImages}
              imagesError={imagesError}
              onNewSearch={(q) => executeSearch(q)}
              onSwitchToPhotos={() => setActiveTab('photos')}
            />
          )}

          {activeTab === 'photos' && (
            <PhotoGridView
              query={activeQuery}
              images={images}
              suggestions={suggestions}
              isLoading={isLoadingImages}
              error={imagesError}
              onSelectImage={(idx) => {
                setActiveImageIndex(idx);
                setIsLightboxOpen(true);
              }}
              onAnnotateImage={handleOpenAnnotator}
              onRefineSearch={(q) => executeSearch(q, 'photos')}
            />
          )}

          {activeTab === 'web' && (
            <WebResultsView
              query={activeQuery}
              data={webData}
              isLoading={isLoadingWeb}
              error={webError}
              onRetry={() => loadWebForQuery(activeQuery)}
            />
          )}

          {activeTab === 'videos' && (
            <VideoResultsView
              query={activeQuery}
              videos={videos}
              isLoading={isLoadingVideos}
              error={videosError}
              onRetry={() => loadVideosForQuery(activeQuery)}
            />
          )}
        </main>
      )}

      {/* Fullscreen Photo Lightbox */}
      <ImageLightboxModal
        images={images}
        currentIndex={activeImageIndex}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        onIndexChange={setActiveImageIndex}
        onAnnotateImage={handleOpenAnnotator}
        searchQuery={activeQuery}
      />

      {/* Image Annotation & Chapter Save Modal */}
      <ImageAnnotatorModal
        target={annotatorTarget}
        existingChapters={existingChapters}
        defaultChapter={lastUsedChapter}
        onClose={() => setAnnotatorTarget(null)}
        onSwitchToInline={() => {
          setAnnotatorTarget(null);
          setAnnotateViewMode('inline');
          setActiveTab('overview');
          setIsAnnotateMode(true);
        }}
        onSaveCard={handleSaveStudyCard}
      />
    </div>
  );
}
