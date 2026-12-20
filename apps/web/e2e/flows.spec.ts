import { expect, test, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";

/**
 * Core Phase 1 flows against a fresh instance (scripts/e2e.ts). Tests run in order and share state:
 * setup → onboarding → dashboard → study logging → invites → isolation → admin → packs → mobile.
 */
test.describe.configure({ mode: "serial" });

const ADMIN = { username: "avery", password: "correct horse battery 1" };
const LEARNER = { name: "Lee Learner", username: "lee", email: "lee@example.test", password: "another long password 2" };
const SHOTS = "../../test-results/screenshots";
mkdirSync(SHOTS, { recursive: true });

let inviteLink = "";

/**
 * Each test signs in from its own documentation-range client address, so the per-IP sign-in limit
 * (5 a minute) applies per test rather than across the whole run. The limiter itself is tested separately.
 */
let clientNo = 0;
async function signIn(page: Page, identifier: string, password: string) {
  clientNo += 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `192.0.2.${clientNo}` });
  await page.goto("/sign-in");
  await page.getByLabel("Email or username").fill(identifier);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/sign-in/);
}

test("fresh instance sends everyone to setup, which asks only for a username and password", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/setup$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/setup$/);
  await expect(page.getByLabel("Setup token")).toHaveCount(0); // no token unless CERTFORGE_SETUP_TOKEN is set
  await page.getByLabel("Username").fill(ADMIN.username);
  await page.getByLabel("Password", { exact: true }).fill(ADMIN.password);
  await page.getByLabel("Confirm password").fill("something else entirely");
  await page.getByRole("button", { name: "Create administrator" }).click();
  await expect(page.getByText("The passwords do not match")).toBeVisible();
  await expect(page.getByLabel("Username")).toHaveValue(ADMIN.username);
});

test("first administrator completes setup and onboarding", async ({ page }) => {
  await page.goto("/setup");
  await page.getByLabel("Username").fill(ADMIN.username);
  await page.getByLabel("Password", { exact: true }).fill(ADMIN.password);
  await page.getByLabel("Confirm password").fill(ADMIN.password);
  // Email left empty: the account works with the username alone.
  await page.getByRole("button", { name: "Create administrator" }).click();

  // Setup installs every bundled pack (nine plus the test pack) before continuing, which takes a few seconds.
  await expect(page).toHaveURL(/\/onboarding$/, { timeout: 30_000 });
  const next = page.getByRole("button", { name: "Next" });

  // Step 1: certification. Both bundled packs were installed during setup.
  await expect(page.getByText("Step 1 of 5")).toBeVisible();
  await expect(page.getByRole("radio", { name: /N10-009/ })).toBeVisible();
  await expect(page.getByRole("radio", { name: /EX-100/ })).toBeVisible();
  await page.getByRole("radio", { name: /CompTIA Network\+/ }).check();
  await page.screenshot({ path: `${SHOTS}/onboarding-step1.png`, fullPage: true });
  await next.click();

  // Step 2: experience.
  await page.getByRole("radio", { name: /Working IT professional/ }).check();
  await next.click();

  // Step 3: prior certifications need an explicit answer (a selection or "None yet").
  await next.click();
  await expect(page.getByText("Pick the certifications you hold, or None yet.")).toBeVisible();
  const none = page.getByRole("checkbox", { name: "None yet" });
  const aPlus = page.getByRole("checkbox", { name: "CompTIA A+" });
  await page.locator("label", { hasText: /^None yet$/ }).click();
  await expect(none).toBeChecked();
  await page.getByText("CompTIA A+", { exact: true }).click(); // choosing one clears "None yet"
  await expect(aPlus).toBeChecked();
  await expect(none).not.toBeChecked();
  await page.getByText("Cisco CCNA", { exact: true }).click();
  await page.screenshot({ path: `${SHOTS}/onboarding-step3.png`, fullPage: true });
  await next.click();

  // Step 4: schedule.
  await page.getByLabel("Target exam date").fill("2027-03-15");
  await page.getByLabel("Timezone").selectOption("America/Chicago");
  await next.click();

  // Step 5: the plan summary reflects every answer, and going back keeps them.
  await expect(page.getByText("Step 5 of 5")).toBeVisible();
  const plan = page.locator("dl");
  await expect(plan.getByText("CompTIA A+, Cisco CCNA")).toBeVisible();
  await expect(plan.getByText(/^2027-03-15/)).toBeVisible();
  await expect(plan.getByText("Working IT professional")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Target exam date")).toHaveValue("2027-03-15");
  await expect(page.getByLabel("Timezone")).toHaveValue("America/Chicago");
  await next.click();
  await page.screenshot({ path: `${SHOTS}/onboarding.png`, fullPage: true });
  await page.getByRole("button", { name: "Start studying" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText(/^Good (morning|afternoon|evening), avery$/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("N10-009").first()).toBeVisible();
  // Honest empty states: no fabricated numbers.
  await expect(page.getByText("Not enough evidence yet")).toBeVisible();
  await expect(page.getByText("0 active days · 0 min logged · 0 questions")).toBeVisible();
  await expect(page.getByText("0 of 25 objectives done").first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/dashboard-empty.png`, fullPage: true });
});

test("setup cannot be repeated", async ({ page }) => {
  await page.goto("/setup");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("logging study time and completing an objective update the dashboard", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.getByRole("button", { name: "Log study time" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Minutes").fill("40");
  await dialog.getByLabel("Activity").selectOption("video");
  const objectiveValue = await dialog.locator('select[name="objectiveId"] option', { hasText: /^1\.4 / }).getAttribute("value");
  await dialog.getByLabel("Objective").selectOption(objectiveValue!);
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  await expect(page.getByText("40 min logged")).toBeVisible();
  await expect(page.getByText(/1-day streak/)).toBeVisible();
  await expect(page.getByText("1 in progress").first()).toBeVisible();

  await page.goto("/learn/1.4");
  await expect(page.getByRole("heading", { name: /1\.4/ })).toBeVisible();
  await page.getByRole("button", { name: "Completed" }).click();
  await expect(page.getByRole("button", { name: "Completed" })).toHaveAttribute("aria-pressed", "true");

  await page.goto("/dashboard");
  await expect(page.getByText("1 of 25 objectives done").first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/dashboard-activity.png`, fullPage: true });
});

test("study material: each objective links verified resources and tracks what you've watched", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/learn");
  // Course-wide material sits above the domains; objectives show how much of their material is done.
  await expect(page.getByRole("heading", { name: "Start here" })).toBeVisible();
  await expect(page.getByRole("link", { name: /free N10-009 Network\+ training course/ })).toHaveAttribute("href", /^https:\/\/www\.professormesser\.com\//);

  await page.goto("/learn/1.1");
  await expect(page.getByRole("heading", { name: "Videos and links" })).toBeVisible();
  const video = page.getByRole("link", { name: /Understanding the OSI Model/ });
  await expect(video).toHaveAttribute("href", "https://www.professormesser.com/network-plus/n10-009/n10-009-video/understanding-the-osi-model-n10-009/");
  await expect(video).toHaveAttribute("target", "_blank");
  await expect(video).toHaveAttribute("rel", /noopener/);
  await expect(page.getByText("0 of 1 done")).toBeVisible();

  const box = page.getByRole("checkbox", { name: /Understanding the OSI Model/ });
  await expect(box).toHaveAttribute("aria-checked", "false");
  await box.click();
  await expect(page.getByText("1 of 1 done")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Understanding the OSI Model/ })).toHaveAttribute("aria-checked", "true");
  // Watching material starts the objective (never completes it).
  await expect(page.getByRole("button", { name: "In progress" })).toHaveAttribute("aria-pressed", "true");
  // Ticking a video adds its length to study time automatically (14 min for this one).
  await expect(page.getByText("auto", { exact: true })).toBeVisible();
  await expect(page.getByText("14 min logged on this objective")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/objective-study-material.png`, fullPage: true });

  await page.goto("/learn?tab=curriculum");
  await expect(page.getByText("1/1 watched").first()).toBeVisible();
});

test("lessons: an objective links its lesson, which says it was drafted with AI and reviewed, and can be marked read", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/learn/1.1");
  await expect(page.getByRole("heading", { name: "Lesson" })).toBeVisible();
  await page.getByRole("link", { name: "The OSI model, layer by layer" }).click();
  await expect(page).toHaveURL(/\/learn\/1\.1\/lessons\/lesson-1-1$/);
  await expect(page.getByRole("heading", { level: 1, name: "The OSI model, layer by layer" })).toBeVisible();
  await expect(page.getByText("Drafted with AI and reviewed by a person.")).toBeVisible();
  await expect(page.getByText("not yet reviewed", { exact: false })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Exam tips" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/lesson.png`, fullPage: true });
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByRole("button", { name: "Read" })).toHaveAttribute("aria-pressed", "true");
});

