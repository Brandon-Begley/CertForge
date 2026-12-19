import { z } from "zod";
import { CONVERSION_KINDS, conversionProblem, SUBNET_TASKS, subnetProblem } from "./ipv4";
import { IPV6_TASKS, ipv6Problem } from "./ipv6";
import { shuffle, shuffleChanged } from "./rng";
import { CLI_SCENARIOS, cliProblem, firewallProblem } from "./troubleshoot";
import { IOS_TASKS, iosProblem } from "./ios";
import { TOPOLOGY_TASKS, topologyProblem } from "./topology";
import type { Problem, Rng } from "./types";

const short = z.string().trim().min(1).max(200);

export const subnettingParams = z
  .object({
    minPrefix: z.number().int().min(8).max(30).default(24),
    maxPrefix: z.number().int().min(8).max(30).default(30),
    tasks: z.array(z.enum(SUBNET_TASKS)).min(1).default([...SUBNET_TASKS]),
  })
  .strict()
  .refine((p) => p.minPrefix <= p.maxPrefix, "minPrefix must not be larger than maxPrefix");

export const conversionParams = z.object({ kinds: z.array(z.enum(CONVERSION_KINDS)).min(1).default([...CONVERSION_KINDS]) }).strict();

export const ipv6Params = z.object({ tasks: z.array(z.enum(IPV6_TASKS)).min(1).default([...IPV6_TASKS]) }).strict();

export const cliParams = z.object({ scenarios: z.array(z.enum(CLI_SCENARIOS)).min(1).default([...CLI_SCENARIOS]) }).strict();

export const firewallParams = z.object({}).strict();

export const iosParams = z.object({ tasks: z.array(z.enum(IOS_TASKS)).min(1).default([...IOS_TASKS]) }).strict();

export const topologyParams = z.object({ tasks: z.array(z.enum(TOPOLOGY_TASKS)).min(1).default([...TOPOLOGY_TASKS]) }).strict();

/** Fact recall: "Which port does {prompt} use?" with the other items' answers as distractors. */
export const recallParams = z
  .object({
    question: short.refine((q) => q.includes("{prompt}"), "question must contain {prompt}"),
    /** Optional reverse direction, e.g. "Which protocol uses {answer}?". */
    reverseQuestion: short.refine((q) => q.includes("{answer}"), "reverseQuestion must contain {answer}").optional(),
    items: z
      .array(z.object({ prompt: short, answer: short, note: z.string().trim().max(500).optional() }).strict())
      .min(4)
      .max(300),
  })
  .strict()
  .superRefine((p, ctx) => {
    if (new Set(p.items.map((i) => i.answer)).size < 4) ctx.addIssue({ code: "custom", message: "Recall drills need at least four different answers" });
    const prompts = p.items.map((i) => i.prompt);
    if (new Set(prompts).size !== prompts.length) ctx.addIssue({ code: "custom", message: "Duplicate prompts" });
  });

/** Put steps in order. */
export const sequenceParams = z
  .object({
    sequences: z
      .array(
        z
          .object({ question: short, steps: z.array(short).min(3).max(12), note: z.string().trim().max(1000).optional() })
          .strict()
          .refine((s) => new Set(s.steps).size === s.steps.length, "Steps must be different from each other"),
      )
      .min(1)
      .max(50),
  })
  .strict();

type Generator<P> = (rng: Rng, params: P, count: number) => Problem[];

interface LabType<S extends z.ZodType> {
  title: string;
  /** True when problems and answers are computed, so there are no facts in the pack to review. */
  computed: boolean;
  params: S;
  generate: Generator<z.output<S>>;
}

