import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

function withGracefulFallback(limiter: Ratelimit) {
  const originalLimit = limiter.limit.bind(limiter);
  limiter.limit = async (id: string, req?: any) => {
    try {
      return await originalLimit(id, req);
    } catch (error) {
      console.error("Rate limit error (bypassing):", error);
      return {
        success: true,
        limit: 10,
        remaining: 9,
        reset: Date.now() + 10000,
        pending: Promise.resolve(),
      } as any;
    }
  };
  return limiter;
}

export const loginRatelimit = withGracefulFallback(new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  analytics: true,
  prefix: "ratelimit:login",
}));

export const apiRatelimit = withGracefulFallback(new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  analytics: true,
  prefix: "ratelimit:api",
}));

export const uploadRatelimit = withGracefulFallback(new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  analytics: true,
  prefix: "ratelimit:upload",
}));