test("study tracker: a minute spent on a lesson is counted automatically", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/learn/1.1/lessons/lesson-1-1");
  const pill = page.getByRole("status").filter({ hasText: "Tracking study time" });
  await expect(pill).toBeVisible();
  const before = Number((await pill.textContent())!.match(/(\d+) min today/)![1]);
  await page.mouse.wheel(0, 400);
  await expect(pill).toContainText(`${before + 1} min today`, { timeout: 80_000 });
  // The minute shows up on the objective's study sessions as an automatic entry.
  await page.goto("/learn/1.1");
  await expect(page.getByText("reading", { exact: true })).toBeVisible();
});

test("practice: answer a question, get graded with an explanation, and it counts on the objective", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/practice?mode=quick&objective=1.2");
  await expect(page.getByRole("heading", { level: 1, name: "Check what you know" })).toBeVisible();
  // Pack questions are reviewed, so no "not yet reviewed" label.
  await expect(page.getByText("Check answer")).toBeVisible();
  await expect(page.getByText("AI-drafted, not yet reviewed by a person")).toHaveCount(0);
  const check = page.getByRole("button", { name: "Check answer" });
  await expect(check).toBeDisabled();
  await page.screenshot({ path: `${SHOTS}/practice-question.png`, fullPage: true });

  // Answer whatever type was served (order is random): any valid answer will do.
  const main = page.locator("main");
  if (await main.getByRole("checkbox").count()) {
    const boxes = main.getByRole("checkbox");
    await boxes.nth(0).check();
    await boxes.nth(1).check();
  } else if (await main.getByRole("radio").count()) {
    await main.getByRole("radio").first().check();
  } else if (await main.getByRole("button", { name: /^Move ".*" down$/ }).count()) {
    await main.getByRole("button", { name: /^Move ".*" down$/ }).first().click();
  } else if ((await main.locator("fieldset select").count()) > 0) {
    const selects = main.locator("fieldset select");
    for (let i = 0; i < (await selects.count()); i++) await selects.nth(i).selectOption({ index: 1 });
  } else {
    await main.getByLabel("Your answer").fill("an answer");
  }
  await expect(check).toBeEnabled();
  await check.click();
  await expect(main.getByRole("status").filter({ hasText: /^(Correct|Partly correct|Not quite)/ })).toBeVisible();
  await expect(page.getByText(/This session: [01] of 1 correct\./)).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/practice-feedback.png`, fullPage: true });
  await page.getByRole("button", { name: "Next question" }).click();
  await expect(page.getByRole("button", { name: "Check answer" })).toBeVisible();

  await page.goto("/learn/1.2");
  await expect(page.getByText(/^1 of 6 questions tried/)).toBeVisible();
  await expect(page.getByRole("button", { name: "In progress" })).toHaveAttribute("aria-pressed", "true");
});

test("practice: ordering questions can be answered by dragging", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  // 5.1 has one ordering question among six; skip forward until it is served.
  await page.goto("/practice?mode=quick&objective=5.1");
  const handles = page.getByRole("button", { name: /^Drag "/ });
  await expect(page.getByRole("button", { name: "Check answer" })).toBeVisible(); // first question loaded
  for (let i = 0; i < 6 && !(await handles.count()); i++) {
    const main = page.locator("main");
    if (await main.getByRole("radio").count()) await main.getByRole("radio").first().check();
    else if (await main.getByRole("checkbox").count()) {
      await main.getByRole("checkbox").nth(0).check();
      await main.getByRole("checkbox").nth(1).check();
    } else if (await main.locator("fieldset select").count()) {
      const selects = main.locator("fieldset select");
      for (let k = 0; k < (await selects.count()); k++) await selects.nth(k).selectOption({ index: 1 });
    } else await main.getByLabel("Your answer").fill("x");
    await page.getByRole("button", { name: "Check answer" }).click();
    await page.getByRole("button", { name: "Next question" }).click();
    await expect(page.getByRole("button", { name: "Check answer" })).toBeVisible();
  }
  await expect(handles.first()).toBeVisible();
  const items = page.locator("main ol > li");
  const before = await items.allInnerTexts();
  // Drag the first item below the last one with the mouse.
  const from = await handles.first().boundingBox();
  const to = await items.last().boundingBox();
  await page.mouse.move(from!.x + from!.width / 2, from!.y + from!.height / 2);
  await page.mouse.down();
  await page.mouse.move(from!.x + 10, from!.y + 20, { steps: 5 });
  await page.mouse.move(to!.x + 40, to!.y + to!.height - 4, { steps: 15 });
  await page.mouse.up();
  const after = await items.allInnerTexts();
  const label = (t: string) => t.replace(/^\d+\.\s*/, "").trim();
  expect(label(after.at(-1)!)).toBe(label(before[0]!));
  await page.screenshot({ path: `${SHOTS}/practice-ordering.png`, fullPage: true });
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.locator("main").getByRole("status").filter({ hasText: /^(Correct|Partly correct|Not quite)/ })).toBeVisible();
});

test("mock exam: timed, resumable after a reload, handed in when time runs out, and listed on Progress", async ({ page }) => {
  test.setTimeout(120_000);
  // A fake browser clock lets the test run out the 30 minutes; the server keeps real time.
  await page.clock.install();
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/practice?mode=mock");
  await expect(page.getByRole("heading", { name: "Take a mock exam" })).toBeVisible();
  await expect(page.getByText("Short: 30 questions, 30 min")).toBeVisible();
  await expect(page.getByText("Full length: 90 questions, 90 min")).toBeVisible();
  await page.getByRole("button", { name: "Start the clock" }).click();
  const exam = page.getByRole("dialog", { name: "Mock exam" });
  await expect(exam.getByText("Question 1", { exact: false }).first()).toBeVisible();
  await expect(exam.getByLabel(/^Time left (30:00|29:\d\d)$/)).toBeVisible();

  // Leaving and coming back: the clock kept running and the exam can be resumed.
  await page.reload();
  await expect(page.getByText(/You have a mock exam in progress, (30:00|29:\d\d) left/)).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(exam.getByText("Question 1", { exact: false }).first()).toBeVisible();
  for (let i = 0; i < 3; i++) {
    const option = exam.locator("fieldset label").first();
    if (await option.count()) await option.click();
    await exam.getByRole("button", { name: "Next question" }).click();
  }

  // Time runs out: the answers are handed in without asking.
  await page.clock.fastForward("30:30");
  await expect(page.getByRole("heading", { name: "Mock exam result" })).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/^Counted towards your readiness: \d+ of 30 questions were new to you\.$/)).toBeVisible();
  await expect(page.getByText("Not answered, so it counted as wrong. Explanation").first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/app-desktop-mock-result.png`, fullPage: true });

  // It is on Progress and feeds the readiness estimate.
  await page.goto("/progress");
  const row = page.getByRole("row").filter({ hasText: "Counted" });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(/\d+ of 30/);
  await expect(page.getByText(/Recency-weighted average of your last 1 qualifying mock exam/)).toBeVisible();
});

