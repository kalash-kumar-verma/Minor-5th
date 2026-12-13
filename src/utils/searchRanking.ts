export interface RawImageCandidate {
  id?: string;
  title?: string;
  url?: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  mime?: string;
  sourceUrl?: string;
  source?: string;
  engineRank?: number;
}

export interface RankedImageResult {
  id: string;
  title: string;
  cleanTitle: string;
  url: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  mime: string;
  sourceUrl: string;
  source: string;
  relevanceScore: number;
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'and', 'or', 'with',
  'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'about', 'into',
  'photo', 'photos', 'picture', 'pictures', 'image', 'images', 'pic', 'pics',
]);

const LOW_QUALITY_DOMAINS = [
  'shutterstock.com',
  'istockphoto.com',
  'gettyimages.com',
  'alamy.com',
  '123rf.com',
  'dreamstime.com',
  'depositphotos.com',
];

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

export function cleanText(raw: string, fallback = ''): string {
  if (!raw) return fallback;
  const cleaned = decodeHtmlEntities(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

export function normalizeQuery(raw: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/[.?!,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractDomain(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return 'web';
  }
}

export function tokenizeQuery(query: string): string[] {
  const normalized = normalizeQuery(query).toLowerCase();
  const rawTokens = normalized.split(/[^a-z0-9\u0900-\u097f]+/).filter((t) => t.length >= 2);
  const meaningful = rawTokens.filter((t) => !STOP_WORDS.has(t));
  return meaningful.length > 0 ? meaningful : rawTokens;
}

export function isValidImageUrl(urlStr: string): boolean {
  if (!urlStr || typeof urlStr !== 'string') return false;
  const trimmed = urlStr.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;
  // Reject obvious non-image pages or data/svg icon spam
  if (/\.(html?|php|pdf|mp4|webm|mp3)(\?|$)/i.test(trimmed)) return false;
  return true;
}

export function scoreImageRelevance(query: string, item: RawImageCandidate): number {
  const tokens = tokenizeQuery(query);
  const queryLower = normalizeQuery(query).toLowerCase();
  const titleLower = cleanText(item.title || '').toLowerCase();
  const urlLower = (item.url || '').toLowerCase();
  const domain = extractDomain(item.sourceUrl || item.url || '').toLowerCase();

  let score = 0;

  // Base score from search engine position (Bing/Openverse order is already highly relevant)
  const rank = typeof item.engineRank === 'number' ? item.engineRank : 25;
  score += Math.max(0, 40 - rank * 1.1);

  // Exact phrase match in title
  if (queryLower.length >= 3 && titleLower.includes(queryLower)) {
    score += 24;
  }

  // Token coverage in title and URL
  if (tokens.length > 0) {
    let matchedInTitle = 0;
    let matchedInUrl = 0;
    for (const token of tokens) {
      if (titleLower.includes(token)) matchedInTitle += 1;
      if (urlLower.includes(token)) matchedInUrl += 1;
    }
    const titleRatio = matchedInTitle / tokens.length;
    const urlRatio = matchedInUrl / tokens.length;
    score += titleRatio * 30;
    score += urlRatio * 12;

    // Penalize results that have zero token match in both title and URL when query has meaningful words
    if (matchedInTitle === 0 && matchedInUrl === 0 && titleLower.length > 0) {
      score -= 18;
    }
  }

  // Resolution quality bonus
  const w = item.width || 0;
  const h = item.height || 0;
  if (w >= 600 && h >= 400) score += 8;
  else if (w > 0 && (w < 180 || h < 140)) score -= 25;

  // Aspect ratio sanity (avoid extreme thin banners or tall skyscrapers)
  if (w > 0 && h > 0) {
    const ratio = w / h;
    if (ratio > 3.5 || ratio < 0.28) score -= 12;
  }

  // Prefer clean unwatermarked sources over heavy stock preview watermarks
  if (LOW_QUALITY_DOMAINS.some((d) => domain.includes(d))) {
    score -= 10;
  }

  return Math.round(score * 10) / 10;
}

export function rankAndFilterImages(
  query: string,
  candidates: RawImageCandidate[],
  limit = 24
): RankedImageResult[] {
  const seenUrls = new Set<string>();
  const seenThumbs = new Set<string>();
  const scored: RankedImageResult[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const raw = candidates[i];
    const url = decodeHtmlEntities(raw.url || '').trim();
    const thumb = decodeHtmlEntities(raw.thumbnailUrl || url).trim();
    if (!isValidImageUrl(url) && !isValidImageUrl(thumb)) continue;

    const effectiveUrl = isValidImageUrl(url) ? url : thumb;
    const effectiveThumb = isValidImageUrl(thumb) ? thumb : effectiveUrl;

    const urlKey = effectiveUrl.split('#')[0].toLowerCase();
    if (seenUrls.has(urlKey)) continue;
    seenUrls.add(urlKey);

    const thumbKey = effectiveThumb.split('#')[0].toLowerCase();
    if (effectiveThumb !== effectiveUrl && seenThumbs.has(thumbKey)) continue;
    seenThumbs.add(thumbKey);

    const width = typeof raw.width === 'number' && raw.width > 0 ? raw.width : 0;
    const height = typeof raw.height === 'number' && raw.height > 0 ? raw.height : 0;

    // Filter out tiny icons only when real dimensions are known
    if ((width > 0 && width < 150) || (height > 0 && height < 120)) continue;

    const title = cleanText(raw.title || '', normalizeQuery(query) || 'Image result');
    const sourceUrl = decodeHtmlEntities(raw.sourceUrl || effectiveUrl).trim();
    const source = raw.source ? raw.source.replace(/^www\./i, '') : extractDomain(sourceUrl);

    const relevanceScore = scoreImageRelevance(query, {
      ...raw,
      title,
      url: effectiveUrl,
      sourceUrl,
      width,
      height,
      engineRank: typeof raw.engineRank === 'number' ? raw.engineRank : i,
    });

    const mime =
      raw.mime ||
      (effectiveUrl.match(/\.png(\?|$)/i)
        ? 'image/png'
        : effectiveUrl.match(/\.webp(\?|$)/i)
        ? 'image/webp'
        : 'image/jpeg');

    scored.push({
      id: raw.id || `img-${i}-${Math.abs(hashString(effectiveUrl))}`,
      title,
      cleanTitle: title,
      url: effectiveUrl,
      thumbnailUrl: effectiveThumb,
      width,
      height,
      mime,
      sourceUrl,
      source,
      relevanceScore,
    });
  }

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  return scored.slice(0, limit);
}

const COMMERCIAL_NOISE_RE = /\b(price|for sale|near me|singapore|kerala|olx|amazon|flipkart|buy online)\b/i;

export function filterSuggestions(query: string, rawSuggestions: string[], limit = 8): string[] {
  const qNorm = normalizeQuery(query).toLowerCase();
  if (!qNorm || !Array.isArray(rawSuggestions)) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of rawSuggestions) {
    const cleaned = cleanText(item);
    if (!cleaned || cleaned.length < 2 || cleaned.length > 48) continue;

    let label = cleaned;
    if (cleaned.toLowerCase().startsWith(qNorm)) {
      const remainder = cleaned.slice(qNorm.length).trim();
      if (remainder.length >= 2) {
        label = remainder.charAt(0).toUpperCase() + remainder.slice(1);
      } else {
        continue;
      }
    }

    if (COMMERCIAL_NOISE_RE.test(label) && !COMMERCIAL_NOISE_RE.test(qNorm)) continue;

    const key = label.toLowerCase();
    if (key === qNorm || seen.has(key)) continue;
    seen.add(key);
    result.push(label);
    if (result.length >= limit) break;
  }

  return result;
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
