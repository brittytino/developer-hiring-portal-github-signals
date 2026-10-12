// Assessment briefs (take-home tasks). Rows are inserted directly into the "Assessment"
// table; this module defines the JSON shapes and parses them defensively so a malformed row
// never crashes a page — bad entries are dropped instead.
//
// sections: [{ "heading": "Required functionality", "intro": "optional sentence", "items": ["...", "..."] }]
// rubric:   [{ "criterion": "Answer quality and grounding", "weight": 30 }, ...]   (weights total 100)
import { z } from "zod";

const sectionSchema = z.object({
  heading: z.string().trim().min(1),
  intro: z.string().trim().optional(),
  items: z.array(z.string().trim().min(1)).default([]),
});

const rubricItemSchema = z.object({
  criterion: z.string().trim().min(1),
  weight: z.coerce.number().int().min(1).max(100),
});

export type AssessmentSection = z.infer<typeof sectionSchema>;
export type RubricItem = z.infer<typeof rubricItemSchema>;
export type RubricScore = RubricItem & { score: number };

function parseList<T>(value: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const r = schema.safeParse(entry);
    return r.success ? [r.data] : [];
  });
}

export const parseSections = (value: unknown) => parseList(value, sectionSchema);
export const parseRubric = (value: unknown) => parseList(value, rubricItemSchema);

export const rubricTotal = (rubric: RubricItem[]) => rubric.reduce((sum, r) => sum + r.weight, 0);

/** The brief as shown to candidates and reviewers. */
export type AssessmentView = {
  id: string;
  title: string;
  role: string | null;
  experience: string | null;
  timeEstimate: string | null;
  compensation: string | null;
  problem: string;
  sections: AssessmentSection[];
  rubric: RubricItem[];
  passThreshold: number;
  submissionWindowDays: number;
  /** Hiring-team only — never sent to candidates. */
  insight?: string | null;
};

type AssessmentRow = {
  id: string;
  title: string;
  role: string | null;
  experience: string | null;
  timeEstimate: string | null;
  compensation: string | null;
  problem: string;
  sections: unknown;
  rubric: unknown;
  passThreshold: number;
  submissionWindowDays: number;
  insight?: string | null;
};

export function toAssessmentView(row: AssessmentRow, { includeInsight = false } = {}): AssessmentView {
  return {
    id: row.id,
    title: row.title,
    role: row.role,
    experience: row.experience,
    timeEstimate: row.timeEstimate,
    compensation: row.compensation,
    problem: row.problem,
    sections: parseSections(row.sections),
    rubric: parseRubric(row.rubric),
    passThreshold: Math.min(100, Math.max(0, row.passThreshold)),
    submissionWindowDays: Math.min(60, Math.max(1, row.submissionWindowDays)),
    ...(includeInsight ? { insight: row.insight ?? null } : {}),
  };
}

/** Plain-text version of a brief, stored as the task's instructions (used in emails). */
export function assessmentToInstructions(a: Pick<AssessmentView, "problem" | "sections" | "timeEstimate">) {
  const parts = [a.problem.trim()];
  if (a.timeEstimate) parts.push(`Expected effort: ${a.timeEstimate}`);
  for (const s of a.sections) {
    parts.push(`${s.heading}${s.intro ? `\n${s.intro}` : ""}\n${s.items.map((i, n) => `${n + 1}. ${i}`).join("\n")}`);
  }
  return parts.join("\n\n");
}

/** Prisma select for loading an assessment. */
export const assessmentSelect = {
  id: true,
  title: true,
  role: true,
  experience: true,
  timeEstimate: true,
  compensation: true,
  problem: true,
  sections: true,
  rubric: true,
  passThreshold: true,
  submissionWindowDays: true,
  insight: true,
} as const;
