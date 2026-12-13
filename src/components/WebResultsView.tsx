import React from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { WebSearchResponse } from '../services/imageSearchService';

interface WebResultsViewProps {
  query: string;
  data: WebSearchResponse | null;
  isLoading: boolean;
  error?: string | null;
  onRetry: () => void;
}

export const WebResultsView: React.FC<WebResultsViewProps> = ({
  query,
  data,
  isLoading,
  error,
  onRetry,
}) => {
  const googleUrl = data?.googleUrl || `https://www.google.com/search?q=${encodeURIComponent(query)}`;

  return (
    <div className="w-full max-w-[860px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex items-center justify-between gap-3 text-xs text-[#9BA1AE]">
        <span>
          {isLoading ? 'Searching web…' : `${data?.results?.length || 0} web results for “${query}”`}
        </span>
        <a
          href={googleUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[#9BA1AE] hover:text-[#F4F5F7] transition-colors whitespace-nowrap"
        >
          <span>Open on Google</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="p-4 rounded-xl bg-[#14161B] border border-white/[0.06] space-y-2.5 animate-pulse"
            >
              <div className="h-3 bg-white/[0.05] rounded w-1/4" />
              <div className="h-4 bg-white/[0.08] rounded w-3/5" />
              <div className="h-3.5 bg-white/[0.05] rounded w-full" />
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
      ) : (
        <>
          {data?.summary && (
            <div className="p-5 rounded-xl bg-[#14161B] border border-white/[0.08] space-y-2">
              <h2 className="text-xs font-semibold text-[#9BA1AE]">Quick Summary</h2>
              <p className="text-[15px] leading-relaxed text-[#E6E8EE]">{data.summary}</p>
            </div>
          )}

          {data && data.results.length > 0 ? (
            <div className="divide-y divide-white/[0.07] border-t border-b border-white/[0.07]">
              {data.results.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block py-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-md"
                >
                  <div className="flex items-center gap-2 text-xs text-[#858C9B] mb-1">
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.domain}</span>
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#93C5FD] group-hover:underline mb-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#B4BAC6] leading-relaxed line-clamp-2">
                    {item.snippet}
                  </p>
                </a>
              ))}
            </div>
          ) : (
            <div className="py-14 text-center space-y-3 rounded-xl bg-[#14161B] border border-white/[0.08]">
              <p className="text-sm text-[#9BA1AE]">No web results found for “{query}”.</p>
              <a
                href={googleUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#60A5FA] hover:underline"
              >
                <span>Search directly on Google</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
};