test("diagnostic: one question per objective; missed objectives are listed with links; not a mock score", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/practice?mode=mock");
  await page.getByText(/^Diagnostic: 25 questions/).click();
  await expect(page.getByText(/one question from every objective/)).toBeVisible();
  await page.getByRole("button", { name: "Start the clock" }).click();
  const exam = page.getByRole("dialog", { name: "Mock exam" });
  await expect(exam.getByText("Question 1", { exact: false }).first()).toBeVisible();
  // Hand in blank: every objective's question counts as missed, so all of them are listed.
  await exam.getByRole("button", { name: "Hand in or leave this exam" }).click();
  await page.getByRole("button", { name: "Hand in", exact: true }).last().click();
  await expect(page.getByRole("heading", { name: "Diagnostic result" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { name: /^Start with these 25 objectives$/ })).toBeVisible();
  await expect(page.locator("div").filter({ has: page.getByRole("heading", { name: /^Start with these/ }) }).last().getByRole("link", { name: /^1\.1 / })).toHaveAttribute("href", "/learn/1.1");
  await expect(page.getByText(/Diagnostics don't count as a mock exam score/)).toBeVisible();
});

test("flashcards: your own card comes first, ratings reschedule, keyboard works, and reviews persist", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/flashcards");
  await expect(page.getByRole("heading", { name: "Flashcards", level: 1 })).toBeVisible();
  await expect(page.getByText("250 cards, 250 not studied yet.", { exact: false })).toBeVisible();

  await page.getByLabel("Front (the prompt)").fill("Which port does my lab syslog server listen on?");
  await page.getByLabel("Back (the answer)").fill("UDP 514 in my lab.");
  await page.getByLabel("Objective (optional)").selectOption("3.2");
  await page.getByRole("button", { name: "Add card" }).click();
  await expect(page.getByText("Card added.", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "Review 20 cards" }).click();
  const review = page.getByRole("region", { name: "Flashcard review" });
  await expect(review.getByText("Which port does my lab syslog server listen on?")).toBeVisible();
  await expect(review.getByText("Your card")).toBeVisible();
  await review.getByRole("button", { name: "Show answer" }).click();
  await expect(review.getByText("UDP 514 in my lab.")).toBeVisible();
  await expect(review.getByRole("button", { name: /^Again again in 1 min$/ })).toBeVisible();
  await review.getByRole("button", { name: /^Again/ }).click();

  // A pack card next (reviewed, so no warning label); Space and 3 work from the keyboard.
  await expect(review.getByText("19 left")).toBeVisible();
  await expect(review.getByText("New", { exact: true })).toBeVisible();
  await expect(review.getByText("AI-drafted, not reviewed")).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(review.getByRole("button", { name: /^Good again in \d+ d$/ })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/app-desktop-flashcards.png` });
  await page.keyboard.press("3");
  await expect(review.getByText("18 left")).toBeVisible();
  await review.getByRole("button", { name: "Stop" }).click();

  await page.reload();
  const reviewedToday = page.locator("dl div").filter({ hasText: "Reviewed today" });
  await expect(reviewedToday.locator("dd")).toHaveText("2");
  await expect(page.getByText("251 cards, 249 not studied yet.", { exact: false })).toBeVisible();

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: /^Delete card: Which port does my lab syslog/ }).click();
  await expect(page.getByText("Which port does my lab syslog server listen on?")).toHaveCount(0);

  await page.goto("/dashboard");
  await expect(page.getByRole("link", { name: /Review 19 flashcards/ })).toBeVisible();
});

test("practice by domain, practice history and the readiness trend", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);

  // A domain linked from Progress preselects that domain; every question comes from it.
  await page.goto("/practice?domain=2.0");
  await expect(page.getByLabel("Questions from")).toHaveValue("d:2.0");
  await page.locator("label", { hasText: /^20 questions$/ }).click();
  await page.getByRole("button", { name: "Start" }).click();
  const set = page.getByRole("dialog", { name: "Practice set" });
  for (let i = 0; i < 20; i++) {
    await expect(set.getByText(/Objective 2\.\d/).first()).toBeVisible();
    const option = set.locator("fieldset label").first();
    if (await option.count()) await option.click();
    if (i < 19) await set.getByRole("button", { name: "Next question" }).click();
  }
  await set.getByRole("button", { name: "Finish and check" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Finish and check" }).click();
  await expect(page.getByRole("button", { name: "Review incorrect answers" })).toBeVisible({ timeout: 30_000 });

  // History lists those answers, newest first, and filters to the wrong ones.
  await page.goto("/practice");
  await page.getByRole("link", { name: "Practice history" }).click();
  await expect(page.getByRole("heading", { name: "Practice history", level: 1 })).toBeVisible();
  const rows = page.locator("tbody tr");
  expect(await rows.count()).toBeGreaterThanOrEqual(5);
  await expect(rows.first().getByRole("link", { name: /^2\.\d$/ })).toBeVisible();
  await page.getByRole("link", { name: "Wrong or partly right" }).click();
  await expect(page).toHaveURL(/show=wrong/);
  for (const result of await page.locator("tbody tr td:nth-child(3)").allTextContents()) expect(result).not.toBe("Right");

  // Progress shows readiness over time (answers spread over several days first), and each domain links to practice.
  const out = execFileSync(process.execPath, ["--import", "tsx", "apps/web/e2e/helpers/backdate-answers.ts", ADMIN.username], { cwd: "../..", env: process.env, encoding: "utf8" });
  expect(out).toMatch(/backdated [1-9]\d*/);
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Readiness over time" })).toBeVisible();
  const trend = page.locator("section", { has: page.getByRole("heading", { name: "Readiness over time" }) });
  await expect(trend.getByRole("list", { name: "Legend" })).toBeVisible();
  await expect(trend.locator("path.recharts-line-curve")).toHaveCount(2);
  await trend.locator(".recharts-wrapper").scrollIntoViewIfNeeded();
  await trend.screenshot({ path: `${SHOTS}/app-desktop-readiness-trend.png` });
  await expect(page.getByRole("link", { name: /^Practise / }).first()).toHaveAttribute("href", /\/practice\?domain=/);
});

test("study plan: weeks up to the exam date, with mock exams at the end; glossary and key terms", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);

  // An exam five weeks out.
  const exam = new Date(Date.now() + 35 * 86_400_000).toISOString().slice(0, 10);
  await page.goto("/settings");
  await page.getByLabel(/Target exam date/).fill(exam);
  await page.getByRole("button", { name: "Save date" }).click();
  await expect(page.getByText(/saved/i).first()).toBeVisible();

  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Week-by-week plan" }).click();
  await expect(page.getByRole("heading", { name: "Your study plan", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^This week/ })).toBeVisible();
  const weeks = page.locator("section h2");
  expect(await weeks.count()).toBeGreaterThanOrEqual(5);
  await expect(page.getByRole("link", { name: /^Learn \d\.\d/ }).first()).toBeVisible();
  await expect(page.locator("section").last().getByRole("link", { name: /Take a full-length mock exam/ })).toBeVisible();
  await expect(page.getByText(/objectives? left to learn/)).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/app-desktop-plan.png`, fullPage: true });

  // Glossary: filter, and terms from search and objective pages.
  await page.goto("/glossary");
  await expect(page.getByRole("heading", { name: "Glossary", level: 1 })).toBeVisible();
  await page.getByLabel("Filter terms").fill("dhcp");
  await page.getByLabel("Filter terms").press("Enter");
  await expect(page.locator("#g-dhcp dt")).toContainText("Dynamic Host Configuration Protocol");
  expect(await page.locator("dl > div").count()).toBeGreaterThan(1);
  await page.goto("/search?q=dhcp");
  await expect(page.getByRole("heading", { name: "Glossary" })).toBeVisible();
  await page.goto("/learn/1.4");
  await expect(page.getByRole("link", { name: "DHCP", exact: true })).toBeVisible();
});

