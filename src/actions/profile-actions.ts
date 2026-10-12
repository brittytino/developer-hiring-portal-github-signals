"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

// Only user-editable profile fields are accepted. GitHub stats, scores, tokens, the GitHub
// username (derived from the signed-in GitHub account) and resume URLs are managed by the
// server and can never be set from the client.
const text = (max: number) => z.string().trim().max(max).nullable().optional().transform((v) => (v ? v : null));
const url = z
  .string()
  .trim()
  .max(300)
  .nullable()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^https?:\/\/\S+$/i.test(v), "Links must start with http:// or https://");

const editableProfile = {
  bio: text(2000),
  location: text(120),
  timezone: text(60),
  company: text(120),
  degree: text(120),
  graduationYear: text(10),
  primaryRole: text(120),
  availability: text(80),
  experienceLevel: z.enum(["junior", "mid", "senior", "staff", "principal"]).nullable().optional(),
  remotePreference: z.enum(["remote", "hybrid", "onsite"]).nullable().optional(),
  yearsExperience: z.coerce.number().int().min(0).max(60).nullable().optional(),
  hourlyRate: z.coerce.number().min(0).max(1_000_000).nullable().optional(),
  monthlySalary: z.coerce.number().min(0).max(100_000_000).nullable().optional(),
  isOpenSource: z.boolean().optional(),
  preferredWork: z.array(z.enum(["freelance", "contract", "open_source", "full_time"])).max(4).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  portfolioUrl: url,
  websiteUrl: url,
  linkedinUrl: url,
  twitterUrl: url,
} as const;

const profileSchema = z.object(editableProfile).strict();
type EditableField = keyof typeof editableProfile;

function friendlyError(error: z.ZodError) {
  const issue = error.issues[0];
  if (issue?.code === "unrecognized_keys") return "That field can't be edited.";
  const field = issue?.path[0];
  return field ? `${String(field)}: ${issue.message}` : issue?.message ?? "Invalid input";
}

async function saveProfile(userId: string, data: Record<string, unknown>) {
  await prisma.candidateProfile.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
  revalidatePath("/profile");
  revalidatePath("/dev");
}

export async function updateProfileField(field: string, value: unknown) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (!(field in editableProfile)) return { success: false, error: "That field can't be edited." };
  const parsed = profileSchema.safeParse({ [field as EditableField]: value });
  if (!parsed.success) return { success: false, error: friendlyError(parsed.error) };

  try {
    await saveProfile(session.user.id, parsed.data);
    return { success: true, message: "Profile updated successfully" };
  } catch (error) {
    console.error(`Update ${field} error:`, error);
    return { success: false, error: "Update failed. Please try again." };
  }
}

export async function updateProfileMultiple(data: Record<string, unknown>) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // Silently ignore keys the server manages (e.g. a stale githubUsername from an old form),
  // then validate what's left strictly.
  const filtered = Object.fromEntries(Object.entries(data ?? {}).filter(([k]) => k in editableProfile));
  const parsed = profileSchema.safeParse(filtered);
  if (!parsed.success) return { success: false, error: friendlyError(parsed.error) };

  try {
    await saveProfile(session.user.id, parsed.data);
    return { success: true, message: "Profile updated successfully" };
  } catch (error) {
    console.error("Update profile error:", error);
    return { success: false, error: "Update failed. Please try again." };
  }
}

const userFieldSchema = z.object({ name: z.string().trim().min(1, "Name can't be empty.").max(100) }).strict();

/** Only the display name can be changed here. Roles are managed by admins only. */
export async function updateUserField(field: string, value: unknown) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const parsed = userFieldSchema.safeParse({ [field]: value });
  if (!parsed.success) return { success: false, error: friendlyError(parsed.error) };

  try {
    await prisma.user.update({ where: { id: session.user.id }, data: parsed.data });
    revalidatePath("/profile");
    return { success: true, message: "User info updated successfully" };
  } catch (error) {
    console.error(`Update ${field} error:`, error);
    return { success: false, error: "Update failed. Please try again." };
  }
}
