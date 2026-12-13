import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Pencil,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { VisualResult } from '../services/imageSearchService';
import { SmartImage } from './SmartImage';

interface ImageLightboxModalProps {
  images: VisualResult[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onIndexChange: (newIndex: number) => void;
  onAnnotateImage?: (image: VisualResult) => void;
  searchQuery?: string;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  images,
  currentIndex,
  isOpen,
  onClose,
  onIndexChange,
  onAnnotateImage,
  searchQuery = '',
}) => {
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const filmstripRef = useRef<HTMLDivElement | null>(null);

  const currentImage = images[currentIndex];

  useEffect(() => {
    setZoom(1);
  }, [currentIndex, isOpen]);

  useEffect(() => {
    if (filmstripRef.current && isOpen) {
      const activeEl = filmstripRef.current.children[currentIndex] as HTMLElement | undefined;
      activeEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [currentIndex, isOpen]);

  const handleNext = useCallback(() => {
    if (images.length === 0) return;
    onIndexChange((currentIndex + 1) % images.length);
  }, [currentIndex, images.length, onIndexChange]);

  const handlePrev = useCallback(() => {
    if (images.length === 0) return;
    onIndexChange((currentIndex - 1 + images.length) % images.length);
  }, [currentIndex, images.length, onIndexChange]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)));
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleNext, handlePrev, onClose]);

  const handleCopyLink = () => {
    if (!currentImage) return;
    navigator.clipboard?.writeText(currentImage.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!isOpen || !currentImage) return null;

  const googleSearchUrl = `https://www.google.com/search?udm=2&tbm=isch&q=${encodeURIComponent(
    searchQuery || currentImage.cleanTitle
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo lightbox viewer"
      className="fixed inset-0 z-50 flex flex-col bg-[#111318]/97 backdrop-blur-md select-none modal-fade-in"
    >
      {/* Header */}
      <div className="h-14 px-4 sm:px-6 border-b border-white/[0.08] flex items-center justify-between gap-4 bg-[#0D0F14] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-mono tabular-nums text-[#9BA1AE] shrink-0">
            {currentIndex + 1} / {images.length}
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate max-w-md" title={currentImage.cleanTitle}>
              {currentImage.cleanTitle}
            </h2>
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
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center bg-[#151820] border border-white/[0.08] rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
              aria-label="Zoom out"
              className="p-1.5 text-[#9BA1AE] hover:text-white rounded cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono tabular-nums text-[#C8CDD8] px-2 min-w-[44px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              aria-label="Zoom in"
              className="p-1.5 text-[#9BA1AE] hover:text-white rounded cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="p-1.5 text-[#60A5FA] hover:text-white rounded cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {onAnnotateImage && (
            <button
              type="button"
              onClick={() => onAnnotateImage(currentImage)}
              aria-label="Annotate and save photo to chapter"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Annotate</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            aria-label="Copy image link"
            className="p-2 rounded-lg bg-[#151820] border border-white/[0.08] text-[#C8CDD8] hover:text-white cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>

          <a
            href={currentImage.sourceUrl || currentImage.url}
            target="_blank"
            rel="noreferrer"
            aria-label="Open original image source"
            className="p-2 rounded-lg bg-[#151820] border border-white/[0.08] text-[#C8CDD8] hover:text-white"
          >
            <ExternalLink className="w-4 h-4" />
          </a>

          <a
            href={googleSearchUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151820] border border-white/[0.08] text-xs font-medium text-[#D5DAE4] hover:text-white whitespace-nowrap"
          >
            <span>Google Images</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo viewer"
            className="p-2 rounded-lg bg-[#1B1E26] hover:bg-rose-500/20 border border-white/[0.1] hover:border-rose-400/40 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden p-4 sm:p-8">
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photo"
              className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/75 hover:bg-black border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/75 hover:bg-black border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        <div className="w-full h-full flex items-center justify-center overflow-auto">
          <SmartImage
            src={currentImage.url}
            thumbnailSrc={currentImage.thumbnailUrl}
            alt={currentImage.cleanTitle}
            loading="eager"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            className="max-w-[86vw] max-h-[74vh] object-contain rounded-lg transition-transform duration-150"
          />
        </div>
      </div>

      {/* Bottom Filmstrip */}
      {images.length > 1 && (
        <div className="px-4 sm:px-6 py-3 bg-[#0D0F14] border-t border-white/[0.08] shrink-0">
          <div ref={filmstripRef} className="flex items-center gap-2 overflow-x-auto pb-1">
            {images.map((img, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => onIndexChange(idx)}
                  aria-label={`Jump to photo ${idx + 1}: ${img.cleanTitle}`}
                  className={`relative shrink-0 h-14 w-20 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                    isActive
                      ? 'border-[#3B82F6] ring-2 ring-[#3B82F6]/40 opacity-100'
                      : 'border-white/[0.08] opacity-55 hover:opacity-100'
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
    </div>
  );
};
