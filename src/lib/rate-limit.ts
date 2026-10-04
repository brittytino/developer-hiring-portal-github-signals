import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const hasRedisCredentials =
  Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

const redis = hasRedisCredentials
  ? new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  : null;

let hasLoggedRedisError = false;
const inMemoryCache = new Map<string, { count: number; reset: number }>();

function inMemoryLimit(id: string, max: number, windowMs: number) {
  const now = Date.now();
  const item = inMemoryCache.get(id);
  if (!item || item.reset <= now) {
    inMemoryCache.set(id, { count: 1, reset: now + windowMs });
    return { success: true, limit: max, remaining: max - 1, reset: now + windowMs, pending: Promise.resolve() };
  }
  if (item.count >= max) {
    return { success: false, limit: max, remaining: 0, reset: item.reset, pending: Promise.resolve() };
  }
  item.count += 1;
  return { success: true, limit: max, remaining: max - item.count, reset: item.reset, pending: Promise.resolve() };
}

function createLimiter(
  prefix: string,
  max: number,
  windowStr: Parameters<typeof Ratelimit.slidingWindow>[1],
  windowMs: number
) {
  if (redis) {
    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(max, windowStr),
      analytics: false,
      prefix,
    });
    const originalLimit = limiter.limit.bind(limiter);
    return {
      limit: async (id: string, req?: Parameters<typeof limiter.limit>[1]) => {
        try {
          return await originalLimit(id, req);
        } catch {
          if (!hasLoggedRedisError) {
            console.warn("[RateLimit] Upstash Redis unavailable, using in-memory rate limiting fallback.");
            hasLoggedRedisError = true;
          }
          return inMemoryLimit(id, max, windowMs);
        }
      },
    };
  }
  return {
    limit: async (id: string) => inMemoryLimit(id, max, windowMs),
  };
}

export const loginRatelimit = createLimiter("ratelimit:login", 5, "15 m", 15 * 60 * 1000);
export const apiRatelimit = createLimiter("ratelimit:api", 30, "1 m", 60 * 1000);
export const uploadRatelimit = createLimiter("ratelimit:upload", 5, "1 h", 60 * 60 * 1000);