test("drills: a subnetting round is checked with the working shown and saved; ordering drill works", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/practice");
  await page.getByRole("navigation", { name: "Practice mode" }).getByRole("link", { name: "Drills" }).click();
  await expect(page.getByRole("heading", { name: "Drills", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /Subnetting basics/ }).click();
  await expect(page.getByText(/Answers are calculated/)).toBeVisible();
  await page.getByText("5", { exact: true }).click();
  await page.getByRole("button", { name: "Start drill" }).click();
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`Question ${i} of 5`)).toBeVisible();
    const box = page.locator("input[aria-labelledby=drill-prompt]");
    if (await box.count()) await box.fill("0");
    else await page.locator("label").filter({ has: page.locator("input[type=radio][name=choice]") }).first().click();
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByRole("status").filter({ hasText: /Correct|Not quite/ })).toBeVisible();
    if (i === 1) await page.screenshot({ path: `${SHOTS}/app-desktop-drill.png`, fullPage: true });
    await page.getByRole("button", { name: i === 5 ? "See results" : "Next" }).click();
  }
  await expect(page.getByText("Round complete")).toBeVisible();
  await expect(page.getByText("Saved to your drill history.")).toBeVisible();
  await page.getByRole("link", { name: "All drills" }).last().click();
  await expect(page.getByRole("link", { name: /Subnetting basics/ })).toContainText(/Last round \d\/5/);

  await page.getByRole("link", { name: /Put it in order/ }).click();
  await expect(page.getByText(/drafted by AI/)).toHaveCount(0);
  await page.getByRole("button", { name: "Start drill" }).click();
  await expect(page.getByRole("list").getByRole("listitem").first()).toBeVisible();
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Correct|Not quite/ })).toBeVisible();
});

test("video plays in the app and counts as watched once most of it has played (fake player, no YouTube)", async ({ page }) => {
  // Stand-in for the YouTube embed: speaks the same postMessage protocol and "plays" a 20-second video.
  await page.route("https://www.youtube-nocookie.com/embed/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><body style="background:#000;color:#fff">fake player<script>
        let t = 0, started = false;
        const send = (event, info) => parent.postMessage(JSON.stringify({ event, info }), "*");
        addEventListener("message", (e) => {
          const m = JSON.parse(e.data);
          if (m.event !== "listening" || started) return;
          started = true;
          send("initialDelivery", { duration: 20, currentTime: 0, playerState: -1, playbackRate: 1 });
          send("onStateChange", 1);
          const iv = setInterval(() => {
            t += 1;
            send("infoDelivery", { currentTime: t });
            if (t >= 20) { clearInterval(iv); send("onStateChange", 0); }
          }, 250);
        });
      </script></body>`,
    }),
  );
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/learn/1.2");
  const item = page.getByRole("listitem").filter({ has: page.getByRole("checkbox", { name: /Networking Devices/ }) });
  await item.getByRole("button", { name: "Watch here" }).click();
  await expect(item.locator("iframe")).toBeVisible();
  await expect(item.getByRole("status")).toContainText(/Watched \(\d+% played in the app\)/, { timeout: 20_000 });
  await page.reload();
  await expect(page.getByText("watched in the app").first()).toBeVisible();
});

test("drills: command output and firewall rules show an exhibit and explain the answer", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/drills");
  await page.getByRole("link", { name: /Read the output/ }).click();
  await page.getByRole("button", { name: "Start drill" }).click();
  await expect(page.getByLabel("Exhibit")).toContainText(/C:\\> (ipconfig|ping|tracert|nslookup)/);
  await page.locator("label").filter({ has: page.locator('input[name="choice"]') }).first().click();
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Correct|Not quite/ })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/app-desktop-drill-cli.png`, fullPage: true });
  await page.goto("/drills");
  await page.getByRole("link", { name: /Firewall rules/ }).click();
  await page.getByRole("button", { name: "Start drill" }).click();
  await expect(page.getByLabel("Exhibit")).toContainText("Packet:");
});

