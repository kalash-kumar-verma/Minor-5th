import React from 'react';
import { 
  GripHorizontal, 
  Image as ImageIcon, 
  Maximize2, 
  ExternalLink, 
  Sparkles, 
  Search, 
  Loader2,
  Globe
} from 'lucide-react';
import { VisualResult } from '../services/imageSearchService';

interface VisualExplorerWindowProps {
  images: VisualResult[];
  isLoading: boolean;
  searchQuery: string;
  onSelectImage: (index: number) => void;
  onOpenFullCarousel: () => void;
  onQuickSearch: (query: string) => void;
}

export const VisualExplorerWindow: React.FC<VisualExplorerWindowProps> = ({
  images,
  isLoading,
  searchQuery,
  onSelectImage,
  onOpenFullCarousel,
  onQuickSearch,
}) => {
  const googleImagesUrl = `https://www.google.com/search?udm=2&tbm=isch&q=${encodeURIComponent(
    searchQuery || 'diagrams'
  )}`;

  return (
    <div className="flex flex-col h-full bg-black/40 backdrop-blur-3xl text-white rounded-xl overflow-hidden shadow-2xl">
      {/* Drag Header Bar */}
      <div className="drag-top h-8 bg-white/5 border-b border-white/5 flex items-center justify-between px-3 cursor-move hover:bg-white/10 transition-colors shrink-0">
        <div className="flex items-center min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-white/40 shrink-0" />
          <span className="ml-2 text-[10px] tracking-widest uppercase font-semibold text-white/70 font-mono truncate">
            Visual Deck
          </span>
          {images.length > 0 && (
            <span className="ml-2 text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono">
              {images.length} images
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5" onMouseDown={e => e.stopPropagation()}>
          {images.length > 0 && (
            <button
              onClick={onOpenFullCarousel}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-[9px] font-mono uppercase tracking-wider transition-colors"
              title="Open full-screen sequential carousel"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Full Carousel</span>
            </button>
          )}

          {searchQuery && (
            <a
              href={googleImagesUrl}
              target="vocal_search_tab"
              rel="noreferrer"
              className="p-1 text-white/40 hover:text-amber-400 transition-colors"
              title="Open in Google Images"
            >
              <Globe className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div 
        className="flex-1 p-3 overflow-auto custom-scrollbar flex flex-col"
        onMouseDown={e => e.stopPropagation()}
      >
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
            <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
            <p className="text-[11px] text-white/70 font-mono">
              Retrieving full-resolution visual diagrams...
            </p>
            <p className="text-[9px] text-white/30 font-mono">
              "{searchQuery}"
            </p>
          </div>
        ) : images.length > 0 ? (
          <div className="space-y-3">
            {/* Context bar */}
            <div className="flex items-center justify-between text-[9px] font-mono text-white/40 px-0.5">
              <span>Query: <b className="text-white/80">{searchQuery}</b></span>
              <span>Click any image to expand full-size</span>
            </div>

            {/* Image Grid with aspect preservation */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  onClick={() => onSelectImage(idx)}
                  className="group/card relative bg-white/5 hover:bg-white/10 border border-white/5 hover:border-cyan-500/40 rounded-lg overflow-hidden cursor-pointer transition-all duration-200 flex flex-col hover:shadow-[0_0_20px_rgba(6,182,212,0.15)]"
                >
                  <div className="relative aspect-[4/3] w-full bg-black/40 overflow-hidden">
                    <img
                      src={img.thumbnailUrl}
                      alt={img.cleanTitle}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity flex items-end p-2">
                      <span className="text-[9px] font-mono text-cyan-300 flex items-center gap-1">
                        <Maximize2 className="w-2.5 h-2.5" /> Full Size
                      </span>
                    </div>
                  </div>

                  <div className="p-2 flex flex-col justify-between flex-1">
                    <p className="text-[10px] text-white/90 font-medium line-clamp-1 group-hover/card:text-cyan-300 transition-colors">
                      {img.cleanTitle}
                    </p>
                    <div className="flex items-center justify-between text-[8px] text-white/40 font-mono mt-1">
                      <span className="text-cyan-400/80 font-medium truncate max-w-[100px]" title={img.source || 'Web'}>
                        {img.source || 'Web'}
                      </span>
                      <span>{img.width}×{img.height}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center border border-dashed border-white/5 rounded-lg">
            <ImageIcon className="w-8 h-8 text-white/20 mb-2" />
            <h4 className="text-[11px] font-semibold text-white/70 font-mono mb-1">
              Visual Explorer Standby
            </h4>
            <p className="text-[9px] text-white/40 font-mono max-w-[220px] mb-4">
              Search for any concept, physics law, or topic to inspect full-size diagrams sequentially.
            </p>
            <div className="flex flex-wrap gap-1.5 justify-center max-w-[260px]">
              {[
                "p orbitals chemistry",
                "newtons first law",
                "dna replication",
                "solar system planets"
              ].map(suggest => (
                <button
                  key={suggest}
                  onClick={() => onQuickSearch(suggest)}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 text-[9px] font-mono text-white/60 hover:text-cyan-300 transition-colors"
                >
                  {suggest}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
