/**
 * A drill problem, ready to show. Everything needed to grade it travels with it, so problems can be
 * generated and checked in the browser (drills are self-practice; nothing here is secret).
 */
export type Problem =
  | (ProblemBase & {
      kind: "text";
      /** How a typed answer is compared. */
      match: TextMatch;
      /** The answer shown after checking. */
      answer: string;
      placeholder?: string;
    })
  | (ProblemBase & { kind: "choice"; choices: string[]; answerIndex: number })
  | (ProblemBase & { kind: "order"; /** Shown order (shuffled). */ items: string[]; /** Correct order. */ answer: string[] });

interface ProblemBase {
  /** Unique within a round. */
  id: string;
  prompt: string;
  /** Preformatted exhibit shown above the question (command output, a rule table). */
  exhibit?: string;
  /** Worked explanation shown after answering. */
  explanation: string;
}

export type TextMatch =
  | { type: "ipv4"; value: string }
  | { type: "int"; value: number }
  | { type: "prefix"; value: number }
  | { type: "binary"; value: number }
  | { type: "hex"; value: number }
  | { type: "ipv6-canonical"; value: string }
  | { type: "ipv6-full"; value: string }
  | { type: "text"; accepted: string[] };

export type Response = { kind: "text"; value: string } | { kind: "choice"; index: number } | { kind: "order"; items: string[] };

/** A random source in [0, 1). Seeded in tests. */
export type Rng = () => number;
