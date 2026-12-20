import { Bell, CalendarClock, ChartColumn, CheckCheck, FlaskConical, Package, Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { getProfile } from "@/server/learner";
import { requireUser } from "@/server/session";
import { clearRead, markAllRead, markRead } from "./actions";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const ICONS: Record<string, typeof Bell> = { daily_reminder: Bell, weekly_summary: ChartColumn, exam_countdown: CalendarClock, test: FlaskConical, system: Package };

export default async function NotificationsPage() {
  const user = await requireUser();
  const [items, channels, profile] = await Promise.all([
    db().notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50, include: { deliveries: { select: { status: true } } } }),
    db().notificationChannel.count({ where: { userId: user.id, enabled: true } }),
    getProfile(user.id),
  ]);
  const unread = items.filter((n) => !n.readAt).length;
  const fmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: profile?.timezone ?? "UTC" });

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHeader
        title="Notifications"
        description={channels > 0 ? `Reminders appear here and are also sent to ${channels} channel${channels === 1 ? "" : "s"}.` : "Reminders appear here. Add a channel to get them on your phone or by email too."}
        actions={
          <Button asChild variant="secondary">
            <Link href="/settings/notifications">
              <Settings2 className="size-4" aria-hidden /> Settings
            </Link>
          </Button>
        }
      />
      {items.length === 0 ? (
        <Panel>
          <EmptyState
            className="p-5"
            title="Nothing yet"
            action={
              <Button asChild>
                <Link href="/settings/notifications">Set up reminders</Link>
              </Button>
            }
          >
            Daily reminders, your weekly summary and exam countdowns will show up here once you turn them on.
          </EmptyState>
        </Panel>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto text-sm text-text-2">{unread > 0 ? `${unread} unread` : "All caught up"}</p>
            {unread > 0 ? (
              <form action={markAllRead}>
                <Button type="submit" variant="secondary" size="sm">
                  <CheckCheck className="size-4" aria-hidden /> Mark all read
                </Button>
              </form>
            ) : null}
            {items.some((n) => n.readAt) ? (
              <form action={clearRead}>
                <Button type="submit" variant="ghost" size="sm">
                  Clear read
                </Button>
              </form>
            ) : null}
          </div>
          <Panel>
            <ul className="divide-y divide-border">
              {items.map((n) => {
                const Icon = ICONS[n.kind] ?? Bell;
                const failed = n.deliveries.filter((d) => d.status === "failed").length;
                return (
                  <li key={n.id} className={cn("flex gap-4 px-5 py-4", !n.readAt && "bg-accent-soft/40")}>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-accent">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {!n.readAt ? <span className="sr-only">Unread: </span> : null}
                        {n.href ? (
                          <Link href={n.href} className="hover:text-accent">
                            {n.title}
                          </Link>
                        ) : (
                          n.title
                        )}
                      </p>
                      <p className="mt-0.5 text-sm text-text-2">{n.body}</p>
                      <p className="mt-1 text-xs text-text-3">
                        {fmt.format(n.createdAt)}
                        {failed > 0 ? <span className="text-warning"> · {failed} channel{failed === 1 ? "" : "s"} failed, see Settings</span> : null}
                      </p>
                    </div>
                    {!n.readAt ? (
                      <form action={markRead} className="shrink-0">
                        <input type="hidden" name="id" value={n.id} />
                        <Button type="submit" variant="ghost" size="sm" aria-label={`Mark "${n.title}" as read`}>
                          Mark read
                        </Button>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Panel>
        </>
      )}
    </div>
  );
}
