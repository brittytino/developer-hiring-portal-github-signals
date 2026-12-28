"use server";

import { z } from "zod";
import { alertMatchesJob } from "@/lib/alert-match";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { liveJobsWhere } from "@/lib/jobs";

const schema = z.object({
  query: z.string().max(80), skills: z.array(z.string().max(60)).max(10),
  difficulty: z.enum(["entry", "mid", "senior", "staff"]).nullable(), workType: z.enum(["full_time", "contract", "freelance", "open_source"]).nullable(), remoteOnly: z.boolean(),
});

/** How many open roles a set of rules would match, shown while the alert is being written. Null when it can't be counted. */
export async function countAlertMatches(input: z.input<typeof schema>): Promise<number | null> {
  const session = await auth();
  const parsed = schema.safeParse(input);
  if (!session?.user?.id || !parsed.success) return null;
  const jobs = await prisma.job.findMany({ where: liveJobsWhere(), select: { title: true, company: true, description: true, skills: true, difficulty: true, workType: true, isRemote: true } });
  return jobs.filter((j) => alertMatchesJob(parsed.data, j)).length;
}
