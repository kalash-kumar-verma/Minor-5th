export interface VisualResult {
  id: string;
  title: string;
  cleanTitle: string;
  url: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  mime: string;
  sourceUrl: string;
  source?: string;
  relevanceScore?: number;
}

export interface VisualSearchResponse {
  results: VisualResult[];
  suggestions: string[];
  query: string;
  googleImagesUrl?: string;
}

export interface AIOverviewSource {
  title: string;
  url: string;
  domain: string;
}

export interface AIOverviewData {
  title: string;
  summary: string;
  keyPoints: { label: string; detail: string }[];
  quickFacts?: string[];
  relatedQueries?: string[];
  sources?: AIOverviewSource[];
}

export interface WebSearchResult {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

export interface WebSearchResponse {
  query: string;
  summary: string;
  results: WebSearchResult[];
  googleUrl?: string;
}

export interface VideoSearchResult {
  id: string;
  title: string;
  url: string;
  thumbnailUrl: string;
  duration: string;
  channel: string;
  source: string;
}

export function sanitizeSearchTopic(raw: string): string {
  if (!raw) return '';
  return raw.trim().replace(/[.?!,;:]+$/g, '').replace(/\s+/g, ' ').trim();
}

export async function searchVisualImagesWithSuggestions(
  query: string,
  signal?: AbortSignal
): Promise<VisualSearchResponse> {
  const clean = sanitizeSearchTopic(query);
  if (!clean) return { results: [], suggestions: [], query: '' };

  const res = await fetch(`/api/search/images?q=${encodeURIComponent(clean)}`, { signal });
  if (!res.ok) {
    throw new Error(`Image search failed (${res.status})`);
  }

  const data = await res.json();
  return {
    results: Array.isArray(data.results) ? data.results : [],
    suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
    query: data.query || clean,
    googleImagesUrl:
      data.googleImagesUrl ||
      `https://www.google.com/search?udm=2&tbm=isch&q=${encodeURIComponent(clean)}`,
  };
}

export async function searchVisualImages(query: string): Promise<VisualResult[]> {
  const data = await searchVisualImagesWithSuggestions(query);
  return data.results;
}

export async function fetchAIOverview(
  query: string,
  signal?: AbortSignal
): Promise<AIOverviewData> {
  const clean = sanitizeSearchTopic(query);
  if (!clean) throw new Error('Query is empty');

  const res = await fetch(`/api/ai/overview?q=${encodeURIComponent(clean)}`, { signal });
  const data = await res.json();
  if (!res.ok || !data?.overview) {
    throw new Error(data?.error || 'Could not load AI Overview');
  }
  return data.overview as AIOverviewData;
}

export async function searchWebResults(
  query: string,
  signal?: AbortSignal
): Promise<WebSearchResponse> {
  const clean = sanitizeSearchTopic(query);
  if (!clean) return { query: '', summary: '', results: [] };

  const res = await fetch(`/api/search/web?q=${encodeURIComponent(clean)}`, { signal });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not load web results');
  }
  return {
    query: data.query || clean,
    summary: data.summary || '',
    results: Array.isArray(data.results) ? data.results : [],
    googleUrl: data.googleUrl,
  };
}

export async function searchVideoResults(
  query: string,
  signal?: AbortSignal
): Promise<VideoSearchResult[]> {
  const clean = sanitizeSearchTopic(query);
  if (!clean) return [];

  const res = await fetch(`/api/search/videos?q=${encodeURIComponent(clean)}`, { signal });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not load videos');
  }
  return Array.isArray(data.results) ? data.results : [];
}
