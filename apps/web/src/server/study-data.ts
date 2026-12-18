import "server-only";
import { dailySeries, localDateKey } from "@certforge/core";
import { db } from "./db";
import { deckStats } from "./flashcards";
import { getDashboard, type DashboardData, type ObjectiveView } from "./learner";

/**
 * Data for Home, Study and Progress. Everything here is read from what CertForge already
 * records: objectives, lessons, resources, practice answers and logged study time. Nothing is estimated
 * that the app cannot back up.
 */

export interface DayActivity {
  date: string;
  minutes: number;
  answered: number;
  correct: number;
}

/** Logged minutes plus practice answers per local day, oldest first. */
export async function getDailyActivity(userId: string, enrollmentId: string, tz: string, now: Date, days: number): Promise<DayActivity[]> {
  const since = new Date(now.getTime() - (days + 1) * 86_400_000);
  const [activities, attempts] = await Promise.all([
    db().studyActivity.findMany({ where: { userId, occurredAt: { gte: since } }, select: { occurredAt: true, minutes: true } }),
    db().questionAttempt.findMany({ where: { enrollmentId, answeredAt: { gte: since } }, select: { answeredAt: true, correct: true } }),
  ]);
  const series = dailySeries(activities.map((a) => ({ occurredAt: a.occurredAt, minutes: a.minutes })), tz, now, days);
  const byDay = new Map(series.map((d) => [d.date, { date: d.date, minutes: d.minutes, answered: 0, correct: 0 }]));
  for (const a of attempts) {
    const day = byDay.get(localDateKey(a.answeredAt, tz));
    if (!day) continue;
    day.answered += 1;
    if (a.correct) day.correct += 1;
  }
  return [...byDay.values()];
}

export interface PlanItem {
  kind: "lesson" | "resource" | "practice" | "flashcards";
  title: string;
  detail: string;
  href: string;
  done: boolean;
  external?: boolean;
}

export interface ResourceCard {
  id: string;
  title: string;
  provider: string;
  format: string;
  cost: string;
  minutes: number | null;
  url: string;
  objectiveKey: string | null;
}

export interface RecentItem {
  at: Date;
  title: string;
  detail: string;
  kind: "study" | "practice";
}

export interface HomeData {
  dash: DashboardData;
  focus: ObjectiveView | null;
  focusDomainTitle: string | null;
  focusIsContinue: boolean;
  focusLesson: { key: string; title: string; minutes: number; read: boolean } | null;
  plan: PlanItem[];
  resources: ResourceCard[];
  daily: DayActivity[];
  recent: RecentItem[];
  lessonMinutesLeft: number;
  questionTotals: { answered: number; correct: number; distinct: number; pool: number };
  enrollments: Array<{ packRowId: string; name: string; examCode: string; active: boolean }>;
  domainTitles: Map<string, string>;
}

