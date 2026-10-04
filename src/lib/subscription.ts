import { db } from "@/lib/db";

const DAY_IN_MS = 86_400_000;

export const checkSubscription = async (userId: string) => {
  if (!userId) {
    return {
      isValid: false,
      isPro: false,
      isEnterprise: false,
      plan: "free",
    };
  }

  const userSubscription = await db.userSubscription.findUnique({
    where: {
      userId: userId,
    },
  });

  if (!userSubscription) {
    return {
      isValid: false,
      isPro: false,
      isEnterprise: false,
      plan: "free",
    };
  }

  const isValid =
    !!userSubscription.stripePriceId &&
    !!userSubscription.stripeCurrentPeriodEnd &&
    userSubscription.stripeCurrentPeriodEnd.getTime() + DAY_IN_MS > Date.now();

  // Define price IDs (these should ideally be environment variables)
  // For the sake of this implementation, we will check against standard strings or just return valid
  // To make it robust, we can add STRIPE_PRO_PRICE_ID and STRIPE_ENTERPRISE_PRICE_ID in env.
  // For now, if it's valid, we assume PRO.
  const isPro = isValid; 
  const isEnterprise = false; // Add logic for enterprise price ID when configured

  return {
    isValid: !!isValid,
    isPro: !!isPro,
    isEnterprise,
    plan: isValid ? (isEnterprise ? "enterprise" : "pro") : "free",
  };
};

export const checkJobPostingLimit = async (userId: string) => {
  const subscription = await checkSubscription(userId);

  if (subscription.isEnterprise) {
    return true; // unlimited jobs
  }

  const jobsPosted = await db.job.count({
    where: {
      postedById: userId,
    },
  });

  if (subscription.isPro) {
    return jobsPosted < 3; // Pro limit is 3 jobs
  }

  return jobsPosted < 1; // Free limit is 1 job
};

export const checkApplicationLimit = async (userId: string) => {
  const subscription = await checkSubscription(userId);

  if (subscription.isPro || subscription.isEnterprise) {
    return true; // unlimited applications for Pro candidates
  }

  // Count applications in the current month
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const applicationsThisMonth = await db.application.count({
    where: {
      userId: userId,
      createdAt: {
        gte: startOfMonth,
      },
    },
  });

  return applicationsThisMonth < 5; // Free limit is 5 applications per month
};