test("drills: network diagram, filled by tapping items then places, checked with per-PC reasons", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/drills");
  await page.getByRole("link", { name: /Network diagram/ }).click();
  await page.getByRole("button", { name: "Start drill" }).click();
  const board = page.getByRole("group", { name: "Network diagram" });
  await expect(board).toContainText("R1");
  await expect(board).toContainText("SW1");
  const tray = page.getByRole("group", { name: "Items to place" });
  const places = board.getByRole("button");
  const n = await places.count();
  expect(n).toBe(4);
  for (let i = 0; i < n; i++) {
    await tray.getByRole("button").first().click();
    await places.nth(i).click();
  }
  await expect(page.getByRole("button", { name: "Check" })).toBeEnabled();
  await page.screenshot({ path: `${SHOTS}/app-desktop-drill-diagram.png` });
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Correct|Not quite/ })).toContainText(/PC1 /);
});

test("admin creates an invitation", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/admin/registration");
  await page.getByLabel("Email (optional)").fill(LEARNER.email);
  await page.getByRole("button", { name: "Create invitation link" }).click();
  const link = page.getByLabel("Invitation link", { exact: true });
  await expect(link).toBeVisible();
  inviteLink = await link.inputValue();
  expect(inviteLink).toContain("/register?invite=");
  await page.screenshot({ path: `${SHOTS}/admin-registration.png`, fullPage: true });
});

test("registration without an invitation is refused", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByText("Registration is closed")).toBeVisible();
  await page.goto("/register?invite=forged-token-forged-token-forged");
  await expect(page.getByText("This invitation is not valid")).toBeVisible();
});

