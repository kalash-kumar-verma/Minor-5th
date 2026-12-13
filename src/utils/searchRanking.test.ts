import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHtmlEntities,
  normalizeQuery,
  rankAndFilterImages,
  filterSuggestions,
  scoreImageRelevance,
} from './searchRanking';

test('decodeHtmlEntities unescapes Bing murl ampersands and quotes', () => {
  const raw = 'https://example.com/photo.jpg?w=1200&amp;h=800&amp;q=&#39;hi&#39;';
  assert.equal(
    decodeHtmlEntities(raw),
    "https://example.com/photo.jpg?w=1200&h=800&q='hi'"
  );
});

test('normalizeQuery strips trailing punctuation and extra spaces', () => {
  assert.equal(normalizeQuery('  golden   retriever puppy?!  '), 'golden retriever puppy');
});

test('rankAndFilterImages prioritizes relevant matches and filters broken/tiny items', () => {
  const candidates = [
    {
      title: 'Tiny Icon',
      url: 'https://example.com/icon.png',
      thumbnailUrl: 'https://example.com/icon.png',
      width: 48,
      height: 48,
      engineRank: 0,
    },
    {
      title: 'Unrelated travel guide banner',
      url: 'https://example.com/travel.jpg',
      thumbnailUrl: 'https://example.com/travel_t.jpg',
      width: 1200,
      height: 800,
      engineRank: 1,
    },
    {
      title: 'Golden Retriever Puppy Playing Outdoors',
      url: 'https://pets.example.org/golden-retriever-puppy.jpg?w=1200&amp;q=80',
      thumbnailUrl: 'https://ts1.mm.bing.net/th?id=OIP.abc&amp;pid=Api',
      width: 1200,
      height: 800,
      engineRank: 2,
    },
    {
      title: 'Duplicate Golden Retriever',
      url: 'https://pets.example.org/golden-retriever-puppy.jpg?w=1200&q=80',
      thumbnailUrl: 'https://ts1.mm.bing.net/th?id=OIP.abc&pid=Api',
      width: 1200,
      height: 800,
      engineRank: 3,
    },
  ];

  const ranked = rankAndFilterImages('golden retriever puppy', candidates);
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].cleanTitle, 'Golden Retriever Puppy Playing Outdoors');
  assert.equal(ranked[0].url, 'https://pets.example.org/golden-retriever-puppy.jpg?w=1200&q=80');
  assert.equal(ranked[0].thumbnailUrl, 'https://ts1.mm.bing.net/th?id=OIP.abc&pid=Api');
});

test('scoreImageRelevance scores exact query matches higher than non-matching titles', () => {
  const relevant = scoreImageRelevance('photosynthesis diagram', {
    title: 'Photosynthesis Diagram Showing Light Reactions',
    url: 'https://bio.edu/photosynthesis-diagram.png',
    width: 1000,
    height: 700,
    engineRank: 3,
  });
  const irrelevant = scoreImageRelevance('photosynthesis diagram', {
    title: 'Random City Skyline Night',
    url: 'https://travel.com/city.jpg',
    width: 1000,
    height: 700,
    engineRank: 3,
  });
  assert.ok(relevant > irrelevant + 20);
});

test('filterSuggestions removes exact query duplicates and extracts clean suffix chips', () => {
  const suggestions = filterSuggestions('taj mahal', [
    'taj mahal',
    'taj mahal at sunset',
    'taj mahal inside view',
    'taj mahal at sunset',
    'taj mahal architecture',
  ]);
  assert.deepEqual(suggestions, ['At sunset', 'Inside view', 'Architecture']);
});
