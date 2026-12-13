import React from 'react';
import { ExternalLink, Image as ImageIcon, Pencil } from 'lucide-react';
import { VisualResult } from '../services/imageSearchService';
import { SmartImage } from './SmartImage';

interface PhotoGridViewProps {
  query: string;
  images: VisualResult[];
  suggestions: string[];
  isLoading: boolean;
  error?: string | null;
  onSelectImage: (index: number) => void;
  onAnnotateImage: (image: VisualResult) => void;
  onRefineSearch: (newQuery: string) => void;
}

export const PhotoGridView: React.FC<PhotoGridViewProps> = ({
  query,
  images,
  suggestions,
  isLoading,
  error,
  onSelectImage,
  onAnnotateImage,
  onRefineSearch,
}) => {
  const googleImagesUrl = `https://www.google.com/search?udm=2&tbm=isch&q=${encodeURIComponent(query)}`;

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Header row with count & refinement filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9BA1AE]">
          <div className="flex items-center gap-2">
            <span className="text-[#F4F5F7] font-medium">
              {isLoading ? 'Searching photos…' : `${images.length} photos`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-xs sm:max-w-md">Results for “{query}”</span>
          </div>

          <a
            href={googleImagesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[#9BA1AE] hover:text-[#F4F5F7] transition-colors whitespace-nowrap"
          >
            <span>Open on Google Images</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Query-specific refinement buttons */}
        {suggestions.length > 0 && !isLoading && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {suggestions.map((chip) => {
              const nextQuery = chip.toLowerCase().includes(query.toLowerCase())
                ? chip
                : `${query} ${chip}`;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onRefineSearch(nextQuery)}
                  className="px-3 py-1.5 rounded-lg bg-[#14161B] hover:bg-[#1E212B] border border-white/[0.08] text-xs font-medium text-[#D1D5DF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {chip}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Content states */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#14161B] border border-white/[0.06] overflow-hidden"
            >
              <div className="aspect-[4/3] yt-shimmer" />
              <div className="p-3 space-y-2">
                <div className="h-3.5 yt-shimmer rounded w-4/5" />
                <div className="h-3 yt-shimmer rounded w-2/5" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="py-16 text-center space-y-3 rounded-xl bg-[#14161B] border border-white/[0.08]">
          <p className="text-sm text-rose-300">{error}</p>
          <button
            type="button"
            onClick={() => onRefineSearch(query)}
            className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : images.length === 0 ? (
        <div className="py-16 text-center space-y-3 rounded-xl bg-[#14161B] border border-white/[0.08]">
          <ImageIcon className="w-8 h-8 text-[#636A79] mx-auto" />
          <p className="text-sm text-[#D1D5DF]">No matching photos found for “{query}”.</p>
          <a
            href={googleImagesUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-[#60A5FA] hover:underline"
          >
            <span>Search on Google Images</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      ) : (
        <div
          data-testid="photo-grid"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
        >
          {images.map((img, idx) => (
            <article
              key={img.id}
              className="group rounded-xl bg-[#14161B] border border-white/[0.07] hover:border-white/[0.2] overflow-hidden transition-colors flex flex-col"
            >
              <button
                type="button"
                onClick={() => onSelectImage(idx)}
                className="relative aspect-[4/3] w-full bg-[#0E1015] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                aria-label={`View photo: ${img.cleanTitle}`}
              >
                <SmartImage
                  src={img.url}
                  thumbnailSrc={img.thumbnailUrl}
                  alt={img.cleanTitle}
                  preferThumbnail
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
              </button>
              <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                <p className="text-[13px] font-medium text-[#ECEEF2] line-clamp-1">
                  {img.cleanTitle}
                </p>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#858C9B]">
                  <span className="truncate">{img.source || 'web'}</span>
                  <button
                    type="button"
                    onClick={() => onAnnotateImage(img)}
                    aria-label={`Annotate ${img.cleanTitle}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1E222D] hover:bg-[#3B82F6] text-[#D5DAE4] hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Annotate</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
