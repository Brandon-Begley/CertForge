"use client";
import {
  Award,
  BookA,
  Calculator,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  House,
  Layers,
  Library,
  ListChecks,
  LogOut,
  Bell,
  Search,
  Settings,
  Shield,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { studyCertification } from "@/app/(app)/certifications/actions";
import { BrandMark } from "@/components/brand";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { groupByVendor, vendorShortName } from "@/lib/vendor-groups";
import { CertBadge } from "@/components/cert-badge";
import { OfflineSupport } from "@/components/offline-support";
import { clearOfflineData } from "@/lib/offline-store";

/**
 * Only features that work are listed. Planned sections are
 * added as they ship; see ROADMAP.md.
 */
interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Active when the path starts with this and (if given) the tab query matches. */
  path: string;
  tab?: string;
  admin?: boolean;
}

const SIDEBAR: Item[] = [
  { href: "/dashboard", label: "Home", icon: House, path: "/dashboard" },
  { href: "/certifications", label: "Certifications", icon: Award, path: "/certifications" },
  { href: "/learn", label: "Study", icon: BookOpen, path: "/learn" },
  { href: "/practice", label: "Practice", icon: ListChecks, path: "/practice" },
  { href: "/flashcards", label: "Flashcards", icon: Layers, path: "/flashcards" },
  { href: "/drills", label: "Drills", icon: Calculator, path: "/drills" },
  { href: "/progress", label: "Progress", icon: ChartNoAxesColumn, path: "/progress" },
  { href: "/plan", label: "Study plan", icon: CalendarDays, path: "/plan" },
  { href: "/learn?tab=resources", label: "Resources", icon: Library, path: "/learn", tab: "resources" },
  { href: "/glossary", label: "Glossary", icon: BookA, path: "/glossary" },
];
const SECONDARY: Item[] = [
  { href: "/settings", label: "Settings", icon: Settings, path: "/settings" },
  { href: "/admin", label: "Admin", icon: Shield, path: "/admin", admin: true },
];
const BOTTOM: Item[] = [
  { href: "/dashboard", label: "Home", icon: House, path: "/dashboard" },
  { href: "/learn", label: "Study", icon: BookOpen, path: "/learn" },
  { href: "/practice", label: "Practice", icon: ListChecks, path: "/practice" },
  { href: "/progress", label: "Progress", icon: ChartNoAxesColumn, path: "/progress" },
];

function titleFor(pathname: string) {
  const table: Array<[string, string]> = [
    ["/dashboard", "Home"],
    ["/learn", "Study"],
    ["/practice/history", "Practice history"],
    ["/practice", "Practice"],
    ["/flashcards", "Flashcards"],
    ["/drills", "Drills"],
    ["/glossary", "Glossary"],
    ["/plan", "Study plan"],
    ["/progress", "Progress"],
    ["/search", "Search"],
    ["/certifications", "Certifications"],
    ["/settings/notifications", "Notifications"],
    ["/notifications", "Notifications"],
    ["/settings", "Settings"],
    ["/admin", "Admin"],
  ];
  return table.find(([p]) => pathname === p || pathname.startsWith(`${p}/`))?.[1] ?? "CertForge";
}

const inSection = (pathname: string, path: string) => pathname === path || pathname.startsWith(`${path}/`);

export interface ShellUser {
  name: string;
  username: string | null;
  role: string;
}

export interface Enrollment {
  packRowId: string;
  name: string;
  examCode: string;
  vendor: string;
  active: boolean;
}

