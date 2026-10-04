import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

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

function withGracefulFallback(limiter: Ratelimit, max: number, windowMs: number) {
  const originalLimit = limiter.limit.bind(limiter);
  return {
    limit: async (id: string, req?: any) => {
      try {
        return await originalLimit(id, req);
      } catch (error) {
        if (!hasLoggedRedisError) {
          console.warn("[RateLimit] Upstash Redis unavailable, using in-memory rate limiting fallback.");
          hasLoggedRedisError = true;
        }
        return inMemoryLimit(id, max, windowMs);
      }
    },
  };
}

export const loginRatelimit = withGracefulFallback(new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  analytics: false,
  prefix: "ratelimit:login",
}), 5, 15 * 60 * 1000);

export const apiRatelimit = withGracefulFallback(new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  analytics: false,
  prefix: "ratelimit:api",
}), 30, 60 * 1000);

export const uploadRatelimit = withGracefulFallback(new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  analytics: false,
  prefix: "ratelimit:upload",
}), 5, 60 * 60 * 1000);

