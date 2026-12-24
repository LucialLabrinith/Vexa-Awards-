import type { WikiCacheEntry } from '../types/vexa';

const WIKI_CACHE_KEY = 'vexa_wiki_cache_v2_600px';
const CACHE_TTL_FOUND_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const CACHE_TTL_MISSING_MS = 1000 * 60 * 60 * 24; // 1 day

type CacheMap = Record<string, WikiCacheEntry>;

let memoryCache: CacheMap | null = null;
const inflightRequests = new Map<string, Promise<string>>();

function normalizeKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function loadCache(): CacheMap {
  if (memoryCache) return memoryCache;
  try {
    const raw = localStorage.getItem(WIKI_CACHE_KEY);
    if (raw) {
      memoryCache = JSON.parse(raw) as CacheMap;
      return memoryCache;
    }
  } catch {
    // ignore corrupted storage
  }
  memoryCache = {};
  return memoryCache;
}

let persistTimer: number | null = null;
function schedulePersist(): void {
  if (persistTimer !== null) return;
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    try {
      if (memoryCache) {
        localStorage.setItem(WIKI_CACHE_KEY, JSON.stringify(memoryCache));
      }
    } catch {
      // storage quota reached; keep in-memory cache working
    }
  }, 350);
}

export function getCachedWikiImage(name: string): WikiCacheEntry | null {
  const cache = loadCache();
  const entry = cache[normalizeKey(name)];
  if (!entry) return null;
  const ttl = entry.url ? CACHE_TTL_FOUND_MS : CACHE_TTL_MISSING_MS;
  if (Date.now() - entry.updatedAt > ttl) {
    return null;
  }
  return entry;
}

export function setCachedWikiImage(
  name: string,
  url: string,
  source: WikiCacheEntry['source']
): void {
  const cache = loadCache();
  cache[normalizeKey(name)] = {
    url,
    source,
    updatedAt: Date.now(),
  };
  schedulePersist();
}

export function clearWikiMissesFromCache(): void {
  const cache = loadCache();
  for (const key of Object.keys(cache)) {
    if (!cache[key].url) {
      delete cache[key];
    }
  }
  try {
    localStorage.setItem(WIKI_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

function isUsablePortraitUrl(url: string): boolean {
  if (!url) return false;
  const lower = url.toLowerCase();
  if (
    lower.endsWith('.svg') ||
    lower.includes('flag_of_') ||
    lower.includes('disambig') ||
    lower.includes('commons-logo') ||
    lower.includes('question_book') ||
    lower.includes('symbol_') ||
    lower.includes('text_logo') ||
    lower.includes('logo')
  ) {
    return false;
  }
  return true;
}

function ensure600pxThumb(url: string): string {
  if (!url) return '';
  if (url.includes('upload.wikimedia.org') && /\/\d+px-/.test(url)) {
    return url.replace(/\/(\d+)px-/, (_m, widthStr) => {
      const w = Number(widthStr);
      return w < 600 ? '/600px-' : `/${Math.min(w, 900)}px-`;
    });
  }
  return url;
}

// Primary: MediaWiki Action API with pithumbsize=600 and origin=*
async function fetchFromMediaWiki600px(query: string, gsrlimit = 1): Promise<string> {
  const endpoint =
    'https://en.wikipedia.org/w/api.php?action=query&generator=search' +
    `&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrlimit=${gsrlimit}&prop=pageimages&format=json&pithumbsize=600&origin=*`;

  const res = await fetch(endpoint);
  if (!res.ok) return '';
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { index?: number; thumbnail?: { source?: string } }
      >;
    };
  };
  const pages = data.query?.pages ? Object.values(data.query.pages) : [];
  pages.sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  for (const page of pages) {
    const src = page.thumbnail?.source || '';
    if (isUsablePortraitUrl(src)) return ensure600pxThumb(src);
  }
  return '';
}

// Secondary fallback for individual solo/partner pages
async function fetchFromSummaryApi(query: string): Promise<string> {
  const encoded = encodeURIComponent(query.trim().replace(/\s+/g, '_'));
  const endpoint = `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}?redirect=true`;
  const res = await fetch(endpoint, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return '';
  const data = (await res.json()) as {
    type?: string;
    thumbnail?: { source?: string };
    originalimage?: { source?: string };
  };
  if (data.type === 'disambiguation') return '';
  const candidate = data.thumbnail?.source || data.originalimage?.source || '';
  if (!isUsablePortraitUrl(candidate)) return '';
  return ensure600pxThumb(candidate);
}

// Polite concurrency limiter so 200+ lookups never overwhelm Wikipedia
const MAX_CONCURRENT = 4;
let activeCount = 0;
const waitQueue: Array<() => void> = [];

async function acquireSlot(): Promise<void> {
  if (activeCount < MAX_CONCURRENT) {
    activeCount++;
    return;
  }
  await new Promise<void>((resolve) => {
    waitQueue.push(resolve);
  });
  activeCount++;
}

function releaseSlot(): void {
  activeCount = Math.max(0, activeCount - 1);
  const next = waitQueue.shift();
  if (next) {
    window.setTimeout(next, 60);
  }
}

export async function fetchWikiPortrait(
  displayName: string,
  preferredQuery?: string,
  forceRefresh = false,
  options?: { jointOnly?: boolean }
): Promise<string> {
  const jointOnly = Boolean(options?.jointOnly);
  const cacheKeyName = jointOnly ? `joint::${preferredQuery || displayName}` : preferredQuery || displayName;

  if (!forceRefresh) {
    const cached = getCachedWikiImage(cacheKeyName);
    if (cached) return cached.url;
    if (!jointOnly && cacheKeyName !== displayName) {
      const fallbackCached = getCachedWikiImage(displayName);
      if (fallbackCached) return fallbackCached.url;
    }
  }

  const inflightKey = normalizeKey(cacheKeyName);
  const existing = inflightRequests.get(inflightKey);
  if (existing) return existing;

  const task = (async (): Promise<string> => {
    await acquireSlot();
    try {
      const query = preferredQuery || displayName;

      // Primary 600px MediaWiki Action API query
      try {
        const searchUrl = await fetchFromMediaWiki600px(query, jointOnly ? 1 : 3);
        if (searchUrl) {
          setCachedWikiImage(cacheKeyName, searchUrl, 'wiki-search');
          if (!jointOnly) setCachedWikiImage(displayName, searchUrl, 'wiki-search');
          return searchUrl;
        }
      } catch {
        // fall through to summary API for non-joint queries
      }

      if (!jointOnly) {
        const queriesToTry = Array.from(
          new Set([preferredQuery, displayName].filter(Boolean) as string[])
        );
        for (const q of queriesToTry) {
          try {
            const summaryUrl = await fetchFromSummaryApi(q);
            if (summaryUrl) {
              setCachedWikiImage(cacheKeyName, summaryUrl, 'wiki-summary');
              setCachedWikiImage(displayName, summaryUrl, 'wiki-summary');
              return summaryUrl;
            }
          } catch {
            // continue
          }
        }
      }

      setCachedWikiImage(cacheKeyName, '', 'none');
      return '';
    } finally {
      releaseSlot();
      inflightRequests.delete(inflightKey);
    }
  })();

  inflightRequests.set(inflightKey, task);
  return task;
}
