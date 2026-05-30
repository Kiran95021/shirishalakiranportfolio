import { useEffect, useState } from 'react';
import { Code2, ExternalLink } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const LEETCODE_URL = 'https://leetcode.com/u/Kiran_1013/';
const GFG_URL = 'https://www.geeksforgeeks.org/profile/shirishalagftl';
const LEETCODE_API = 'https://leetcode-stats-api.herokuapp.com/Kiran_1013';
const GFG_API = 'https://geeks-for-geeks-api.vercel.app/shirishalagftl';
const CACHE_KEY = 'coding_stats_cache_v1';
const TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

type Stats = { leetcode: number; gfg: number; fetchedAt: number };

const readCache = (): Stats | null => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Stats;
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
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.totalSolved === 'number' ? data.totalSolved : null;
  } catch {
    return null;
  }
};

const fetchGfg = async (): Promise<number | null> => {
  try {
    const res = await fetch(GFG_API);
    if (!res.ok) return null;
    const data = await res.json();
    const total =
      data?.info?.totalProblemsSolved ??
      data?.totalProblemsSolved ??
      null;
    return typeof total === 'number' ? total : null;
  } catch {
    return null;
  }
};

const CodingStatsCard = () => {
  const cached = readCache();
  const [stats, setStats] = useState<Stats | null>(cached);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    const now = Date.now();
    if (cached && now - cached.fetchedAt < TTL_MS) return;

    let cancelled = false;
    (async () => {
      const [lc, gfg] = await Promise.all([fetchLeetcode(), fetchGfg()]);
      if (cancelled) return;
      const next: Stats = {
        leetcode: lc ?? cached?.leetcode ?? 0,
        gfg: gfg ?? cached?.gfg ?? 0,
        fetchedAt: now,
      };
      // Only persist if at least one fetch succeeded, else keep old cache
      if (lc !== null || gfg !== null) {
        writeCache(next);
        setStats(next);
      } else if (cached) {
        setStats(cached);
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lc = stats?.leetcode ?? 0;
  const gfg = stats?.gfg ?? 0;
  const total = lc + gfg;
  const displayTotal = total > 0 ? `${total}+` : loading ? '…' : '0';

  return (
    <section className="section-spacing pt-0">
      <div className="section-container">
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <a
                href={LEETCODE_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View LeetCode profile - coding stats"
                className="retro-card group block p-6 md:p-8 transition-all hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-lg bg-primary/20 border-2 border-primary/40">
                      <Code2 className="w-7 h-7 text-primary" />
                    </div>
                    <div>
                      <div className="text-3xl md:text-4xl font-bold gradient-text retro-text">
                        {displayTotal} DSA Problems Solved
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Across LeetCode & GeeksforGeeks · hover for breakdown
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={GFG_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label="View GeeksforGeeks profile"
                      className="flex items-center gap-1 px-3 py-2 rounded-md bg-accent text-accent-foreground font-bold text-xs border-2 border-accent-foreground/20 hover:opacity-90 transition-opacity"
                      style={{ boxShadow: 'var(--shadow-retro-sm)' }}
                    >
                      GFG
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <span
                      className="flex items-center gap-1 px-3 py-2 rounded-md bg-primary text-primary-foreground font-bold text-xs border-2 border-primary-foreground/20"
                      style={{ boxShadow: 'var(--shadow-retro-sm)' }}
                    >
                      LeetCode
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </a>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-sm">
              <div className="space-y-1">
                <div>
                  <span className="font-bold">LeetCode:</span> {lc} Problems
                </div>
                <div>
                  <span className="font-bold">GeeksforGeeks:</span> {gfg} Problems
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
