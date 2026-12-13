/**
 * Small in-memory sliding-window limiter for profile writes (one server
 * process, so this is enough to stop a stuck client or a script from hammering
 * S3 and sharp). Keyed by user id, never by anything the client chooses.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, number[]>();
  return {
    /** Record an attempt. Returns false when the key is over the limit. */
    take(key: string, now = Date.now()): boolean {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      // Keep memory bounded: drop idle keys occasionally.
      if (hits.size > 5_000) {
        for (const [k, times] of hits) if (times.every((t) => now - t >= windowMs)) hits.delete(k);
      }
      return true;
    },
  };
}

/** Logo uploads/removals: 12 per 10 minutes per user (each runs sharp and S3). */
export const logoLimiter = createRateLimiter({ limit: 12, windowMs: 10 * 60 * 1000 });
/** Detail saves: 30 per 10 minutes per user. */
export const profileSaveLimiter = createRateLimiter({ limit: 30, windowMs: 10 * 60 * 1000 });
