import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid2X2,
  Image as ImageIcon,
  Maximize2,
  Pencil,
  RefreshCw,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AIOverviewData, VisualResult } from '../services/imageSearchService';
import { SavedStudyCard } from '../utils/studyDeckStorage';
import { SmartImage } from './SmartImage';
import { InlinePhotoAnnotator } from './InlinePhotoAnnotator';
import {
  ANNOTATION_ZOOM_STEP,
  MAX_ANNOTATION_ZOOM,
  MIN_ANNOTATION_ZOOM,
  clampAnnotationZoom,
  computeWheelZoom,
} from '../utils/annotationCanvas';

interface DualViewContainerProps {
  query: string;
  aiData: AIOverviewData | null;
  isLoadingAI: boolean;
  aiError: string | null;
  onRetryAI: () => void;
  images: VisualResult[];
  suggestions: string[];
  activeImageIndex: number;
  onSelectImageIndex: (index: number) => void;
  onOpenLightbox: () => void;
  onAnnotateImage: (image: VisualResult) => void;
  isAnnotateMode: boolean;
  annotateViewMode: 'inline' | 'fullscreen';
  onToggleAnnotateMode: () => void;
  existingChapters: string[];
  defaultChapter: string;
  onChapterChange: (chapter: string) => void;
  onSaveInlineCard: (card: SavedStudyCard) => Promise<void>;
  isLoadingImages: boolean;
  imagesError: string | null;
  onNewSearch: (query: string) => void;
  onSwitchToPhotos: () => void;
}

