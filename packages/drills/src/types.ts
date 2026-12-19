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
  | (ProblemBase & { kind: "order"; /** Shown order (shuffled). */ items: string[]; /** Correct order. */ answer: string[] })
  | (ProblemBase & {
      kind: "assign";
      diagram: Diagram;
      /** Places to fill, each on a diagram node. */
      slots: Array<{ id: string; nodeId: string; label: string }>;
      /** Things to place (shuffled). */
      items: Array<{ id: string; label: string }>;
      /** True when one item may go in several slots (e.g. the same VLAN on several ports). */
      reusable: boolean;
      /** Item ids each slot accepts (several may be right, e.g. any free address in the subnet). */
      accepted: Record<string, string[]>;
      /** Why each slot's answer is right, shown after checking. */
      slotExplanations: Record<string, string>;
    });

/** A small network drawn in tiers (0 = top). Links join node ids. */
export interface Diagram {
  nodes: Array<{ id: string; kind: "router" | "switch" | "pc" | "server" | "cloud" | "firewall"; label: string; lines: string[]; tier: number }>;
  links: Array<[string, string]>;
}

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

export type Response =
  | { kind: "text"; value: string }
  | { kind: "choice"; index: number }
  | { kind: "order"; items: string[] }
  | { kind: "assign"; placements: Record<string, string | null> };

/** A random source in [0, 1). Seeded in tests. */
export type Rng = () => number;
