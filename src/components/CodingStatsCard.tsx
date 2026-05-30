import { useEffect, useState } from 'react';
import { Code2, ExternalLink, Loader2 } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const LEETCODE_USERNAME = 'Kiran_1013';
const GFG_USERNAME = 'shirishalagftl';

const LEETCODE_URL = `https://leetcode.com/u/${LEETCODE_USERNAME}/`;
const GFG_URL = `https://www.geeksforgeeks.org/user/${GFG_USERNAME}/`;

// CORS-enabled, no API key required
const LEETCODE_API = `https://leetcode-api-faisalshohag.vercel.app/${LEETCODE_USERNAME}`;
// Public CORS proxies (tried in order) for GFG profile HTML — no working public JSON API exists
const GFG_TARGET = `https://www.geeksforgeeks.org/user/${GFG_USERNAME}/`;
const GFG_PROXIES = [
  `https://cors.eu.org/${GFG_TARGET}`,
  `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(GFG_TARGET)}`,
  `https://api.allorigins.win/raw?url=${encodeURIComponent(GFG_TARGET)}`,
  `https://corsproxy.io/?${encodeURIComponent(GFG_TARGET)}`,
];

const CACHE_KEY = 'coding_stats_cache_v3';
const TTL_MS = 12 * 60 * 60 * 1000; // 12h

type Stats = { leetcode: number | null; gfg: number | null; fetchedAt: number };

const readCache = (): Stats | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Stats) : null;
  } catch {
    return null;
  }
};

const writeCache = (s: Stats) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(s));
  } catch {
    /* noop */
  }
};

const fetchLeetcode = async (): Promise<number | null> => {
  try {
    const res = await fetch(LEETCODE_API);
    const data = await res.json();
    console.log('[CodingStats] LeetCode API response:', data);
    const n = data?.totalSolved ?? data?.solvedProblem ?? null;
    return typeof n === 'number' ? n : null;
  } catch (err) {
    console.error('[CodingStats] LeetCode fetch failed:', err);
    return null;
  }
};

const extractGfgSolved = (html: string): number | null => {
  const match = html.match(/total_problems_solved\\?"\s*:\s*(\d+)/);
  return match ? parseInt(match[1], 10) : null;
};

const fetchGfg = async (): Promise<number | null> => {
  for (const proxy of GFG_PROXIES) {
    try {
      const res = await fetch(proxy);
      if (!res.ok) {
        console.warn('[CodingStats] GFG proxy non-OK', proxy, res.status);
        continue;
      }
      const html = await res.text();
      const n = extractGfgSolved(html);
      console.log('[CodingStats] GFG scrape via', proxy, '→', n);
      if (typeof n === 'number' && !Number.isNaN(n)) return n;
    } catch (err) {
      console.warn('[CodingStats] GFG proxy failed', proxy, err);
    }
  }
  console.error('[CodingStats] GFG fetch failed: all proxies exhausted');
  return null;
};

const CodingStatsCard = () => {
  const cached = readCache();
  const [stats, setStats] = useState<Stats | null>(cached);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    const now = Date.now();
    // Re-fetch if cache is stale OR if a platform is still missing a real count
    const cacheFresh = cached && now - cached.fetchedAt < TTL_MS;
    const cacheComplete = !!cached && !!cached.leetcode && !!cached.gfg;
    if (cacheFresh && cacheComplete) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    if (!cached) setLoading(true);
    (async () => {
      // Only re-fetch the platforms that don't have a usable cached value
      const needLc = !cached?.leetcode;
      const needGfg = !cached?.gfg;
      const [lc, gfg] = await Promise.all([
        needLc ? fetchLeetcode() : Promise.resolve(cached?.leetcode ?? null),
        needGfg ? fetchGfg() : Promise.resolve(cached?.gfg ?? null),
      ]);
      if (cancelled) return;
      const next: Stats = {
        leetcode: lc ?? cached?.leetcode ?? null,
        gfg: gfg ?? cached?.gfg ?? null,
        fetchedAt: now,
      };
      if (next.leetcode !== null || next.gfg !== null) writeCache(next);
      setStats(next);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lc = stats?.leetcode;
  const gfg = stats?.gfg;
  const total =
    lc !== null && lc !== undefined && gfg !== null && gfg !== undefined
      ? lc + gfg
      : (lc ?? 0) + (gfg ?? 0);
  const hasAny = (lc ?? 0) + (gfg ?? 0) > 0;
  const displayTotal = loading && !hasAny ? '…' : `${total}+`;

  return (
    <section className="section-spacing pt-0">
      <div className="section-container">
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="retro-card group block p-6 md:p-8 transition-all hover:-translate-y-1">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-primary/20 border-2 border-primary/40">
                      {loading && !hasAny ? (
                        <Loader2 className="w-7 h-7 text-primary animate-spin" />
                      ) : (
                        <Code2 className="w-7 h-7 text-primary" />
                      )}
                    </div>
                    <div>
                      <div className="text-3xl md:text-4xl font-bold gradient-text retro-text">
                        {displayTotal} DSA Problems Solved
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {loading && !hasAny
                          ? 'Fetching latest stats…'
                          : 'Across LeetCode & GeeksforGeeks · hover for breakdown'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={LEETCODE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View LeetCode profile"
                      className="flex items-center gap-1 px-3 py-2 rounded-md bg-primary text-primary-foreground font-bold text-xs border-2 border-primary-foreground/20 hover:opacity-90 transition-opacity"
                      style={{ boxShadow: 'var(--shadow-retro-sm)' }}
                    >
                      LeetCode
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={GFG_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View GeeksforGeeks profile"
                      className="flex items-center gap-1 px-3 py-2 rounded-md bg-accent text-accent-foreground font-bold text-xs border-2 border-accent-foreground/20 hover:opacity-90 transition-opacity"
                      style={{ boxShadow: 'var(--shadow-retro-sm)' }}
                    >
                      GFG
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-sm">
              <div className="space-y-1">
                <div>
                  <span className="font-bold">LeetCode:</span>{' '}
                  {lc === null || lc === undefined ? 'unavailable' : `${lc} Problems`}
                </div>
                <div>
                  <span className="font-bold">GeeksforGeeks:</span>{' '}
                  {gfg === null || gfg === undefined ? 'unavailable' : `${gfg} Problems`}
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </section>
  );
};

export default CodingStatsCard;