export const DualViewContainer: React.FC<DualViewContainerProps> = ({
  query,
  aiData,
  isLoadingAI,
  aiError,
  onRetryAI,
  images,
  suggestions,
  activeImageIndex,
  onSelectImageIndex,
  onOpenLightbox,
  onAnnotateImage,
  isAnnotateMode,
  annotateViewMode,
  onToggleAnnotateMode,
  existingChapters,
  defaultChapter,
  onChapterChange,
  onSaveInlineCard,
  isLoadingImages,
  imagesError,
  onNewSearch,
  onSwitchToPhotos,
}) => {
  const [zoom, setZoom] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const filmstripRef = useRef<HTMLDivElement>(null);
  const viewStageRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const currentImage = images[activeImageIndex] || null;
  const googleImagesUrl = `https://www.google.com/search?udm=2&tbm=isch&q=${encodeURIComponent(query)}`;

  useEffect(() => {
    setZoom(1);
    if (filmstripRef.current && currentImage) {
      const activeEl = filmstripRef.current.children[activeImageIndex] as HTMLElement | undefined;
      activeEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeImageIndex, currentImage]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (images.length < 2) return;
      if (e.key === 'ArrowRight') {
        onSelectImageIndex((activeImageIndex + 1) % images.length);
      } else if (e.key === 'ArrowLeft') {
        onSelectImageIndex((activeImageIndex - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeImageIndex, images.length, onSelectImageIndex]);

  // Mouse-wheel zoom on normal photo view as well so zooming feels identical everywhere
  useEffect(() => {
    if (isAnnotateMode) return;
    const stage = viewStageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      if (e.shiftKey && zoomRef.current > 1) return;
      e.preventDefault();
      const next = computeWheelZoom(zoomRef.current, e.deltaY);
      setZoom(next);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [isAnnotateMode, currentImage?.id]);

  const handleToggleAudio = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !aiData) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const parts = [
      aiData.title,
      aiData.summary,
      ...(aiData.keyPoints || []).map((k) => `${k.label}: ${k.detail}`),
    ];
    const utterance = new SpeechSynthesisUtterance(parts.join('. '));
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  return (
    <div className="w-full px-3 sm:px-5 py-3 flex flex-col lg:h-[calc(100vh-118px)] lg:max-h-[calc(100vh-118px)] lg:overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,42%)_1fr] lg:grid-rows-[minmax(0,1fr)] gap-4 flex-1 min-h-0 h-full">
        {/* LEFT PANE: FULL-HEIGHT AI OVERVIEW */}
        <section
          aria-label="AI Overview"
          className="rounded-2xl bg-[#14161B] border border-white/[0.08] p-5 sm:p-6 flex flex-col gap-5 lg:h-full lg:overflow-y-auto min-h-0"
        >
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.07] shrink-0">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#858C9B] mb-1">AI Explanation</p>
              <h2 className="text-xl font-semibold text-[#F4F5F7] leading-snug break-words">
                {aiData?.title || query}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {aiData && (
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  aria-label={isSpeaking ? 'Stop reading overview aloud' : 'Read overview aloud'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    isSpeaking
                      ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                      : 'bg-[#1B1E25] border-white/[0.08] text-[#C8CDD8] hover:text-white hover:bg-[#222630]'
                  }`}
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onRetryAI}
                disabled={isLoadingAI}
                aria-label="Refresh overview"
                className="p-2 rounded-lg bg-[#1B1E25] border border-white/[0.08] text-[#9BA1AE] hover:text-white hover:bg-[#222630] transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAI ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {isLoadingAI ? (
            <div className="space-y-4" aria-busy="true">
              <p className="text-xs text-[#93C5FD]">Generating AI explanation…</p>
              <div className="space-y-2.5">
                <div className="h-4 rounded yt-shimmer w-full" />
                <div className="h-4 rounded yt-shimmer w-11/12" />
                <div className="h-4 rounded yt-shimmer w-4/5" />
              </div>
              <div className="pt-4 space-y-3 border-t border-white/[0.06]">
                <div className="h-3.5 rounded yt-shimmer w-1/3" />
                <div className="h-3.5 rounded yt-shimmer w-full" />
                <div className="h-3.5 rounded yt-shimmer w-2/5" />
                <div className="h-3.5 rounded yt-shimmer w-5/6" />
              </div>
              <div className="pt-4 space-y-2 border-t border-white/[0.06]">
                <div className="h-9 rounded-lg yt-shimmer w-full" />
                <div className="h-9 rounded-lg yt-shimmer w-4/5" />
              </div>
            </div>
          ) : aiError ? (
            <div className="py-6 space-y-3">
              <p className="text-sm text-rose-300">{aiError}</p>
              <button
                type="button"
                onClick={onRetryAI}
                className="px-3.5 py-2 rounded-lg bg-[#1B1E25] hover:bg-[#232732] border border-white/[0.1] text-xs font-medium text-white transition-colors cursor-pointer"
              >
                Retry overview
              </button>
            </div>
          ) : aiData ? (
            <div className="space-y-5 flex-1">
              <p className="text-[15px] leading-relaxed text-[#E6E9F0]">{aiData.summary}</p>

              {aiData.keyPoints && aiData.keyPoints.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-white/[0.07]">
                  <h3 className="text-xs font-semibold text-[#9BA1AE]">Key Points</h3>
                  <ul className="space-y-3.5">
                    {aiData.keyPoints.map((pt, idx) => (
                      <li key={idx} className="space-y-1">
                        <div className="text-sm font-medium text-[#F4F5F7]">{pt.label}</div>
                        <p className="text-[13.5px] text-[#AEB4C1] leading-relaxed">{pt.detail}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {aiData.quickFacts && aiData.quickFacts.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-white/[0.07]">
                  <h3 className="text-xs font-semibold text-[#9BA1AE]">Key Facts &amp; Formulas</h3>
                  <div className="space-y-2 font-mono text-xs text-[#D5DAE4]">
                    {aiData.quickFacts.map((fact, idx) => (
                      <div key={idx} className="px-3.5 py-2.5 rounded-lg bg-[#0E1015] border border-white/[0.06]">
                        {fact}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {aiData.sources && aiData.sources.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-white/[0.07]">
                  <h3 className="text-xs font-semibold text-[#9BA1AE]">References</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    {aiData.sources.slice(0, 4).map((src, idx) => (
                      <a
                        key={idx}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#93C5FD] hover:underline"
                      >
                        <span className="truncate max-w-[200px]">{src.title || src.domain}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {aiData.relatedQueries && aiData.relatedQueries.length > 0 && (
                <div className="space-y-2.5 pt-4 border-t border-white/[0.07]">
                  <h3 className="text-xs font-semibold text-[#9BA1AE]">Explore Next</h3>
                  <div className="flex flex-wrap gap-2">
                    {aiData.relatedQueries.map((rel, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onNewSearch(rel)}
                        className="px-3 py-1.5 rounded-lg bg-[#1B1E25] hover:bg-[#242833] border border-white/[0.08] text-xs text-[#D5DAE4] hover:text-white transition-colors text-left cursor-pointer"
                      >
                        {rel}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>

        {/* RIGHT PANE: FULL-HEIGHT PHOTO STAGE + INLINE ANNOTATE TOGGLE */}
        <section
          aria-label="Photos"
          className="rounded-2xl bg-[#14161B] border border-white/[0.08] overflow-hidden flex flex-col lg:h-full min-h-[520px] lg:min-h-0"
        >
          {/* Compact Stage Header */}
          <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0 flex items-center gap-3">
              <span className="text-xs font-mono tabular-nums text-[#9BA1AE] shrink-0">
                {images.length > 0 ? `${activeImageIndex + 1} / ${images.length}` : '0 / 0'}
              </span>
              <div className="min-w-0">
                <h3
                  className="text-sm font-medium text-[#F4F5F7] truncate"
                  title={currentImage?.cleanTitle || query}
                >
                  {currentImage?.cleanTitle || (isLoadingImages ? 'Finding matching photos…' : query)}
                </h3>
                {currentImage && (
                  <p className="text-xs text-[#858C9B] truncate">
                    {currentImage.source || 'web'}
                    {currentImage.width > 0 && currentImage.height > 0 && (
                      <>
                        {' · '}
                        <span className="font-mono tabular-nums">
                          {currentImage.width}×{currentImage.height}
                        </span>
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {currentImage && (
                <>
                  {/* Always live in both view & inline annotate mode — click % to reset */}
                  <div className="hidden sm:flex items-center rounded-lg bg-[#0E1015] border border-white/[0.08] p-0.5">
                    <button
                      type="button"
                      disabled={zoom <= MIN_ANNOTATION_ZOOM}
                      onClick={() => setZoom((z) => clampAnnotationZoom(z - ANNOTATION_ZOOM_STEP))}
                      aria-label="Zoom out"
                      title="Zoom out"
                      className="p-1.5 text-[#9BA1AE] hover:text-white disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoom(1)}
                      aria-label="Reset zoom to 100%"
                      title="Click to reset zoom (or scroll mouse wheel on image)"
                      className="text-[11px] font-mono tabular-nums text-[#C8CDD8] hover:text-white px-1.5 min-w-[40px] text-center cursor-pointer"
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      disabled={zoom >= MAX_ANNOTATION_ZOOM}
                      onClick={() => setZoom((z) => clampAnnotationZoom(z + ANNOTATION_ZOOM_STEP))}
                      aria-label="Zoom in"
                      title="Zoom in"
                      className="p-1.5 text-[#9BA1AE] hover:text-white disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <a
                    href={currentImage.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open photo source page"
                    title="Open photo source page"
                    className="p-2 rounded-lg bg-[#1B1E25] border border-white/[0.08] text-[#9BA1AE] hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </>
              )}

              {images.length > 0 && (
                <button
                  type="button"
                  onClick={onSwitchToPhotos}
                  aria-label="View all photos in grid"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1B1E25] hover:bg-[#242833] border border-white/[0.08] text-xs font-medium text-[#D5DAE4] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Grid2X2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
              )}

              {/* Fixed-Anchor Annotate Toggle + Compact Small Full-Screen Annotate Button beside it (0px shift!) */}
              {currentImage && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isAnnotateMode}
                    aria-label="Toggle inline annotation mode"
                    title={
                      annotateViewMode === 'fullscreen'
                        ? 'Open full-screen annotation studio'
                        : 'Toggle inline annotation mode'
                    }
                    onClick={onToggleAnnotateMode}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isAnnotateMode
                        ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                        : 'bg-[#1B1E25] border-white/[0.1] text-[#D5DAE4] hover:text-white hover:bg-[#242833]'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Annotate</span>
                    <span
                      aria-hidden="true"
                      className={`inline-flex items-center w-7 h-4 rounded-full p-0.5 transition-colors ${
                        isAnnotateMode ? 'bg-white/30' : 'bg-white/15'
                      }`}
                    >
                      <span
                        className={`w-3 h-3 rounded-full bg-white transition-transform duration-150 ${
                          isAnnotateMode ? 'translate-x-3' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAnnotateImage(currentImage)}
                    aria-label="Full screen annotate"
                    title="Full screen annotate"
                    className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-[#1B1E25] hover:bg-[#262B38] border border-white/[0.1] text-[#AEB4C1] hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Inline Annotation Mode OR Standard View Mode */}
          {isAnnotateMode && currentImage && !isLoadingImages ? (
            <InlinePhotoAnnotator
              image={currentImage}
              query={query}
              zoom={zoom}
              onZoomChange={setZoom}
              existingChapters={existingChapters}
              defaultChapter={defaultChapter}
              onChapterChange={onChapterChange}
              onSaveCard={onSaveInlineCard}
            />
          ) : (
            <>
              {/* Query-specific Refinement Strip (matches inline toolbar height for zero vertical jump) */}
              {suggestions.length > 0 && !isLoadingImages && (
                <div className="min-h-[44px] px-4 py-1.5 border-b border-white/[0.06] bg-[#101217] flex items-center gap-2 overflow-x-auto shrink-0">
                  <span className="text-xs text-[#7E8594] shrink-0">Refine:</span>
                  {suggestions.map((chip) => {
                    const nextQuery = chip.toLowerCase().includes(query.toLowerCase())
                      ? chip
                      : `${query} ${chip}`;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => onNewSearch(nextQuery)}
                        className="px-2.5 py-1 rounded-md bg-[#1B1E25] hover:bg-[#252934] border border-white/[0.07] text-xs text-[#D1D5DF] hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Main Photo Canvas: Fills all available vertical + horizontal space */}
              <div
                ref={viewStageRef}
                className="relative flex-1 min-h-0 bg-[#111318] flex items-center justify-center p-3 sm:p-5 overflow-hidden select-none"
              >
                {isLoadingImages ? (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3">
                    <div className="w-4/5 h-4/5 rounded-xl yt-shimmer" />
                    <span className="text-xs text-[#8E95A5]">Loading matching diagrams…</span>
                  </div>
                ) : imagesError ? (
                  <div className="text-center space-y-3 p-6">
                    <p className="text-sm text-rose-300">{imagesError}</p>
                    <button
                      type="button"
                      onClick={() => onNewSearch(query)}
                      className="px-4 py-2 rounded-lg bg-[#3B82F6] text-white text-xs font-medium cursor-pointer"
                    >
                      Retry photo search
                    </button>
                  </div>
                ) : currentImage ? (
                  <div
                    className={`w-full h-full min-h-0 flex ${
                      zoom > 1 ? 'overflow-auto items-start justify-start' : 'overflow-hidden items-center justify-center'
                    }`}
                  >
                    <SmartImage
                      src={currentImage.url}
                      thumbnailSrc={currentImage.thumbnailUrl}
                      alt={currentImage.cleanTitle}
                      loading="eager"
                      style={
                        zoom > 1
                          ? { width: `${Math.round(zoom * 100)}%`, height: `${Math.round(zoom * 100)}%`, maxWidth: 'none', maxHeight: 'none' }
                          : undefined
                      }
                      className={`${
                        zoom > 1 ? 'm-auto object-contain' : 'w-full h-full object-contain'
                      } rounded-lg cursor-zoom-in`}
                      onClick={onOpenLightbox}
                    />
                  </div>
                ) : (
                  <div className="text-center space-y-2.5 p-6">
                    <ImageIcon className="w-8 h-8 text-[#5E6573] mx-auto" />
                    <p className="text-sm text-[#9BA1AE]">No photos found for “{query}”.</p>
                    <a
                      href={googleImagesUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#60A5FA] hover:underline"
                    >
                      <span>Open on Google Images</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectImageIndex((activeImageIndex - 1 + images.length) % images.length)}
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-black/90 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectImageIndex((activeImageIndex + 1) % images.length)}
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-black/90 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {/* Pinned Bottom Thumbnail Filmstrip (always accessible, even while annotating!) */}
          {images.length > 0 && (
            <div className="px-4 py-2.5 bg-[#101217] border-t border-white/[0.07] shrink-0">
              <div ref={filmstripRef} className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {images.map((img, idx) => {
                  const isActive = idx === activeImageIndex;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => onSelectImageIndex(idx)}
                      aria-label={`View photo ${idx + 1}: ${img.cleanTitle}`}
                      aria-pressed={isActive}
                      className={`relative shrink-0 w-18 h-12 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        isActive
                          ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/40 opacity-100'
                          : 'border-white/[0.08] opacity-60 hover:opacity-100 hover:border-white/25'
                      }`}
                    >
                      <SmartImage
                        src={img.url}
                        thumbnailSrc={img.thumbnailUrl}
                        alt={img.cleanTitle}
                        preferThumbnail
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
