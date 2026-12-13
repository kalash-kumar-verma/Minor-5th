import React from 'react';
import { ExternalLink, Play, Film } from 'lucide-react';
import { VideoSearchResult } from '../services/imageSearchService';
import { SmartImage } from './SmartImage';

interface VideoResultsViewProps {
  query: string;
  videos: VideoSearchResult[];
  isLoading: boolean;
  error?: string | null;
  onRetry: () => void;
}

export const VideoResultsView: React.FC<VideoResultsViewProps> = ({
  query,
  videos,
  isLoading,
  error,
  onRetry,
}) => {
  const googleVideosUrl = `https://www.google.com/search?tbm=vid&q=${encodeURIComponent(query)}`;

  return (
    <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center justify-between gap-3 text-xs text-[#9BA1AE]">
        <span>
          {isLoading ? 'Searching videos…' : `${videos.length} videos for “${query}”`}
        </span>
        <a
          href={googleVideosUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[#9BA1AE] hover:text-[#F4F5F7] transition-colors whitespace-nowrap"
        >
          <span>Open on Google Videos</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#14161B] border border-white/[0.06] overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-white/[0.04]" />
              <div className="p-3.5 space-y-2">
                <div className="h-4 bg-white/[0.07] rounded w-4/5" />
                <div className="h-3 bg-white/[0.04] rounded w-2/5" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="py-14 text-center space-y-3 rounded-xl bg-[#14161B] border border-white/[0.08]">
          <p className="text-sm text-rose-300">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : videos.length === 0 ? (
        <div className="py-14 text-center space-y-3 rounded-xl bg-[#14161B] border border-white/[0.08]">
          <Film className="w-8 h-8 text-[#636A79] mx-auto" />
          <p className="text-sm text-[#9BA1AE]">No videos found for “{query}”.</p>
          <a
            href={googleVideosUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-[#60A5FA] hover:underline"
          >
            <span>Search on Google Videos</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.map((vid) => (
            <a
              key={vid.id}
              href={vid.url}
              target="_blank"
              rel="noreferrer"
              className="group rounded-xl bg-[#14161B] border border-white/[0.07] hover:border-white/[0.2] overflow-hidden transition-colors flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <div className="relative aspect-video w-full bg-[#0E1015] overflow-hidden">
                <SmartImage
                  src={vid.thumbnailUrl}
                  alt={vid.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-center justify-center">
                  <div className="w-11 h-11 rounded-full bg-black/70 border border-white/20 flex items-center justify-center text-white group-hover:bg-[#3B82F6] group-hover:border-[#3B82F6] transition-colors">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                </div>
                {vid.duration && (
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-[11px] font-mono tabular-nums text-white">
                    {vid.duration}
                  </span>
                )}
              </div>
              <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                <h3 className="text-sm font-medium text-[#ECEEF2] line-clamp-2 group-hover:text-white leading-snug">
                  {vid.title}
                </h3>
                <div className="flex items-center gap-2 text-xs text-[#858C9B]">
                  <span className="truncate">{vid.channel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{vid.source}</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