test("invited learner registers and sees only their own data", async ({ page }) => {
  await page.goto(inviteLink);
  await expect(page.getByLabel("Email")).toHaveValue(LEARNER.email);
  await page.getByLabel("Name", { exact: true }).fill(LEARNER.name);
  await page.getByLabel("Username").fill(LEARNER.username);
  await page.getByLabel("Password").fill(LEARNER.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  const next = page.getByRole("button", { name: "Next" });
  await page.getByRole("radio", { name: /CompTIA Network\+/ }).check();
  await next.click();
  await page.getByRole("radio", { name: /New to IT/ }).check();
  await next.click();
  await page.locator("label", { hasText: /^None yet$/ }).click();
  await next.click();
  await page.getByLabel("I don't have an exam date yet").check();
  await next.click();
  await expect(page.locator("dl").getByText("No date yet")).toBeVisible();
  await page.getByRole("button", { name: "Start studying" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  // Isolation: the admin's 40 minutes and completed objective are not visible here.
  await expect(page.getByText("0 active days · 0 min logged · 0 questions")).toBeVisible();
  await expect(page.getByText("0 of 25 objectives done").first()).toBeVisible();
  await expect(page.getByText("No exam date yet")).toBeVisible();
  // Beginner path starts with the OSI model objective.
  await expect(page.getByText("Start here (foundations-first order)")).toBeVisible();

  // Learners cannot reach administration, and the nav does not offer it.
  await expect(page.getByRole("link", { name: /^Admin/ })).toHaveCount(0);
  await page.goto("/admin/users");
  await expect(page).toHaveURL(/\/dashboard\?denied=1$/);
});

test("the invitation cannot be reused", async ({ browser }) => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(inviteLink);
  await expect(page.getByText("This invitation is not valid")).toBeVisible();
  await ctx.close();
});

test("admin sees users, rejects a malicious pack and keeps an audit trail", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/admin/users");
  await expect(page.getByText("@lee")).toBeVisible();
  await expect(page.getByText("No email")).toBeVisible(); // the admin skipped email at setup
  await expect(page.getByText("no-email.invalid")).toHaveCount(0);

  await page.goto("/admin/packs");
  await expect(page.getByText("comptia-network-plus")).toBeVisible();
  const evil = zipSync({ "manifest.json": strToU8("{}"), "../../etc/evil.json": strToU8("{}") });
  await page.locator('input[name="archive"]').setInputFiles({ name: "evil.zip", mimeType: "application/zip", buffer: Buffer.from(evil) });
  await page.getByRole("button", { name: "Validate and install" }).click();
  await expect(page.getByText(/The pack was rejected/)).toBeVisible();
  await expect(page.getByText(/Unsafe or disallowed file/)).toBeVisible();

  await page.goto("/admin/audit");
  await expect(page.getByText("packs.upload_rejected")).toBeVisible();
  await expect(page.getByText("invite.created")).toBeVisible();
  await expect(page.getByText("setup.completed")).toBeVisible();

  await page.goto("/admin");
  await page.screenshot({ path: `${SHOTS}/admin-overview.png`, fullPage: true });
});

test("admin adds a certification from the catalog; a tampered archive is refused", async ({ page }) => {
  // Installs a pack, walks the vendor pages, runs a Cisco drill and switches back: slower than the 30 s default on CI.
  test.setTimeout(120_000);
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/certifications");
  await expect(page.getByRole("link", { name: "Add a certification" }).first()).toHaveAttribute("href", "/admin/catalog");
  await page.goto("/admin/catalog");
  await expect(page.getByRole("heading", { name: "E2E test catalog" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/catalog.png`, fullPage: true });

  await page.getByRole("button", { name: "Install Tampered Example CX-100" }).click();
  await expect(page.getByText("The downloaded pack does not match the catalog's checksum, so it was not installed.")).toBeVisible();

  const row = page.getByRole("listitem").filter({ hasText: "Catalog Example Certification CX-100" });
  await row.getByRole("button", { name: "Install Catalog Example Certification CX-100" }).click();
  await expect(row.getByText("Installed", { exact: true })).toBeVisible();
  // The tampered entry is still not installed.
  await expect(page.getByRole("button", { name: "Install Tampered Example CX-100" })).toBeVisible();

  await page.goto("/certifications?vendor=example-vendor");
  await expect(page.getByText("Catalog Example Certification")).toBeVisible();
  await page.goto("/certifications");
  // The page opens on one tile per vendor; a vendor's page holds its certifications, both A+ exams on one tile.
  const vendors = page.getByRole("list", { name: "Vendors" });
  await expect(vendors.getByRole("link", { name: /Cisco/ })).toBeVisible();
  await expect(vendors.getByRole("link", { name: /CompTIA.*Studying CompTIA Network\+/ })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/certifications-vendors.png`, fullPage: true });
  await vendors.getByRole("link", { name: /CompTIA/ }).click();
  await expect(page).toHaveURL(/vendor=comptia$/);
  const comptia = page.getByRole("region", { name: "CompTIA" });
  await expect(comptia.getByRole("heading", { name: "CompTIA A+", exact: true })).toBeVisible();
  await expect(comptia.getByRole("link", { name: "Core 1 220-1201" })).toBeVisible();
  await expect(comptia.getByRole("link", { name: "Core 2 220-1202" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/certifications-comptia.png`, fullPage: true });
  await page.getByRole("link", { name: "All vendors" }).click();
  await page.getByRole("list", { name: "Vendors" }).getByRole("link", { name: /Cisco/ }).click();

  // The Cisco pack's IOS drill: switch to CCNA, run one problem, switch back.
  await page.getByRole("button", { name: /^(Study|Switch to) Cisco CCNA 200-301$/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/); // the switch has been saved
  await page.goto("/drills");
  await page.getByRole("link", { name: /Cisco command output/ }).click();
  await page.getByRole("button", { name: "Start drill" }).click();
  await expect(page.getByLabel("Exhibit")).toContainText(/(R1|SW1)# show (ip route|ip interface brief|vlan brief)|offered to R1/);
  await page.locator("label").filter({ has: page.locator('input[name="choice"]') }).first().click();
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Correct|Not quite/ })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/app-desktop-drill-ios.png`, fullPage: true });
  await page.goto("/certifications?vendor=comptia");
  await page.getByRole("button", { name: "Switch to CompTIA Network+ N10-009" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/certifications?vendor=comptia");
  await expect(page.getByRole("region", { name: "CompTIA" }).getByText("Studying")).toBeVisible();

  await page.goto("/admin/audit");
  await expect(page.getByText("packs.catalog_installed")).toBeVisible();
  await expect(page.getByText("packs.catalog_failed")).toBeVisible();
});

test("rotating spoofed IPs does not bypass the per-account sign-in limit", async ({ request, baseURL }) => {
  const statuses: number[] = [];
  for (let i = 0; i < 12; i++) {
    const res = await request.post("/api/auth/sign-in/username", {
      headers: { origin: baseURL!, "x-forwarded-for": `203.0.113.${i + 1}` },
      data: { username: "nobody_here", password: `wrong-password-${i}` },
    });
    statuses.push(res.status());
  }
  expect(statuses.slice(0, 10), statuses.join(",")).toEqual(Array(10).fill(401));
  expect(statuses.slice(10)).toEqual([429, 429]);
});

test("security headers and health endpoint", async ({ request }) => {
  const res = await request.get("/sign-in");
  const csp = res.headers()["content-security-policy"] ?? "";
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toMatchObject({ status: "ok" });
  // The push service worker, manifest and app icons are served (the image must copy public/).
  for (const path of ["/sw.js", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/badge-96.png"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("dark theme and mobile layout", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark", isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await signIn(page, ADMIN.username, ADMIN.password);
  await expect(page).toHaveURL(/\/dashboard$/);
  const bottomNav = page.getByRole("navigation", { name: "Main" }).last();
  await expect(bottomNav.getByRole("link", { name: "Study" })).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: `${SHOTS}/mobile-dark-dashboard.png`, fullPage: true });
  // No page may scroll horizontally on a phone (it would detach the fixed bottom navigation).
  for (const path of ["/dashboard", "/learn", "/learn/1.4", "/certifications", "/settings", "/admin", "/admin/users", "/admin/packs", "/admin/registration"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }
  await page.goto("/dashboard");
  await bottomNav.getByRole("button", { name: "Profile" }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: /^Admin/ })).toBeVisible();
  await ctx.close();
});

test("offline recovery resets a password and signs out existing sessions", async ({ browser }) => {
  // A different client, as a reverse proxy would report it, so earlier sign-ins in this run do not
  // count against this test's per-IP sign-in limit (5 per minute).
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.23" } });
  const page = await ctx.newPage();
  await signIn(page, LEARNER.username, LEARNER.password);
  const out = execFileSync(process.execPath, ["--import", "tsx", "scripts/admin-recover.ts", LEARNER.username], { cwd: "../..", env: process.env, encoding: "utf8" });
  const temp = /Temporary password \(shown once\): (\S+)/.exec(out)?.[1];
  expect(temp).toBeTruthy();
  // The old session is gone.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in$/);
  // The old password no longer works; the temporary one does.
  await page.getByLabel("Email or username").fill(LEARNER.username);
  await page.getByLabel("Password").fill(LEARNER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Those details did not match an account.")).toBeVisible();
  await signIn(page, LEARNER.username, temp!);
  await expect(page).toHaveURL(/\/dashboard$/);
  await ctx.close();
});

test("signing out ends the session", async ({ browser }) => {
  // Its own client address, so this run's earlier sign-ins don't count against the per-IP limit (5 per minute).
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.24" } });
  const page = await ctx.newPage();
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in$/);
  await ctx.close();
});

test("notifications: reminders, a webhook channel with a test send, the inbox and the private-network guard", async ({ page }) => {
  const HOOK = process.env.E2E_HOOK_URL!;
  const SECRET = "0123456789abcdef-secret";
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/settings/notifications");
  await page.getByLabel(/Daily study reminder/).check();
  await page.getByLabel("Send at").selectOption("07:30");
  await page.getByRole("button", { name: "Save reminders" }).click();
  await expect(page.getByText("Reminder settings saved.")).toBeVisible();

  // Learner-supplied URLs may not reach private networks or plain http by default.
  const addHook = async (url: string, label = "") => {
    await page.getByLabel("Type").selectOption("webhook");
    await page.getByLabel("Name").fill(label);
    await page.getByLabel("URL", { exact: true }).fill(url);
    await page.getByLabel(/Signing secret/).fill(SECRET);
    await page.getByRole("button", { name: "Add channel" }).click();
  };
  await addHook("https://10.1.2.3/hook");
  await expect(page.getByText(/private network/).first()).toBeVisible();
  await addHook(`${HOOK}/hook`);
  await expect(page.getByText("Use an https:// URL.").first()).toBeVisible();

  // The administrator allows the local test receiver.
  await page.goto("/admin/notifications");
  await page.getByLabel("Hosts allowed on private networks").fill("127.0.0.1");
  await page.getByLabel(/Allow plain http/).check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.goto("/settings/notifications");
  await addHook(`${HOOK}/hook`, "Test hook");
  await expect(page.getByText("Webhook added. Send a test to check it works.")).toBeVisible();
  await expect(page.getByText(/127\.0\.0\.1:\d+ · signed/)).toBeVisible();
  // Saved secrets never come back to the browser.
  expect(await page.content()).not.toContain(SECRET);
  await page.getByRole("button", { name: "Send test" }).click();
  await expect(page.getByText("Test sent to Test hook.")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/notification-settings.png`, fullPage: true });

  const got = (await (await fetch(`${HOOK}/received`)).json()) as Array<{ path: string; headers: Record<string, string>; body: string }>;
  expect(got).toHaveLength(1);
  expect(JSON.parse(got[0]!.body)).toMatchObject({ event: "certforge.notification", kind: "test", title: "CertForge test notification" });
  expect(got[0]!.headers["x-certforge-signature"]).toMatch(/^sha256=[0-9a-f]{64}$/);

  // The test also lands in the inbox behind the bell.
  await page.getByRole("link", { name: "Notifications, 1 unread" }).first().click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(page.getByText("CertForge test notification")).toBeVisible();
  await page.getByRole("button", { name: "Mark all read" }).click();
  await expect(page.getByText("All caught up")).toBeVisible();
  await expect(page.getByRole("link", { name: "Notifications", exact: true }).first()).toBeVisible();
});

test("new design: home, study, practice set, progress and sign-in at desktop and phone sizes", async ({ page }) => {
  await signIn(page, ADMIN.username, ADMIN.password);
  const noSideScroll = async () => {
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll("body *")]
        .filter((el) => {
          if (el.getBoundingClientRect().right <= window.innerWidth + 1) return false;
          // Content inside a horizontal scroller (tables, tab bars, carousels) is fine.
          for (let p = el.parentElement; p; p = p.parentElement) if (["auto", "scroll"].includes(getComputedStyle(p).overflowX)) return false;
          return true;
        })
        .slice(0, 5)
        .map((el) => `${el.tagName}.${String(el.className).slice(0, 80)} right=${Math.round(el.getBoundingClientRect().right)}`),
    );
    expect(wide, `${page.url()} overflows: ${wide.join(" | ")}`).toEqual([]);
  };

  // Desktop, 1440 wide.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/practice");
  await page.getByLabel("Questions from").selectOption("");
  await page.locator("label", { hasText: /^10 questions$/ }).click();
  await page.getByRole("button", { name: "Start" }).click();
  const set = page.getByRole("dialog", { name: "Practice set" });
  await expect(set.getByText("Question 1")).toBeVisible();
  for (let i = 0; i < 10; i++) {
    const option = set.locator("fieldset label").nth(i % 2);
    if (i !== 3 && (await option.count())) await option.click();
    if (i === 2) await set.getByRole("button", { name: "Flag for review" }).click();
    if (i === 4) await page.screenshot({ path: `${SHOTS}/app-desktop-practice.png` });
    if (i < 9) await set.getByRole("button", { name: "Next question" }).click();
  }
  await set.getByRole("button", { name: "Finish and check" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Finish and check" }).click();
  await expect(page.getByRole("button", { name: "Review incorrect answers" })).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${SHOTS}/app-desktop-results.png`, fullPage: true });

  await page.goto("/dashboard");
  await expect(page.getByText("Today's study plan")).toBeVisible();
  await expect(page.getByRole("img", { name: /Exam readiness/ })).toBeVisible();
  await page.waitForTimeout(800); // gauge segments animate in
  await page.screenshot({ path: `${SHOTS}/app-desktop-home.png`, fullPage: true });
  await page.goto("/learn");
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/app-desktop-certification.png`, fullPage: true });
  await page.goto("/learn?tab=curriculum");
  await page.screenshot({ path: `${SHOTS}/app-desktop-curriculum.png`, fullPage: true });
  await page.goto("/progress");
  await expect(page.getByRole("img", { name: /Course completion/ })).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/app-desktop-progress.png`, fullPage: true });
  await page.goto("/search?q=wireless");
  await expect(page.getByRole("heading", { name: "Objectives" })).toBeVisible();

  // Phone, 390 wide.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, name] of [
    ["/dashboard", "home"],
    ["/learn?tab=curriculum", "study"],
    ["/progress", "progress"],
    ["/flashcards", "flashcards"],
    ["/practice/history", "practice-history"],
    ["/plan", "plan"],
    ["/drills", "drills"],
    ["/glossary", "glossary"],
    ["/settings", "settings"],
    ["/settings/notifications", "notification-settings"],
    ["/notifications", "inbox"],
    ["/admin/notifications", "admin-notifications"],
    ["/admin/packs", "admin-packs"],
  ] as const) {
    await page.goto(path);
    await expect(page.locator("#main").getByRole("heading").first()).toBeVisible();
    await page.waitForTimeout(800);
    await noSideScroll();
    await page.screenshot({ path: `${SHOTS}/app-mobile-${name}.png`, fullPage: true });
  }
  await page.goto("/progress");
  await expect(page.getByRole("navigation", { name: "Main" }).last().getByRole("link", { name: "Progress" })).toHaveAttribute("aria-current", "page");
  await page.goto("/practice?objective=1.1");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("dialog", { name: "Practice set" }).getByText("Question 1")).toBeVisible();
  await noSideScroll();
  await page.screenshot({ path: `${SHOTS}/app-mobile-practice.png` });

  // Old preview links redirect to the real pages.
  await page.goto("/preview/progress");
  await expect(page).toHaveURL(/\/progress$/);
});

