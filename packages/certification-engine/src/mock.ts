/**
 * Mock exam question selection. Pure: the caller passes the question pool with each question's domain
 * and the learner's history; this returns which questions to serve.
 *
 * - Questions per domain follow the exam's domain weights (largest-remainder rounding). If a domain has
 *   too few questions, its leftover seats go to the other domains, again by weight.
 * - Within a domain: questions never answered come first, then the ones answered longest ago.
 * - The result is shuffled so domains are mixed, as on the real exam.
 */

export interface MockPoolQuestion {
  id: string;
  domainKey: string;
  /** Last time this learner answered it, or null if never. */
  lastAnsweredAt: Date | null;
}

export interface MockDomain {
  key: string;
  weight: number;
}

export interface MockSelection {
  questionIds: string[];
  unseenCount: number;
  perDomain: Record<string, number>;
}

export function allocateSeats(domains: MockDomain[], available: Record<string, number>, size: number): Record<string, number> {
  const seats: Record<string, number> = Object.fromEntries(domains.map((d) => [d.key, 0]));
  let remaining = Math.min(size, domains.reduce((s, d) => s + (available[d.key] ?? 0), 0));
  // Repeat: share the remaining seats among domains that still have questions.
  while (remaining > 0) {
    const open = domains.filter((d) => (available[d.key] ?? 0) - seats[d.key]! > 0 && d.weight > 0);
    const pool = open.length ? open : domains.filter((d) => (available[d.key] ?? 0) - seats[d.key]! > 0);
    if (pool.length === 0) break;
    const totalWeight = pool.reduce((s, d) => s + Math.max(d.weight, 0), 0) || pool.length;
    const raw = pool.map((d) => ({ d, exact: (remaining * (totalWeight === pool.length && pool.every((p) => p.weight <= 0) ? 1 : Math.max(d.weight, 0))) / totalWeight }));
    const give = raw.map((r) => ({ ...r, n: Math.floor(r.exact) }));
    let left = remaining - give.reduce((s, g) => s + g.n, 0);
    for (const g of [...give].sort((a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)) || b.d.weight - a.d.weight)) {
      if (left <= 0) break;
      g.n += 1;
      left -= 1;
    }
    let placed = 0;
    for (const g of give) {
      const room = (available[g.d.key] ?? 0) - seats[g.d.key]!;
      const n = Math.min(g.n, room);
      seats[g.d.key]! += n;
      placed += n;
    }
    remaining -= placed;
    if (placed === 0) break;
  }
  return seats;
}

export function selectMockQuestions(pool: MockPoolQuestion[], domains: MockDomain[], size: number, random: () => number = Math.random): MockSelection {
  const byDomain = new Map<string, MockPoolQuestion[]>();
  for (const q of pool) byDomain.set(q.domainKey, [...(byDomain.get(q.domainKey) ?? []), q]);
  const available = Object.fromEntries([...byDomain].map(([k, v]) => [k, v.length]));
  const seats = allocateSeats(domains, available, size);

  const chosen: MockPoolQuestion[] = [];
  for (const [key, n] of Object.entries(seats)) {
    const qs = shuffle(byDomain.get(key) ?? [], random).sort((a, b) => {
      if (!a.lastAnsweredAt !== !b.lastAnsweredAt) return a.lastAnsweredAt ? 1 : -1; // unseen first
      return (a.lastAnsweredAt?.getTime() ?? 0) - (b.lastAnsweredAt?.getTime() ?? 0); // then oldest first
    });
    chosen.push(...qs.slice(0, n));
  }
  const mixed = shuffle(chosen, random);
  return { questionIds: mixed.map((q) => q.id), unseenCount: mixed.filter((q) => !q.lastAnsweredAt).length, perDomain: seats };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Exam length for a mock of `questions` questions, scaled from the real exam's pace. */
export function mockTimeLimitMinutes(questions: number, exam: { durationMinutes?: number | undefined; maxQuestions?: number | undefined }): number {
  const perQuestion = exam.durationMinutes && exam.maxQuestions ? exam.durationMinutes / exam.maxQuestions : 1;
  return Math.max(5, Math.round(questions * perQuestion));
}
