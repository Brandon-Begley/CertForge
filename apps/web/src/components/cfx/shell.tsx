"use client";
import {
  Award,
  BookOpen,
  ChartNoAxesColumn,
  ChevronsLeft,
  ChevronsRight,
  House,
  Library,
  ListChecks,
  Search,
  Settings,
  Shield,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { studyCertification } from "@/app/(app)/certifications/actions";
import { cn } from "@/lib/utils";
import { LogoMark } from "./art";

interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Active when the path matches and (if given) the tab query does. */
  path: string;
  tab?: string;
}

const SIDEBAR: Item[] = [
  { href: "/preview", label: "Home", icon: House, path: "/preview" },
  { href: "/certifications", label: "Certifications", icon: Award, path: "/certifications" },
  { href: "/preview/certification?tab=curriculum", label: "Study plan", icon: BookOpen, path: "/preview/certification", tab: "curriculum" },
  { href: "/preview/practice", label: "Practice", icon: ListChecks, path: "/preview/practice" },
  { href: "/preview/progress", label: "Progress", icon: ChartNoAxesColumn, path: "/preview/progress" },
  { href: "/preview/certification?tab=resources", label: "Resources", icon: Library, path: "/preview/certification", tab: "resources" },
];

const BOTTOM: Item[] = [
  { href: "/preview", label: "Home", icon: House, path: "/preview" },
  { href: "/preview/certification", label: "Study", icon: BookOpen, path: "/preview/certification" },
  { href: "/preview/practice", label: "Practice", icon: ListChecks, path: "/preview/practice" },
  { href: "/preview/progress", label: "Progress", icon: ChartNoAxesColumn, path: "/preview/progress" },
  { href: "/settings", label: "Profile", icon: UserRound, path: "/settings" },
];

const TITLES: Record<string, string> = {
  "/preview": "Home",
  "/preview/certification": "Certification",
  "/preview/practice": "Practice",
  "/preview/progress": "Progress",
  "/preview/search": "Search",
};

export interface ShellProps {
  user: { name: string; isAdmin: boolean };
  enrollments: Array<{ packRowId: string; name: string; examCode: string; active: boolean }>;
  initialRail: boolean;
  children: ReactNode;
}