test("sign-in page uses the new design at desktop and phone sizes", async ({ browser }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    await page.goto("/sign-in");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `${SHOTS}/app-${viewport.width}-sign-in.png`, fullPage: true });
    await ctx.close();
  }
});

test("your data: the export is complete JSON without notification secrets; the only admin can't delete themselves", async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.31" } });
  const page = await ctx.newPage();
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/settings");
  await expect(page.getByText("You're the only administrator, so this account can't be deleted.", { exact: false })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download my data" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^certforge-avery-\d{4}-\d{2}-\d{2}\.json$/);
  const raw = readFileSync((await file.path())!, "utf8");
  const data = JSON.parse(raw);
  expect(data.format).toBe("certforge-user-export");
  expect(data.account.username).toBe(ADMIN.username);
  expect(data.enrollments.some((e: { pack: { examCode: string } }) => e.pack.examCode === "N10-009")).toBe(true);
  expect(data.enrollments.flatMap((e: { attempts: unknown[] }) => e.attempts).length).toBeGreaterThan(0);
  // The webhook channel from the notifications test is listed by its hint, never its secret URL.
  expect(data.notificationChannels.length).toBeGreaterThan(0);
  expect(raw).not.toContain("0123456789abcdef-secret");
  expect(raw).not.toContain('"secret"');
  // Signed out, there is nothing to download.
  const anon = await browser.newContext();
  const res = await anon.request.get("/api/me/export");
  expect(res.status()).toBe(401);
  await anon.close();
  await ctx.close();
});

