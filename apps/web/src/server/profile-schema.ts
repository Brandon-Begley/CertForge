import { isValidTimeZone } from "@certforge/core";
import { z } from "zod";

const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const studyPrefsSchema = z.object({
  timezone: z.string().refine(isValidTimeZone, "Choose a valid timezone"),
  studyDays: z.array(z.coerce.number().int().min(0).max(6)).max(7),
  dailyStudyMinutes: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(5).max(600).nullable()),
});

export const examDateSchema = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((d) => !Number.isNaN(Date.parse(d)), "Invalid date")
    .nullable(),
);

export const onboardingSchema = studyPrefsSchema.extend({
  packRowId: z.string().min(1, "Choose a certification"),
  experienceLevel: z.enum(["new_to_it", "some_experience", "working_professional", "expert"]),
  examDate: examDateSchema,
  /** IDs from lib/common-certifications.ts. */
  priorCertifications: z.array(z.string().max(60)).max(50).default([]),
  /** Explicit "I don't hold any certifications". */
  priorNone: checkbox,
  /** Optional, comma separated: anything not in the list. */
  priorOther: z.string().max(500).default(""),
  notifyDailyReminder: checkbox,
  notifyWeeklySummary: checkbox,
  notifyExamCountdown: checkbox,
});
