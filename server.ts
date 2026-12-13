import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  RawImageCandidate,
  RankedImageResult,
  cleanText,
  decodeHtmlEntities,
  extractDomain,
  filterSuggestions,
  normalizeQuery,
  rankAndFilterImages,
} from './src/utils/searchRanking.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.use(express.json());

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchGoogleImageSuggestions(query: string): Promise<string[]> {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=chrome&ds=i&hl=en&gl=us&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': BROWSER_UA },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (Array.isArray(data?.[1])) {
      return filterSuggestions(query, data[1], 8);
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Primary Image Engine: Bing Async Image Tiles (pure result grid, no sidebar/trending noise)
 */
async function fetchBingAsyncImages(query: string): Promise<RawImageCandidate[]> {
  try {
    const url = `https://www.bing.com/images/async?q=${encodeURIComponent(
      query
    )}&first=1&count=35&mmasync=1&adlt=moderate`;

    const res = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) return [];
    const html = await res.text();
    const matches = [...html.matchAll(/m="(\{[^"]+\})"/g)];
    const results: RawImageCandidate[] = [];

    for (let i = 0; i < matches.length; i++) {
      try {
        const jsonStr = matches[i][1].replace(/&quot;/g, '"');
        const data = JSON.parse(jsonStr);
        const imageUrl = decodeHtmlEntities(data.murl || '').trim();
        const thumbUrl = decodeHtmlEntities(data.turl || '').trim();
        if (!imageUrl && !thumbUrl) continue;

        const sourceUrl = decodeHtmlEntities(data.purl || data.url || imageUrl || thumbUrl).trim();
        const title = cleanText(data.t || data.desc || '', query);

        // Extract real dimensions from surrounding tile HTML if present
        const matchIdx = matches[i].index ?? 0;
        const snippetAfter = html.slice(matchIdx, matchIdx + 1200);
        const dimMatch = snippetAfter.match(/(\d{3,4})\s*[×x]\s*(\d{3,4})/);
        const width =
          typeof data.w === 'number' && data.w > 0
            ? data.w
            : dimMatch
            ? parseInt(dimMatch[1], 10)
            : 0;
        const height =
          typeof data.h === 'number' && data.h > 0
            ? data.h
            : dimMatch
            ? parseInt(dimMatch[2], 10)
            : 0;

        results.push({
          id: `bing-${i}-${data.cid || i}`,
          title,
          url: imageUrl || thumbUrl,
          thumbnailUrl: thumbUrl || imageUrl,
          width,
          height,
          sourceUrl,
          source: extractDomain(sourceUrl),
          engineRank: i,
        });
      } catch {
        continue;
      }
    }

    return results;
  } catch (err) {
    console.warn('Bing async image fetch error:', err);
    return [];
  }
}

/**
 * Secondary Image Engine: Openverse (open-licensed high-resolution photos)
 */
async function fetchOpenverseImages(query: string): Promise<RawImageCandidate[]> {
  try {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=15`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'VocalSearch/2.0' },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const items = Array.isArray(data?.results) ? data.results : [];
    return items.map((item: any, idx: number) => ({
      id: `ov-${item.id || idx}`,
      title: cleanText(item.title || '', query),
      url: item.url,
      thumbnailUrl: item.thumbnail || item.url,
      width: item.width || 900,
      height: item.height || 600,
      sourceUrl: item.foreign_landing_url || item.url,
      source: extractDomain(item.foreign_landing_url || item.url || ''),
      engineRank: idx + 10,
    }));
  } catch {
    return [];
  }
}

/**
 * Emergency Fallback: Wikimedia Commons (strictly filtered to raster images >= 250px)
 */
async function fetchWikimediaImages(query: string): Promise<RawImageCandidate[]> {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=800&format=json&origin=*`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {}) as any[];
    return pages
      .filter((p: any) => {
        const info = p.imageinfo?.[0];
        if (!info?.url) return false;
        const mime = (info.mime || '').toLowerCase();
        return (
          (mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp') &&
          (info.width || 0) >= 250 &&
          (info.height || 0) >= 200
        );
      })
      .map((p: any, idx: number) => {
        const info = p.imageinfo[0];
        const title = cleanText(
          (p.title || '')
            .replace(/^File:/i, '')
            .replace(/\.[a-z0-9]+$/i, '')
            .replace(/_/g, ' '),
          query
        );
        return {
          id: `wiki-${p.pageid || idx}`,
          title,
          url: info.thumburl || info.url,
          thumbnailUrl: info.thumburl || info.url,
          width: info.thumbwidth || info.width || 800,
          height: info.thumbheight || info.height || 600,
          mime: info.mime || 'image/jpeg',
          sourceUrl: info.descriptionurl || 'https://commons.wikimedia.org',
          source: 'commons.wikimedia.org',
          engineRank: idx + 20,
        };
      });
  } catch {
    return [];
  }
}

// In-memory short TTL cache for fast repeat tab switching
const imageCache = new Map<string, { results: RankedImageResult[]; suggestions: string[]; ts: number }>();
const overviewCache = new Map<string, { overview: any; ts: number }>();
const webCache = new Map<string, { data: any; ts: number }>();
const videoCache = new Map<string, { results: any[]; ts: number }>();
const CACHE_TTL_MS = 1000 * 60 * 15;

