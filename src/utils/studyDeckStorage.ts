import { jsPDF } from 'jspdf';
import { fitImageInBox } from './shortcutUtils';

export interface SavedStudyCard {
  id: string;
  chapter: string;
  title: string;
  query: string;
  source?: string;
  sourceUrl?: string;
  originalImageUrl: string;
  annotatedDataUrl: string;
  note: string;
  createdAt: number;
  order: number;
}

const DB_NAME = 'vocalsearch_study_deck_db';
const DB_VERSION = 1;
const STORE_NAME = 'study_cards';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open study database'));
  });
}

export async function loadAllStudyCards(): Promise<SavedStudyCard[]> {
  try {
    const db = await openDB();
    return await new Promise<SavedStudyCard[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as SavedStudyCard[]) || [];
        rows.sort((a, b) => (a.order ?? a.createdAt) - (b.order ?? b.createdAt));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveStudyCard(card: SavedStudyCard): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(card);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteStudyCard(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveStudyCardsBatch(cards: SavedStudyCard[]): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const card of cards) {
      store.put(card);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 1200, height: img.naturalHeight || 800 });
    img.onerror = () => resolve({ width: 1200, height: 800 });
    img.src = dataUrl;
  });
}

/**
 * Generates and downloads a clean multi-page A4 Chapter Study PDF from saved annotated cards.
 */
export async function exportChapterToPdf(
  chapterTitle: string,
  cards: SavedStudyCard[]
): Promise<string> {
  if (cards.length === 0) {
    throw new Error('No saved images to export.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 16;
  const contentW = pageW - margin * 2;
  const dateStr = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  for (let i = 0; i < cards.length; i++) {
    if (i > 0) doc.addPage();
    const card = cards[i];

    // Top Header Bar
    doc.setFillColor(18, 22, 31);
    doc.rect(0, 0, pageW, 24, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(chapterTitle || 'Study Notes', margin, 11.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(175, 185, 200);
    doc.text(`VocalSearch Study Deck  ·  ${dateStr}`, margin, 18);
    doc.text(`Page ${i + 1} of ${cards.length}`, pageW - margin, 14.5, { align: 'right' });

    // Card Title & Topic
    let cursorY = 34;
    doc.setTextColor(20, 24, 33);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    const titleLines = doc.splitTextToSize(`${i + 1}. ${card.title || card.query}`, contentW);
    doc.text(titleLines, margin, cursorY);
    cursorY += titleLines.length * 6.2 + 1;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 110, 125);
    const metaLine = [card.chapter, card.source].filter(Boolean).join('  ·  ');
    if (metaLine) {
      doc.text(metaLine, margin, cursorY);
      cursorY += 6;
    }

    // Reserve space for notes at bottom
    const hasNote = Boolean(card.note && card.note.trim());
    const noteReserve = hasNote ? 52 : 14;
    const imgBoxY = cursorY + 2;
    const imgBoxH = Math.max(95, pageH - imgBoxY - noteReserve - 12);

    // Subtle light frame behind image
    doc.setFillColor(246, 247, 250);
    doc.setDrawColor(225, 229, 236);
    doc.roundedRect(margin, imgBoxY, contentW, imgBoxH, 2.5, 2.5, 'FD');

    const { width: imgW, height: imgH } = await getImageDimensions(card.annotatedDataUrl);
    const fitted = fitImageInBox(imgW, imgH, contentW - 6, imgBoxH - 6);
    const imgFormat = card.annotatedDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';

    doc.addImage(
      card.annotatedDataUrl,
      imgFormat,
      margin + 3 + fitted.offsetX,
      imgBoxY + 3 + fitted.offsetY,
      fitted.width,
      fitted.height,
      undefined,
      'FAST'
    );

    // Study Notes block below image
    if (hasNote) {
      const noteY = imgBoxY + imgBoxH + 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(40, 50, 68);
      doc.text('Study Notes', margin, noteY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(55, 65, 81);
      const wrappedNotes = doc.splitTextToSize(card.note.trim(), contentW);
      doc.text(wrappedNotes.slice(0, 8), margin, noteY + 6);
    }

    // Quiet Footer
    doc.setFontSize(8);
    doc.setTextColor(148, 156, 170);
    doc.text(`Search topic: ${card.query}`, margin, pageH - 8);
  }

  const safeFileName =
    (chapterTitle || 'study-chapter')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'study-chapter';
  const fileName = `${safeFileName}-notes.pdf`;

  doc.save(fileName);
  return fileName;
}
