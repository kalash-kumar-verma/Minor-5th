import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Download,
  FileDown,
  Loader2,
  Pencil,
  Trash2,
} from 'lucide-react';
import { SavedStudyCard, exportChapterToPdf } from '../utils/studyDeckStorage';

interface StudyDeckViewProps {
  cards: SavedStudyCard[];
  onEditCard: (card: SavedStudyCard) => void;
  onDeleteCard: (id: string) => void;
  onMoveCard: (id: string, direction: 'prev' | 'next') => void;
  onClearChapter: (chapter: string | null) => void;
  onGoToSearch: () => void;
}

export const StudyDeckView: React.FC<StudyDeckViewProps> = ({
  cards,
  onEditCard,
  onDeleteCard,
  onMoveCard,
  onClearChapter,
  onGoToSearch,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<string>('ALL');
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const chapters = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of cards) {
      const ch = card.chapter || 'Chapter 1';
      counts.set(ch, (counts.get(ch) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [cards]);

  const activeChapter =
    selectedChapter === 'ALL' || chapters.some((c) => c.name === selectedChapter)
      ? selectedChapter
      : 'ALL';

  const visibleCards = useMemo(() => {
    if (activeChapter === 'ALL') return cards;
    return cards.filter((c) => (c.chapter || 'Chapter 1') === activeChapter);
  }, [cards, activeChapter]);

  const handleExportPdf = async () => {
    if (visibleCards.length === 0) return;
    setIsExporting(true);
    setExportMessage(null);
    try {
      const title =
        activeChapter === 'ALL'
          ? chapters.length === 1
            ? chapters[0].name
            : 'Complete Study Deck'
          : activeChapter;
      const fileName = await exportChapterToPdf(title, visibleCards);
      setExportMessage(`Downloaded ${fileName}`);
      setTimeout(() => setExportMessage(null), 4000);
    } catch (err) {
      console.error('PDF export error:', err);
      setExportMessage('Failed to create PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadSinglePng = (card: SavedStudyCard) => {
    const link = document.createElement('a');
    link.download = `${(card.title || 'study-diagram').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`;
    link.href = card.annotatedDataUrl;
    link.click();
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
      {/* Header & PDF Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-xl font-semibold text-white">Study Deck</h1>
          <p className="text-xs text-[#9BA1AE] mt-1">
            Annotated diagrams saved locally in browser memory · Reorder pages and export as a chapter PDF.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {exportMessage && (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              {exportMessage}
            </span>
          )}

          {visibleCards.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => onClearChapter(activeChapter === 'ALL' ? null : activeChapter)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#16181F] hover:bg-rose-500/15 border border-white/[0.08] hover:border-rose-400/30 text-xs font-medium text-[#C8CDD8] hover:text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{activeChapter === 'ALL' ? 'Clear All' : 'Clear Chapter'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExporting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileDown className="w-4 h-4" />
                )}
                <span>
                  {isExporting
                    ? 'Creating PDF…'
                    : `Export PDF (${visibleCards.length} ${visibleCards.length === 1 ? 'page' : 'pages'})`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Chapter Filter Strip */}
      {chapters.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedChapter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              activeChapter === 'ALL'
                ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                : 'bg-[#14161B] border-white/[0.08] text-[#B4BAC6] hover:text-white'
            }`}
          >
            All Chapters ({cards.length})
          </button>
          {chapters.map((ch) => (
            <button
              key={ch.name}
              type="button"
              onClick={() => setSelectedChapter(ch.name)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                activeChapter === ch.name
                  ? 'bg-[#3B82F6] border-[#3B82F6] text-white'
                  : 'bg-[#14161B] border-white/[0.08] text-[#B4BAC6] hover:text-white'
              }`}
            >
              {ch.name} ({ch.count})
            </button>
          ))}
        </div>
      )}

      {/* Empty State or Cards Grid */}
      {visibleCards.length === 0 ? (
        <div className="py-20 px-6 text-center rounded-2xl bg-[#14161B] border border-white/[0.08] max-w-lg mx-auto space-y-4">
          <BookOpen className="w-9 h-9 text-[#6D7483] mx-auto" />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-white">No saved chapter diagrams yet</h2>
            <p className="text-sm text-[#9BA1AE] leading-relaxed">
              Search any topic, click <strong className="text-white font-medium">Annotate</strong> on an image you like, draw or add notes, and save it here to build your chapter PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSearch}
            className="px-4 py-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-medium text-white transition-colors cursor-pointer"
          >
            Search diagrams
          </button>
        </div>
      ) : (
        <div
          data-testid="study-deck-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {visibleCards.map((card, idx) => (
            <article
              key={card.id}
              className="rounded-xl bg-[#14161B] border border-white/[0.08] overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => onEditCard(card)}
                className="relative aspect-[4/3] w-full bg-[#0B0C0F] overflow-hidden group cursor-pointer text-left"
                aria-label={`Edit annotations for ${card.title}`}
              >
                <img
                  src={card.annotatedDataUrl}
                  alt={card.title}
                  className="w-full h-full object-contain group-hover:scale-[1.02] transition-transform duration-200"
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/75 text-[11px] font-mono tabular-nums text-white">
                  Page {idx + 1}
                </span>
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="text-xs text-[#858C9B] truncate">{card.chapter}</div>
                  <h3 className="text-sm font-semibold text-white line-clamp-1" title={card.title}>
                    {card.title}
                  </h3>
                  {card.note && (
                    <p className="text-xs text-[#B4BAC6] leading-relaxed line-clamp-3">
                      {card.note}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onMoveCard(card.id, 'prev')}
                      disabled={idx === 0}
                      aria-label={`Move ${card.title} earlier`}
                      className="p-1.5 rounded-md bg-[#1B1E25] hover:bg-[#242833] text-[#C8CDD8] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveCard(card.id, 'next')}
                      disabled={idx === visibleCards.length - 1}
                      aria-label={`Move ${card.title} later`}
                      className="p-1.5 rounded-md bg-[#1B1E25] hover:bg-[#242833] text-[#C8CDD8] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditCard(card)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1B1E25] hover:bg-[#242833] text-xs font-medium text-[#E2E5EC] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSinglePng(card)}
                      aria-label={`Download ${card.title}`}
                      className="p-1.5 rounded-md bg-[#1B1E25] hover:bg-[#242833] text-[#C8CDD8] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCard(card.id)}
                      aria-label={`Delete ${card.title}`}
                      className="p-1.5 rounded-md bg-[#1B1E25] hover:bg-rose-500/20 text-[#C8CDD8] hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