export async function getHome(userId: string, now = new Date()): Promise<HomeData | null> {
  const dash = await getDashboard(userId, now);
  if (!dash) return null;
  const { study } = dash;
  const enrollmentId = study.enrollment.id;
  const all = study.domains.flatMap((d) => d.objectives);
  const focus = dash.continueObjective ?? dash.nextObjective ?? all[0] ?? null;
  const domainTitles = new Map(study.domains.map((d) => [d.key, d.title]));
  const focusDomain = focus ? study.domains.find((d) => d.objectives.some((o) => o.id === focus.id)) : undefined;

  const d = db();
  const [lessons, resources, focusQuestions, attemptAgg, distinct, pool, enrollments, recentAttempts] = await Promise.all([
    d.packLesson.findMany({
      where: { packRowId: study.pack.id, retiredAt: null },
      orderBy: { sortOrder: "asc" },
      select: { id: true, key: true, title: true, estimatedMinutes: true, objectives: { select: { objectiveId: true } }, reads: { where: { enrollmentId }, select: { id: true } } },
    }),
    d.packResource.findMany({
      where: { packRowId: study.pack.id, retiredAt: null },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true, title: true, provider: true, format: true, cost: true, estimatedMinutes: true, url: true,
        objectives: { select: { objectiveId: true } },
        completions: { where: { enrollmentId }, select: { id: true } },
      },
    }),
    focus
      ? d.packQuestion.findMany({
          where: { packRowId: study.pack.id, retiredAt: null, objectives: { some: { objectiveId: focus.id } } },
          select: { id: true, attempts: { where: { enrollmentId }, select: { id: true }, take: 1 } },
        })
      : Promise.resolve([]),
    d.questionAttempt.groupBy({ by: ["correct"], where: { enrollmentId }, _count: { _all: true } }),
    d.questionAttempt.findMany({ where: { enrollmentId }, distinct: ["questionId"], select: { questionId: true } }),
    d.packQuestion.count({ where: { packRowId: study.pack.id, retiredAt: null } }),
    d.enrollment.findMany({ where: { userId, pack: { enabled: true } }, select: { id: true, packRowId: true, pack: { select: { name: true, examCode: true } } } }),
    d.questionAttempt.findMany({ where: { enrollmentId }, orderBy: { answeredAt: "desc" }, take: 200, select: { answeredAt: true, correct: true } }),
  ]);

  const lesson = focus ? lessons.find((l) => l.objectives.some((o) => o.objectiveId === focus.id)) : undefined;
  const focusLesson = lesson ? { key: lesson.key, title: lesson.title, minutes: lesson.estimatedMinutes, read: lesson.reads.length > 0 } : null;
  const lessonMinutesLeft = lessons.filter((l) => l.reads.length === 0).reduce((s, l) => s + l.estimatedMinutes, 0);

  const objectiveKey = new Map(all.map((o) => [o.id, o.key]));
  const toCard = (r: (typeof resources)[number]): ResourceCard => ({
    id: r.id, title: r.title, provider: r.provider, format: r.format, cost: r.cost, minutes: r.estimatedMinutes, url: r.url,
    objectiveKey: r.objectives[0] ? (objectiveKey.get(r.objectives[0].objectiveId) ?? null) : null,
  });
  const focusResource = focus ? resources.find((r) => r.objectives.some((o) => o.objectiveId === focus.id) && r.completions.length === 0) : undefined;
  const domainObjectiveIds = new Set(focusDomain?.objectives.map((o) => o.id) ?? []);
  const recommended = resources
    .filter((r) => r.id !== focusResource?.id && r.completions.length === 0 && r.objectives.some((o) => domainObjectiveIds.has(o.objectiveId)))
    .slice(0, 4)
    .map(toCard);

  const tried = focusQuestions.filter((q) => q.attempts.length > 0).length;
  const plan: PlanItem[] = [];
  if (focus && focusLesson) {
    plan.push({ kind: "lesson", title: `Read: ${focusLesson.title}`, detail: `${focusLesson.minutes} min lesson`, href: `/learn/${focus.key}/lessons/${focusLesson.key}`, done: focusLesson.read });
  }
  if (focusResource) {
    plan.push({
      kind: "resource",
      title: `${focusResource.format === "video" ? "Watch" : "Open"}: ${focusResource.title}`,
      detail: [focusResource.provider, focusResource.estimatedMinutes ? `${focusResource.estimatedMinutes} min` : null, focusResource.cost].filter(Boolean).join(" · "),
      href: focusResource.url,
      external: true,
      done: false,
    });
  }
  if (focus && focusQuestions.length > 0) {
    plan.push({
      kind: "practice",
      title: `Practise ${focus.key}`,
      detail: `${tried} of ${focusQuestions.length} questions tried`,
      href: `/practice?objective=${encodeURIComponent(focus.key)}`,
      done: tried === focusQuestions.length,
    });
  }

  const cards = await deckStats(study, null, now);
  if (cards.total > 0) {
    const toDo = cards.due + cards.newLeft;
    plan.push({
      kind: "flashcards",
      title: toDo ? `Review ${toDo} flashcard${toDo === 1 ? "" : "s"}` : "Flashcards: all caught up",
      detail: toDo ? [cards.due ? `${cards.due} due` : null, cards.newLeft ? `${cards.newLeft} new` : null].filter(Boolean).join(" · ") : `${cards.reviewedToday} reviewed today`,
      href: "/flashcards",
      done: toDo === 0,
    });
  }

  const tz = study.profile.timezone;
  const daily = await getDailyActivity(userId, enrollmentId, tz, now, 182);

  // Recent activity: logged study sessions, and practice answers grouped by day.
  const recent: RecentItem[] = dash.recentActivity.map((a) => ({
    at: a.occurredAt,
    title: a.objective ? `${a.objective.key} ${a.objective.title}` : "Study session",
    detail: `${a.minutes} min · ${a.kind.replace("_", " ")}${a.source === "automatic" ? " · tracked automatically" : ""}`,
    kind: "study" as const,
  }));
  const practiceDays = new Map<string, { at: Date; answered: number; correct: number }>();
  for (const a of recentAttempts) {
    const key = localDateKey(a.answeredAt, tz);
    const day = practiceDays.get(key) ?? { at: a.answeredAt, answered: 0, correct: 0 };
    day.answered += 1;
    if (a.correct) day.correct += 1;
    practiceDays.set(key, day);
  }
  for (const day of practiceDays.values()) {
    recent.push({ at: day.at, title: "Practice questions", detail: `${day.answered} answered · ${day.correct} right`, kind: "practice" });
  }
  recent.sort((a, b) => b.at.getTime() - a.at.getTime());

  const answered = attemptAgg.reduce((s, g) => s + g._count._all, 0);
  const correct = attemptAgg.find((g) => g.correct)?._count._all ?? 0;

  return {
    dash,
    focus,
    focusDomainTitle: focusDomain?.title ?? null,
    focusIsContinue: !!dash.continueObjective && focus?.id === dash.continueObjective.id,
    focusLesson,
    plan,
    resources: recommended,
    daily,
    recent: recent.slice(0, 6),
    lessonMinutesLeft,
    questionTotals: { answered, correct, distinct: distinct.length, pool },
    enrollments: enrollments.map((e) => ({ packRowId: e.packRowId, name: e.pack.name, examCode: e.pack.examCode, active: e.id === enrollmentId })),
    domainTitles,
  };
}