const repeat = (count: number, make: (id: string) => Problem): Problem[] => {
  const out: Problem[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < count && i < count * 20; i++) {
    const p = make(`p${out.length + 1}`);
    const key = `${p.prompt}\n${p.exhibit ?? ""}\n${p.kind === "assign" ? JSON.stringify(p.diagram) : ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
};

const define = <S extends z.ZodType>(t: LabType<S>) => t;

export const LAB_TYPES = {
  subnetting: define({
    title: "Subnetting",
    computed: true,
    params: subnettingParams,
    generate: (rng, p, count) => repeat(count, (id) => subnetProblem(rng, p, id)),
  }),
  "number-conversion": define({
    title: "Binary and hex conversion",
    computed: true,
    params: conversionParams,
    generate: (rng, p, count) => repeat(count, (id) => conversionProblem(rng, p.kinds, id)),
  }),
  ipv6: define({
    title: "IPv6 addresses",
    computed: true,
    params: ipv6Params,
    generate: (rng, p, count) => repeat(count, (id) => ipv6Problem(rng, p.tasks, id)),
  }),
  "cli-output": define({
    title: "Read the output",
    computed: true,
    params: cliParams,
    generate: (rng, p, count) => repeat(count, (id) => cliProblem(rng, p.scenarios, id)),
  }),
  "firewall-rules": define({
    title: "Firewall rules",
    computed: true,
    params: firewallParams,
    generate: (rng, _p, count) => repeat(count, (id) => firewallProblem(rng, id)),
  }),
  "network-diagram": define({
    title: "Network diagram",
    computed: true,
    params: topologyParams,
    generate: (rng, p, count) => repeat(count, (id) => topologyProblem(rng, p.tasks, id)),
  }),
  "ios-output": define({
    title: "Cisco command output",
    computed: true,
    params: iosParams,
    generate: (rng, p, count) => repeat(count, (id) => iosProblem(rng, p.tasks, id)),
  }),
  recall: define({
    title: "Fact drill",
    computed: false,
    params: recallParams,
    generate: (rng, p, count) => {
      const chosen = shuffle(rng, p.items).slice(0, Math.min(count, p.items.length));
      return chosen.map((item, k) => {
        const reverse = p.reverseQuestion && rng() < 0.5;
        const note = item.note ? ` ${item.note}` : "";
        if (reverse) {
          const pool = [...new Set(p.items.filter((i) => i.answer !== item.answer).map((i) => i.prompt))];
          const choices = shuffle(rng, [item.prompt, ...shuffle(rng, pool).slice(0, 3)]);
          return {
            id: `p${k + 1}`,
            kind: "choice" as const,
            prompt: p.reverseQuestion!.replaceAll("{answer}", item.answer),
            choices,
            answerIndex: choices.indexOf(item.prompt),
            explanation: `${item.prompt}: ${item.answer}.${note}`,
          };
        }
        const pool = [...new Set(p.items.map((i) => i.answer).filter((a) => a !== item.answer))];
        const choices = shuffle(rng, [item.answer, ...shuffle(rng, pool).slice(0, 3)]);
        return {
          id: `p${k + 1}`,
          kind: "choice" as const,
          prompt: p.question.replaceAll("{prompt}", item.prompt),
          choices,
          answerIndex: choices.indexOf(item.answer),
          explanation: `${item.prompt}: ${item.answer}.${note}`,
        };
      });
    },
  }),
  sequence: define({
    title: "Put in order",
    computed: false,
    params: sequenceParams,
    generate: (rng, p, count) =>
      shuffle(rng, p.sequences)
        .slice(0, Math.min(count, p.sequences.length))
        .map((s, k) => ({
          id: `p${k + 1}`,
          kind: "order" as const,
          prompt: s.question,
          items: shuffleChanged(rng, s.steps),
          answer: s.steps,
          explanation: `${s.steps.map((x, i) => `${i + 1}. ${x}`).join("  ")}${s.note ? `\n\n${s.note}` : ""}`,
        })),
  }),
} as const;

export type LabTypeName = keyof typeof LAB_TYPES;
export const isLabType = (t: string): t is LabTypeName => Object.hasOwn(LAB_TYPES, t);

/** Validate a pack lab's params against its type. */
export function parseLabParams(labType: string, params: unknown): { ok: true; params: unknown } | { ok: false; error: string } {
  if (!isLabType(labType)) return { ok: false, error: `Unknown lab type "${labType}". Known types: ${Object.keys(LAB_TYPES).join(", ")}` };
  const r = LAB_TYPES[labType].params.safeParse(params ?? {});
  if (!r.success) return { ok: false, error: r.error.issues.map((i) => `${i.path.join(".") || "params"}: ${i.message}`).join("; ") };
  return { ok: true, params: r.data };
}

/** A round of problems. Params must already be valid (see parseLabParams). */
export function generateRound(labType: LabTypeName, params: unknown, count: number, rng: Rng = Math.random): Problem[] {
  const t = LAB_TYPES[labType];
  const parsed = t.params.parse(params ?? {});
  return (t.generate as Generator<unknown>)(rng, parsed, count);
}

/** How many problems a round can hold (data drills are limited by their items). */
export function maxRoundSize(labType: LabTypeName, params: unknown): number {
  if (labType === "recall") return recallParams.parse(params).items.length;
  if (labType === "sequence") return sequenceParams.parse(params).sequences.length;
  return Infinity;
}