test("deleting your own account needs your password and the username, then removes everything", async ({ browser }) => {
  const DANA = { name: "Dana Delete", username: "dana", email: "dana@example.test", password: "temporary password 99" };
  const adminCtx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.32" } });
  const admin = await adminCtx.newPage();
  await signIn(admin, ADMIN.username, ADMIN.password);
  await admin.goto("/admin/users");
  await admin.getByRole("button", { name: "Create user" }).click();
  await admin.getByLabel("Name", { exact: true }).fill(DANA.name);
  await admin.getByLabel("Username").fill(DANA.username);
  await admin.getByLabel("Email").fill(DANA.email);
  await admin.getByLabel("Temporary password").fill(DANA.password);
  await admin.getByRole("button", { name: "Create", exact: true }).click();
  await expect(admin.getByText(`Account created for ${DANA.username}`, { exact: false })).toBeVisible();

  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.33" } });
  const page = await ctx.newPage();
  await signIn(page, DANA.username, DANA.password);
  await expect(page).toHaveURL(/\/onboarding$/);
  const next = page.getByRole("button", { name: "Next" });
  await page.getByRole("radio", { name: /CompTIA Network\+/ }).check();
  await next.click();
  await page.getByRole("radio", { name: /New to IT/ }).check();
  await next.click();
  await page.locator("label", { hasText: /^None yet$/ }).click();
  await next.click();
  await page.getByLabel("I don't have an exam date yet").check();
  await next.click();
  await page.getByRole("button", { name: "Start studying" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/settings");
  await page.getByRole("button", { name: "Delete my account…" }).click();
  await expect(page.getByText("This can't be undone")).toBeVisible();
  await page.getByLabel("Your password").fill("not the password at all");
  await page.getByLabel(`Type ${DANA.username} to confirm`).fill(DANA.username);
  await page.getByRole("button", { name: "Delete my account permanently" }).click();
  await expect(page.getByText("That password is incorrect.")).toBeVisible();
  await page.getByLabel("Your password").fill(DANA.password);
  await page.getByLabel(`Type ${DANA.username} to confirm`).fill("dana-typo");
  await page.getByRole("button", { name: "Delete my account permanently" }).click();
  await expect(page.getByText(`Type ${DANA.username} to confirm.`, { exact: true })).toBeVisible();
  await page.getByLabel(`Type ${DANA.username} to confirm`).fill(DANA.username);
  await page.getByRole("button", { name: "Delete my account permanently" }).click();
  await expect(page).toHaveURL(/\/sign-in\?deleted=1$/);
  await expect(page.getByText("Your account and its study data were deleted.")).toBeVisible();
  // The account is gone: signing in fails and the administrator no longer sees it.
  await page.getByLabel("Email or username").fill(DANA.username);
  await page.getByLabel("Password").fill(DANA.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Those details did not match an account.")).toBeVisible();
  await admin.goto("/admin/users");
  await expect(admin.getByText("@dana")).toHaveCount(0);
  await admin.goto("/admin/audit");
  await expect(admin.getByText("account.deleted_by_owner")).toBeVisible();
  await ctx.close();
  await adminCtx.close();
});

test("backups: the admin page lists backups, downloads them (audited) and asks for one on demand", async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.34" } });
  const page = await ctx.newPage();
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/admin/backups");
  await expect(page.getByRole("heading", { name: "Backups", exact: true }).first()).toBeVisible();
  await expect(page.getByText("2026-12-19 03:30 UTC")).toBeVisible();
  await expect(page.getByText("Daily at 03:30 UTC · keeps the newest 14")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Database" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("certforge-2026-12-19T0330Z.dump");
  expect(readFileSync((await file.path())!, "utf8")).toBe("PGDMP e2e fake dump");
  // Names outside the backup pattern are refused before any path is built.
  expect((await page.request.get("/api/admin/backups/..%2F..%2Fetc%2Fpasswd")).status()).toBe(404);
  expect((await page.request.get("/api/admin/backups/.status.json")).status()).toBe(404);
  await page.screenshot({ path: `${SHOTS}/admin-backups.png`, fullPage: true });
  await page.getByRole("button", { name: "Back up now" }).click();
  await expect(page.getByRole("button", { name: "Backup requested…" })).toBeDisabled();
  expect(existsSync(`${process.env.E2E_BACKUP_DIR}/.run-now`)).toBe(true);
  await page.goto("/admin/audit");
  await expect(page.getByText("backup.downloaded")).toBeVisible();
  await expect(page.getByText("backup.requested")).toBeVisible();
  // Learners can't download backups.
  const anon = await browser.newContext();
  expect((await anon.request.get("/api/admin/backups/certforge-2026-12-19T0330Z.dump")).status()).toBe(404);
  await anon.close();
  await ctx.close();
});

test("catalog: automatic checks can be turned on, and updates are offered", async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.35" } });
  const page = await ctx.newPage();
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/admin/catalog");
  const daily = page.getByRole("checkbox", { name: /Check the catalog once a day/ });
  const auto = page.getByRole("checkbox", { name: /Install updates automatically/ });
  await expect(daily).not.toBeChecked();
  await daily.check();
  await auto.check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("The first check runs at 04:41 UTC.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Check the catalog once a day/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Install updates automatically/ })).toBeChecked();
  await ctx.close();
});

test("offline: saved pages open without a connection, flashcards are reviewed offline and sync later, sign-out clears it all", async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "198.51.100.36" } });
  const page = await ctx.newPage();
  await signIn(page, ADMIN.username, ADMIN.password);
  await page.goto("/dashboard");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Once the service worker controls the page, visiting pages saves them.
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.goto("/glossary");
  await page.goto("/flashcards");
  await expect.poll(() => page.evaluate(() => !!localStorage.getItem("certforge:offline-deck"))).toBe(true);
  const reviewedBefore = Number(await page.locator("dl div").filter({ hasText: "Reviewed today" }).locator("dd").textContent());

  await ctx.setOffline(true);
  await page.goto("/glossary");
  await expect(page.getByRole("heading", { name: "Glossary", level: 1 })).toBeVisible();
  await expect(page.getByText("You're offline. Saved pages and flashcards still work", { exact: false })).toBeVisible();
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();

  await page.goto("/flashcards");
  await expect(page.getByText(/You're offline\. \d+ cards are saved on this device for review\./)).toBeVisible();
  await page.getByRole("button", { name: /^Review \d+ saved cards?$/ }).click();
  const review = page.getByRole("region", { name: "Flashcard review" });
  await expect(review.getByText("Offline", { exact: true })).toBeVisible();
  for (let i = 0; i < 2; i++) {
    await review.getByRole("button", { name: "Show answer" }).click();
    await review.getByRole("button", { name: /^Good/ }).click();
  }
  await review.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText("2 ratings will sync when you're back online.", { exact: false })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/app-offline-flashcards.png`, fullPage: true });

  // Back online, the open page sends the queued ratings by itself.
  await ctx.setOffline(false);
  await expect(page.getByText("Synced 2 reviews you made offline.")).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("certforge:offline-reviews"))).toBeNull();
  await page.reload();
  await expect(page.locator("dl div").filter({ hasText: "Reviewed today" }).locator("dd")).toHaveText(String(reviewedBefore + 2));

  // Signing out removes saved pages, the saved deck and any queued ratings from this device.
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("certforge:")).length)).toBe(0);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith("certforge-pages")).length)).toBe(0);
  await ctx.close();
});