/** Per-objective detail for the certification page: lessons, resources, questions and the learner's results. */
export async function getCertificationDetail(packRowId: string, enrollmentId: string) {
  const d = db();
  const [lessons, resources, questions] = await Promise.all([
    d.packLesson.findMany({
      where: { packRowId, retiredAt: null },
      orderBy: { sortOrder: "asc" },
      select: { key: true, title: true, estimatedMinutes: true, objectives: { select: { objective: { select: { key: true } } } }, reads: { where: { enrollmentId }, select: { id: true } } },
    }),
    d.packResource.findMany({
      where: { packRowId, retiredAt: null },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true, title: true, provider: true, format: true, cost: true, estimatedMinutes: true, url: true,
        objectives: { select: { objective: { select: { key: true } } } },
        completions: { where: { enrollmentId }, select: { id: true } },
      },
    }),
    d.packQuestion.findMany({
      where: { packRowId, retiredAt: null },
      select: { objectives: { select: { objective: { select: { key: true } } } }, attempts: { where: { enrollmentId }, orderBy: { answeredAt: "desc" }, take: 1, select: { correct: true } } },
    }),
  ]);
  const perObjective = new Map<string, { lessons: typeof lessons; resources: typeof resources; questions: number; tried: number; rightLatest: number }>();
  const slot = (key: string) => {
    let s = perObjective.get(key);
    if (!s) perObjective.set(key, (s = { lessons: [], resources: [], questions: 0, tried: 0, rightLatest: 0 }));
    return s;
  };
  for (const l of lessons) for (const o of l.objectives) slot(o.objective.key).lessons.push(l);
  for (const r of resources) for (const o of r.objectives) slot(o.objective.key).resources.push(r);
  for (const q of questions) {
    for (const o of q.objectives) {
      const s = slot(o.objective.key);
      s.questions += 1;
      if (q.attempts[0]) {
        s.tried += 1;
        if (q.attempts[0].correct) s.rightLatest += 1;
      }
    }
  }
  const lessonMinutesLeft = lessons.filter((l) => l.reads.length === 0).reduce((s, l) => s + l.estimatedMinutes, 0);
  return { perObjective, resources, lessonMinutesLeft, lessonCount: lessons.length, lessonsRead: lessons.filter((l) => l.reads.length > 0).length };
}