export function AppShell({
  user,
  instanceName,
  enrollments,
  initialCollapsed,
  unread,
  children,
}: {
  user: ShellUser;
  instanceName: string;
  enrollments: Enrollment[];
  initialCollapsed: boolean;
  /** Unread notifications in the inbox. */
  unread: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const [rail, setRail] = useState(initialCollapsed);
  const [sheet, setSheet] = useState(false);
  const isAdmin = user.role === "admin";

  const isActive = (i: Item) => {
    if (!inSection(pathname, i.path)) return false;
    if (i.tab) return tab === i.tab;
    // An untabbed item is inactive when a tabbed sibling on the same page is the active one.
    return !SIDEBAR.some((s) => s.path === i.path && s.tab && s.tab === tab);
  };
  const toggleRail = () => {
    const next = !rail;
    setRail(next);
    document.cookie = `cf_sidebar=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; samesite=lax`;
  };
  const initial = (user.name.trim().charAt(0) || user.username?.charAt(0) || "?").toUpperCase();
  const title = titleFor(pathname);
  const showInstance = instanceName && instanceName !== "CertForge";
  const profileActive = ["/settings", "/admin", "/certifications"].some((p) => inSection(pathname, p));

  return (
    <div className="flex min-h-dvh bg-bg">
      <OfflineSupport />
      <a href="#main" className="sr-only z-50 rounded-full bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-bg-2 transition-[width] duration-200 lg:flex", rail ? "w-[76px]" : "w-[236px]")}>
        <Link href="/dashboard" className={cn("flex h-16 items-center gap-2.5", rail ? "justify-center" : "px-5")} aria-label="CertForge home">
          <BrandMark className="size-8" />
          {!rail ? (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="text-[18px] font-semibold tracking-tight">CertForge</span>
              {showInstance ? <span className="truncate text-xs text-text-2">{instanceName}</span> : null}
            </span>
          ) : null}
        </Link>
        <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pt-2 [@media(max-height:820px)]:gap-0.5">
          {SIDEBAR.map((i) => (
            <NavLink key={i.label} item={i} active={isActive(i)} rail={rail} />
          ))}
          <div className="my-3 border-t border-border" />
          {SECONDARY.filter((i) => !i.admin || isAdmin).map((i) => (
            <NavLink key={i.label} item={i} active={isActive(i)} rail={rail} />
          ))}
        </nav>
        <div className={cn("flex shrink-0 flex-col gap-1 border-t border-border p-3", rail && "items-center")}>
          <Link href="/settings" className={cn("flex items-center gap-3 rounded-xl p-2 hover:bg-surface", rail && "justify-center")} title={rail ? user.name : undefined}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet text-[14px] font-semibold text-white">{initial}</span>
            {!rail ? (
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[14px] font-medium">{user.name}</span>
                <span className="truncate text-[12px] text-text-2">{user.username ? `@${user.username}` : "Profile"}</span>
              </span>
            ) : null}
          </Link>
          <SignOutButton rail={rail} />
          <button
            type="button"
            onClick={toggleRail}
            className={cn("flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-[14px] text-text-2 hover:bg-surface hover:text-text", rail && "justify-center px-0")}
            aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
          >
            {rail ? <ChevronsRight className="size-[18px]" /> : <ChevronsLeft className="size-[18px]" />}
            {!rail ? "Collapse" : null}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop header */}
        <header className="sticky top-0 z-30 hidden h-16 items-center gap-4 border-b border-border bg-bg/90 px-8 backdrop-blur lg:flex">
          <p className="text-[20px] font-semibold tracking-tight">{title}</p>
          <form action="/search" role="search" className="ml-auto flex h-10 w-full max-w-[340px] items-center gap-2 rounded-full border border-border bg-surface px-4 focus-within:border-accent">
            <Search className="size-[18px] text-text-3" aria-hidden="true" />
            <label htmlFor="cf-search" className="sr-only">
              Search objectives, lessons and resources
            </label>
            <input id="cf-search" name="q" placeholder="Search terms, objectives, lessons" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-text-3" />
          </form>
          <CertSwitcher enrollments={enrollments} />
          <NotificationBell unread={unread} />
          <Link href="/settings" aria-label="Profile and settings" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-violet text-[14px] font-semibold text-white">
            {initial}
          </Link>
        </header>

        {/* Phone top bar. */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-bg/90 px-4 backdrop-blur lg:hidden">
            <Link href="/dashboard" aria-label="CertForge home">
              <BrandMark className="size-7" />
            </Link>
            <p className="text-[18px] font-semibold">{title}</p>
            <Link href="/search" aria-label="Search" className="ml-auto flex size-11 items-center justify-center rounded-full text-text-2 hover:bg-surface">
              <Search className="size-5" />
            </Link>
            <NotificationBell unread={unread} />
          </header>

        <main id="main" className="cfx-main-pad mx-auto w-full max-w-[1480px] flex-1 px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Phone bottom navigation: a solid royal blue bar. */}
      <nav aria-label="Main" className="cfx-bottom-nav fixed inset-x-0 bottom-0 z-40 bg-brand-bar lg:hidden">
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {BOTTOM.map((i) => {
            const active = inSection(pathname, i.path);
            return (
              <li key={i.label}>
                <Link href={i.href} aria-current={active ? "page" : undefined} className={bottomCls(active)}>
                  <BottomIcon icon={i.icon} active={active} />
                  {i.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={cn(bottomCls(profileActive), "w-full")}>
              <BottomIcon icon={UserRound} active={profileActive} />
              Profile
            </button>
          </li>
        </ul>
      </nav>

      <Dialog open={sheet} onOpenChange={setSheet}>
        <DialogContent title={user.name} description={user.username ? `@${user.username}` : undefined}>
          <ul className="-mx-2 flex flex-col">
            {[
              { href: "/settings", label: "Settings", icon: Settings },
              { href: "/settings/notifications", label: "Notification settings", icon: Bell },
              { href: "/flashcards", label: "Flashcards", icon: Layers },
              { href: "/drills", label: "Drills", icon: Calculator },
              { href: "/plan", label: "Study plan", icon: CalendarDays },
              { href: "/certifications", label: "Certifications", icon: Award },
              { href: "/learn?tab=resources", label: "Resources", icon: Library },
              { href: "/glossary", label: "Glossary", icon: BookA },
              ...(isAdmin ? [{ href: "/admin", label: "Admin", icon: Shield }] : []),
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setSheet(false)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-base hover:bg-surface-2">
                  <l.icon className="size-5 text-accent" aria-hidden="true" />
                  <span className="flex-1">{l.label}</span>
                  <ChevronRight className="size-4 text-text-3" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="-mx-2 mt-3 border-t pt-3">
            <SignOutButton />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function bottomCls(active: boolean) {
  return cn("flex min-h-[60px] flex-col items-center justify-center gap-1 text-[12px]", active ? "font-semibold text-white" : "text-[#e3eafd]");
}

function BottomIcon({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) {
  return (
    <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-white/20")}>
      <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
    </span>
  );
}

function NavLink({ item, active, rail }: { item: Item; active: boolean; rail: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={rail ? item.label : undefined}
      className={cn(
        // Shorter rows on short windows so every item fits without scrolling (still well above the 24px target minimum).
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors duration-150 [@media(max-height:820px)]:min-h-9 [@media(max-height:820px)]:text-[14px]",
        active ? "bg-brand font-medium text-white" : "text-text-2 hover:bg-surface hover:text-text",
        rail && "justify-center px-0",
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
      {rail ? <span className="sr-only">{item.label}</span> : item.label}
    </Link>
  );
}

function SignOutButton({ rail }: { rail?: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        // Nothing saved for offline use stays on the device after signing out.
        await clearOfflineData();
        navigator.serviceWorker?.controller?.postMessage("clear-offline");
        await authClient.signOut();
        router.replace("/sign-in");
        router.refresh();
      }}
      title={rail ? "Sign out" : undefined}
      className={cn("flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] text-text-2 hover:bg-surface hover:text-text", rail && "justify-center px-0")}
    >
      <LogOut className="size-5" aria-hidden="true" />
      {rail ? <span className="sr-only">Sign out</span> : "Sign out"}
    </button>
  );
}

function NotificationBell({ unread }: { unread: number }) {
  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <Link href="/notifications" aria-label={label} title={label} className="relative flex size-11 shrink-0 items-center justify-center rounded-full text-text-2 hover:bg-surface hover:text-text lg:size-10">
      <Bell className="size-5" />
      {unread > 0 ? (
        <span aria-hidden className="absolute top-1 right-1 flex min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] leading-[18px] font-semibold text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

function CertSwitcher({ enrollments }: { enrollments: Enrollment[] }) {
  const active = enrollments.find((e) => e.active);
  if (enrollments.length <= 1) {
    return active ? (
      <Link href="/certifications" className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-4 text-[14px] hover:border-accent">
        <CertBadge name={active.name} vendor={active.vendor} code={active.examCode} size="xs" />
        {active.name} <span className="text-text-2">{active.examCode}</span>
      </Link>
    ) : null;
  }
  return (
    <form action={studyCertification} className="flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-surface pr-2 pl-2.5 text-[14px] focus-within:border-accent">
      {active ? <CertBadge name={active.name} vendor={active.vendor} code={active.examCode} size="xs" /> : null}
      <label htmlFor="cf-cert" className="sr-only">
        Certification you are studying
      </label>
      <select id="cf-cert" name="packRowId" defaultValue={active?.packRowId ?? ""} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="bg-transparent outline-none">
        {!active ? <option value="">Choose a certification</option> : null}
        {(() => {
          const option = (e: Enrollment) => (
            <option key={e.packRowId} value={e.packRowId} className="bg-surface">
              {e.name} {e.examCode}
            </option>
          );
          const groups = groupByVendor(enrollments, (e) => e.vendor, () => "");
          return groups.length > 1
            ? groups.map((g) => (
                <optgroup key={g.slug} label={vendorShortName(g.vendor)} className="bg-surface">
                  {g.certifications.flatMap((c) => c.exams).map(option)}
                </optgroup>
              ))
            : enrollments.map(option);
        })()}
      </select>
    </form>
  );
}