// API Route: High-relevance Image Search
app.get('/api/search/images', async (req, res) => {
  const query = normalizeQuery((req.query.q as string) || '');
  if (!query) {
    return res.json({ results: [], suggestions: [], query: '' });
  }

  const cacheKey = query.toLowerCase();
  const cached = imageCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json({
      results: cached.results,
      suggestions: cached.suggestions,
      query,
      googleImagesUrl: `https://www.google.com/search?udm=2&tbm=isch&q=${encodeURIComponent(query)}`,
    });
  }

  try {
    const [bingCandidates, suggestions] = await Promise.all([
      fetchBingAsyncImages(query),
      fetchGoogleImageSuggestions(query),
    ]);

    let candidates = [...bingCandidates];
    if (candidates.length < 8) {
      const openverse = await fetchOpenverseImages(query);
      candidates = candidates.concat(openverse);
    }
    if (candidates.length === 0) {
      const wiki = await fetchWikimediaImages(query);
      candidates = candidates.concat(wiki);
    }

    const results = rankAndFilterImages(query, candidates, 28);
    imageCache.set(cacheKey, { results, suggestions, ts: Date.now() });

    return res.json({
      results,
      suggestions,
      query,
      googleImagesUrl: `https://www.google.com/search?udm=2&tbm=isch&q=${encodeURIComponent(query)}`,
    });
  } catch (err) {
    console.error('Error in /api/search/images:', err);
    return res.status(500).json({ error: 'Unable to fetch images right now.', results: [], suggestions: [] });
  }
});

// API Route: Safe Image Proxy (used automatically when an origin blocks direct browser hotlinking)
app.get('/api/image-proxy', async (req, res) => {
  const targetUrl = ((req.query.url as string) || '').trim();
  if (!targetUrl || !isSafeExternalUrl(targetUrl)) {
    return res.status(400).send('Invalid image URL');
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(6000),
    });

    if (!upstream.ok) {
      return res.status(502).send('Upstream image unavailable');
    }

    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/')) {
      return res.status(415).send('Not an image');
    }

    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength > 8 * 1024 * 1024) {
      return res.status(413).send('Image too large');
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.send(Buffer.from(arrayBuf));
  } catch {
    return res.status(504).send('Image proxy timeout');
  }
});

// API Route: Live AI Overview (Gemini 4 Hydrogen with structured JSON schema + Wikipedia reference lookup)
app.get('/api/ai/overview', async (req, res) => {
  const query = normalizeQuery((req.query.q as string) || '');
  if (!query) {
    return res.status(400).json({ error: 'Please enter a search topic.' });
  }

  const cacheKey = query.toLowerCase();
  const cached = overviewCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json({ overview: cached.overview, cached: true });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'AI Overview requires GEMINI_API_KEY configured in server environment.',
    });
  }

  try {
    const prompt = `Provide a clear, accurate, concise overview for the search query: "${query}".
Write for any subject (animals, science, photography, travel, places, products, sports, history, tech, etc.).
Keep summary to 2-3 clear sentences, keyPoints to 3 concise items, quickFacts to 0-2 short facts/formulas (empty array if not applicable), and relatedQueries to 3 helpful follow-up searches.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        summary: { type: Type.STRING },
        keyPoints: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              detail: { type: Type.STRING },
            },
            required: ['label', 'detail'],
          },
        },
        quickFacts: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        relatedQueries: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['title', 'summary', 'keyPoints', 'quickFacts', 'relatedQueries'],
    };

    const wikiRefPromise = fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query
      )}&srlimit=3&format=json`,
      { signal: AbortSignal.timeout(2200) }
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);

    let aiResponse: any = null;
    try {
      // Use low-latency gemini-3.5-flash-lite primary for sub-2s study overviews
      aiResponse = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
    } catch (primaryErr: any) {
      console.warn('Primary gemini-3.5-flash-lite failed, trying gemini-4-hydrogen:', primaryErr?.message || primaryErr);
      aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });
    }

    const wikiData = await wikiRefPromise;
    const rawText = (aiResponse?.text || '').trim();
    const parsed = JSON.parse(rawText);

    const sources: { title: string; url: string; domain: string }[] = [];
    const wikiItems = Array.isArray(wikiData?.query?.search) ? wikiData.query.search : [];
    for (const item of wikiItems.slice(0, 3)) {
      const title = cleanText(item.title || '');
      if (!title) continue;
      sources.push({
        title,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
        domain: 'en.wikipedia.org',
      });
    }

    const overview = {
      title: cleanText(parsed.title || query, query),
      summary: cleanText(parsed.summary || ''),
      keyPoints: Array.isArray(parsed.keyPoints)
        ? parsed.keyPoints
            .filter((k: any) => k && k.label && k.detail)
            .slice(0, 4)
            .map((k: any) => ({
              label: cleanText(String(k.label)),
              detail: cleanText(String(k.detail)),
            }))
        : [],
      quickFacts: Array.isArray(parsed.quickFacts)
        ? parsed.quickFacts.map((f: any) => cleanText(String(f))).filter(Boolean).slice(0, 3)
        : [],
      relatedQueries: Array.isArray(parsed.relatedQueries)
        ? parsed.relatedQueries.map((q: any) => cleanText(String(q))).filter(Boolean).slice(0, 4)
        : [],
      sources,
    };

    overviewCache.set(cacheKey, { overview, ts: Date.now() });
    return res.json({ overview });
  } catch (err: any) {
    console.error('Error in /api/ai/overview:', err?.message || err);
    const status = err?.status === 429 || err?.code === 429 ? 429 : 502;
    return res.status(status).json({
      error:
        status === 429
          ? 'AI Overview rate limit reached. Try again in a moment.'
          : 'Could not generate AI Overview right now. Please retry.',
    });
  }
});

