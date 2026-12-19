"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { getActiveStudy } from "@/server/learner";
import { requireUser } from "@/server/session";

const roundSchema = z
  .object({
    labKey: z.string().min(1).max(80),
    correct: z.number().int().min(0).max(500),
    total: z.number().int().min(1).max(500),
    seconds: z.number().int().min(0).max(86_400),
  })
  .refine((r) => r.correct <= r.total);

/** Save a finished drill round. Drills are graded in the browser (self-practice), so this only records the score. */
export async function recordLabRound(input: z.infer<typeof roundSchema>): Promise<{ ok: true } | { error: string }> {
  const user = await requireUser();
  const parsed = roundSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid result." };
  const study = await getActiveStudy(user.id);
  if (!study) return { error: "Choose a certification first." };
  const lab = await db().lab.findFirst({ where: { packRowId: study.pack.id, key: parsed.data.labKey, retiredAt: null }, select: { id: true } });
  if (!lab) return { error: "Unknown drill." };
  await db().labRound.create({
    data: { enrollmentId: study.enrollment.id, labId: lab.id, correct: parsed.data.correct, total: parsed.data.total, seconds: parsed.data.seconds },
  });
  revalidatePath("/drills");
  return { ok: true };
}