export function PreviewShell({ user, enrollments, initialRail, children }: ShellProps) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const [rail, setRail] = useState(initialRail);
  const isActive = (i: Item, exactTab: boolean) => {
    if (i.path === "/preview") return pathname === "/preview";
    if (!pathname.startsWith(i.path)) return false;
    if (!exactTab) return true;
    if (i.tab) return tab === i.tab;
    // Untabbed item on a tabbed page (e.g. Study): active unless a tabbed sibling is.
    return !SIDEBAR.some((s) => s.path === i.path && s.tab && s.tab === tab);
  };
  const toggleRail = () => {
    const next = !rail;
    setRail(next);
    document.cookie = `cfx_rail=${next ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
  };
  const initial = user.name.trim().charAt(0).toUpperCase() || "?";
  const title = TITLES[pathname] ?? "CertForge";

  return (
    <div className="cfx flex min-h-dvh">
      <a href="#cfx-main" className="sr-only z-50 rounded-full bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-bg-2 transition-[width] duration-200 lg:flex",
          rail ? "w-[76px]" : "w-[236px]",
        )}
      >
        <Link href="/preview" className={cn("flex h-16 items-center gap-2.5", rail ? "justify-center" : "px-5")} aria-label="CertForge home">
          <LogoMark className="size-8 shrink-0" />
          {!rail ? <span className="text-[18px] font-semibold tracking-tight">CertForge</span> : null}
        </Link>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-3 pt-2">
          {SIDEBAR.map((i) => (
            <NavLink key={i.label} item={i} active={isActive(i, true)} rail={rail} />
          ))}
          <div className="my-3 border-t border-border" />
          <NavLink item={{ href: "/settings", label: "Settings", icon: Settings, path: "/settings" }} active={false} rail={rail} />
          {user.isAdmin ? <NavLink item={{ href: "/admin", label: "Admin", icon: Shield, path: "/admin" }} active={false} rail={rail} /> : null}
        </nav>
        <div className={cn("flex flex-col gap-2 p-3", rail && "items-center")}>
          <Link href="/settings" className={cn("flex items-center gap-3 rounded-xl p-2 hover:bg-surface", rail && "justify-center")}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet text-[14px] font-semibold text-white">{initial}</span>
            {!rail ? (
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate text-[14px] font-medium">{user.name}</span>
                <span className="text-[12px] text-text-2">Profile</span>
              </span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={toggleRail}
            className={cn("flex min-h-10 items-center gap-2 rounded-xl px-3 text-[13px] text-text-2 hover:bg-surface hover:text-text", rail && "justify-center px-0")}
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
          <h1 className="text-[20px] font-semibold tracking-tight">{title}</h1>
          <form action="/preview/search" role="search" className="ml-auto flex h-10 w-full max-w-[340px] items-center gap-2 rounded-full border border-border bg-surface px-4 focus-within:border-accent">
            <Search className="size-[18px] text-text-3" aria-hidden="true" />
            <label htmlFor="cfx-search" className="sr-only">
              Search objectives, lessons and resources
            </label>
            <input id="cfx-search" name="q" placeholder="Search objectives, lessons, resources" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-text-3" />
          </form>
          <CertSwitcher enrollments={enrollments} />
          <Link href="/settings" aria-label="Profile and settings" className="flex size-10 items-center justify-center rounded-full bg-violet text-[14px] font-semibold text-white">
            {initial}
          </Link>
        </header>

        {/* Mobile top bar on inner pages (Home has its own greeting header). */}
        {pathname !== "/preview" ? (
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-bg/90 px-4 backdrop-blur lg:hidden">
            <LogoMark className="size-7" />
            <h1 className="text-[18px] font-semibold">{title}</h1>
            <Link href="/preview/search" aria-label="Search" className="ml-auto flex size-11 items-center justify-center rounded-full text-text-2 hover:bg-surface">
              <Search className="size-5" />
            </Link>
          </header>
        ) : null}

        <main id="cfx-main" className="cfx-main-pad flex-1">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation: a solid royal blue bar. */}
      <nav aria-label="Main" className="cfx-bottom-nav fixed inset-x-0 bottom-0 z-40 bg-brand-bar lg:hidden">
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {BOTTOM.map((i) => {
            const active = isActive(i, false);
            const Icon = i.icon;
            return (
              <li key={i.label}>
                <Link
                  href={i.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex min-h-[60px] flex-col items-center justify-center gap-1 text-[12px]", active ? "font-semibold text-white" : "text-[#cfdcfb]")}
                >
                  <span className={cn("flex h-7 w-12 items-center justify-center rounded-full transition-colors", active && "bg-white/20")}>
                    <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.8} fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.18 : 0} />
                  </span>
                  {i.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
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
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors duration-150",
        active ? "bg-brand font-medium text-white" : "text-text-2 hover:bg-surface hover:text-text",
        rail && "justify-center px-0",
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={active ? 2.3 : 1.8} />
      {rail ? <span className="sr-only">{item.label}</span> : item.label}
    </Link>
  );
}

function CertSwitcher({ enrollments }: { enrollments: ShellProps["enrollments"] }) {
  const active = enrollments.find((e) => e.active);
  if (enrollments.length <= 1) {
    return active ? (
      <Link href="/certifications" className="flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-[14px] hover:border-accent">
        <span className="size-2 rounded-full bg-brand" aria-hidden="true" />
        {active.name} <span className="text-text-2">{active.examCode}</span>
      </Link>
    ) : null;
  }
  return (
    <form action={studyCertification} className="flex h-10 items-center rounded-full border border-border bg-surface pr-2 pl-4 text-[14px] focus-within:border-accent">
      <input type="hidden" name="next" value="/preview" />
      <label htmlFor="cfx-cert" className="sr-only">
        Certification you are studying
      </label>
      <select id="cfx-cert" name="packRowId" defaultValue={active?.packRowId} onChange={(e) => e.currentTarget.form?.requestSubmit()} className="bg-transparent outline-none">
        {enrollments.map((e) => (
          <option key={e.packRowId} value={e.packRowId} className="bg-surface">
            {e.name} {e.examCode}
          </option>
        ))}
      </select>
    </form>
  );
}