// API Route: Live Web Search (Gemini Quick Summary + Wikipedia & Open Web Results)
app.get('/api/search/web', async (req, res) => {
  const query = normalizeQuery((req.query.q as string) || '');
  if (!query) {
    return res.json({ summary: '', results: [], query: '' });
  }

  const cacheKey = query.toLowerCase();
  const cached = webCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json(cached.data);
  }

  try {
    const ai = getGeminiClient();

    const wikiPromise = fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        query
      )}&srlimit=8&format=json`,
      { signal: AbortSignal.timeout(4500) }
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);

    const geminiPromise = ai
      ? ai.models
          .generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: `Give a crisp 2-sentence factual summary answering or explaining: "${query}". Plain text only.`,
          })
          .catch(() => null)
      : Promise.resolve(null);

    const [wikiData, geminiResp] = await Promise.all([wikiPromise, geminiPromise]);

    const results: { id: string; title: string; url: string; domain: string; snippet: string }[] = [];
    const seen = new Set<string>();

    const wikiItems = Array.isArray(wikiData?.query?.search) ? wikiData.query.search : [];
    for (const item of wikiItems) {
      const pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(
        String(item.title || '').replace(/ /g, '_')
      )}`;
      if (seen.has(pageUrl)) continue;
      seen.add(pageUrl);
      results.push({
        id: `web-w-${item.pageid}`,
        title: cleanText(item.title || ''),
        url: pageUrl,
        domain: 'en.wikipedia.org',
        snippet: cleanText(item.snippet || '') + '…',
      });
    }

    const payload = {
      query,
      summary: cleanText(geminiResp?.text || ''),
      results: results.slice(0, 10),
      googleUrl: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
    };

    webCache.set(cacheKey, { data: payload, ts: Date.now() });
    return res.json(payload);
  } catch (err) {
    console.error('Error in /api/search/web:', err);
    return res.status(500).json({ error: 'Unable to fetch web results right now.', results: [] });
  }
});

// API Route: Live Video Search (Bing Videos Async)
app.get('/api/search/videos', async (req, res) => {
  const query = normalizeQuery((req.query.q as string) || '');
  if (!query) {
    return res.json({ results: [], query: '' });
  }

  const cacheKey = query.toLowerCase();
  const cached = videoCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return res.json({ results: cached.results, query });
  }

  try {
    const url = `https://www.bing.com/videos/asyncv2?q=${encodeURIComponent(
      query
    )}&async=content&first=1&count=18`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      return res.json({ results: [], query });
    }

    const html = await response.text();
    const matches = [...html.matchAll(/vrhm="([^"]+)"/g)];
    const seen = new Set<string>();
    const results: {
      id: string;
      title: string;
      url: string;
      thumbnailUrl: string;
      duration: string;
      channel: string;
      source: string;
    }[] = [];

    for (let i = 0; i < matches.length; i++) {
      try {
        const raw = matches[i][1].replace(/&quot;/g, '"');
        const data = JSON.parse(raw);
        const videoUrl = decodeHtmlEntities(data.murl || data.pgurl || '').trim();
        if (!videoUrl || !videoUrl.startsWith('http') || seen.has(videoUrl)) continue;
        seen.add(videoUrl);

        const title = cleanText(data.vt || '', query);
        const thid = data.thid ? String(data.thid) : '';
        const thumbnailUrl = thid
          ? `https://tse1.mm.bing.net/th?id=${encodeURIComponent(thid)}&pid=Api`
          : decodeHtmlEntities(data.smturl || '');

        const rawChannel = data.capt?.crtnamemore || '';
        const channel = cleanText(
          rawChannel.replace(/^More\s+/i, '').replace(/\s+videos$/i, ''),
          extractDomain(videoUrl)
        );

        results.push({
          id: `vid-${i}-${data.mid || i}`,
          title,
          url: videoUrl,
          thumbnailUrl,
          duration: cleanText(data.du || ''),
          channel,
          source: extractDomain(videoUrl),
        });

        if (results.length >= 16) break;
      } catch {
        continue;
      }
    }

    videoCache.set(cacheKey, { results, ts: Date.now() });
    return res.json({ results, query });
  } catch (err) {
    console.error('Error in /api/search/videos:', err);
    return res.status(500).json({ error: 'Unable to fetch videos right now.', results: [] });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
