"use client";
import { ChevronsLeft, ChevronsRight, LogOut, Menu, Monitor, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { type ReactNode, useEffect, useState } from "react";
import { BrandMark, Wordmark } from "@/components/brand";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { NAV, type NavItem } from "./nav";

interface ShellUser {
  name: string;
  username: string | null;
  role: "user" | "editor" | "admin";
}

const rank = { user: 0, editor: 1, admin: 2 } as const;

function useNav(user: ShellUser) {
  return NAV.filter((n) => !n.minRole || rank[user.role] >= rank[n.minRole]);
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function ThemeSwitch({ compact }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const options = [
    { value: "light", label: "Light", Icon: Sun },
    { value: "dark", label: "Dark", Icon: Moon },
    { value: "system", label: "System", Icon: Monitor },
  ] as const;
  return (
    <div role="radiogroup" aria-label="Theme" className={cn("inline-flex rounded-md border border-border bg-surface p-0.5", compact && "flex-col")}>
      {options.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={mounted && theme === value}
          title={label}
          onClick={() => setTheme(value)}
          className={cn("inline-flex size-6 items-center justify-center rounded-sm text-text-3 hover:text-text", mounted && theme === value && "bg-highlight text-text")}
        >
          <Icon className="size-3.5" aria-hidden />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}

function SignOutButton({ iconOnly }: { iconOnly?: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await authClient.signOut();
        router.replace("/sign-in");
        router.refresh();
      }}
      title="Sign out"
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-sm text-text-2 hover:bg-surface-3 hover:text-text"
    >
      <LogOut className="size-4" aria-hidden />
      {iconOnly ? <span className="sr-only">Sign out</span> : "Sign out"}
    </button>
  );
}

function NavLink({ item, collapsed, pathname }: { item: NavItem; collapsed: boolean; pathname: string }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? `${item.label}: ${item.hint}` : undefined}
      className={cn(
        "group flex items-start gap-3 rounded-lg px-2.5 py-2 transition-colors",
        active ? "bg-highlight text-text" : "text-text-2 hover:bg-surface-3 hover:text-text",
        collapsed && "justify-center px-0",
      )}
    >
      <item.icon className={cn("mt-0.5 size-4 shrink-0", active ? "text-accent" : "text-text-3 group-hover:text-text-2")} aria-hidden />
      {collapsed ? (
        <span className="sr-only">{item.label}</span>
      ) : (
        <span className="min-w-0">
          <span className={cn("block text-sm leading-5", active && "font-semibold")}>{item.label}</span>
          <span className="block truncate text-xs leading-4 text-text-3">{item.hint}</span>
        </span>
      )}
    </Link>
  );
}

export function AppShell({ user, instanceName, initialCollapsed, children }: { user: ShellUser; instanceName: string; initialCollapsed: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const nav = useNav(user);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => setMoreOpen(false), [pathname]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `cf_sidebar=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; samesite=lax`;
  };

  const primary = nav.filter((n) => n.primary).slice(0, 4);
  const overflow = nav.filter((n) => !primary.includes(n));

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-surface-2 transition-[width] duration-150 md:flex", collapsed ? "w-16" : "w-64")}>
        <div className={cn("flex h-16 items-center px-4", collapsed && "justify-center px-0")}>
          {collapsed ? <BrandMark /> : <Wordmark className="truncate text-lg" />}
        </div>
        {!collapsed && instanceName !== "CertForge" ? <p className="-mt-3 truncate px-4 pb-2 text-xs text-text-3">{instanceName}</p> : null}
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-1">
          {nav.map((item) => (
            <NavLink key={item.href} item={item} collapsed={collapsed} pathname={pathname} />
          ))}
        </nav>
        <div className={cn("border-t p-2", collapsed ? "flex flex-col items-center gap-2" : "")}>
          {collapsed ? null : (
            <div className="mb-2 flex items-center gap-2.5 px-1">
              <span aria-hidden className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-serif text-sm font-semibold text-accent-text">
                {(user.name || user.username || "?").charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{user.name}</span>
                <span className="block truncate text-xs text-text-3">
                  {user.username ? `@${user.username}` : ""}
                  {user.role !== "user" ? ` · ${user.role}` : ""}
                </span>
              </span>
            </div>
          )}
          <div className={cn("flex items-center justify-between gap-2", collapsed && "flex-col")}>
            <ThemeSwitch compact={collapsed} />
            <SignOutButton iconOnly={collapsed} />
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("mt-2 flex h-7 w-full items-center gap-2 rounded-md px-2 text-xs text-text-3 hover:bg-surface-3 hover:text-text", collapsed && "justify-center px-0")}
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            {collapsed ? null : "Collapse"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b bg-surface-2 px-4 md:hidden">
          <Wordmark className="text-base" />
          <span className="truncate text-xs text-text-3">{instanceName !== "CertForge" ? instanceName : ""}</span>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 md:px-8 md:pt-8 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid border-t bg-surface-2 pb-[env(safe-area-inset-bottom)] md:hidden" style={{ gridTemplateColumns: `repeat(${primary.length + 1}, minmax(0, 1fr))` }}>
        {primary.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("flex h-14 flex-col items-center justify-center gap-0.5 text-[11px]", active ? "font-semibold text-text" : "text-text-3")}>
              <span className={cn("inline-flex h-7 w-12 items-center justify-center rounded-full", active && "bg-highlight")}>
                <item.icon className={cn("size-5", active && "text-accent")} aria-hidden />
              </span>
              {item.label}
            </Link>
          );
        })}
        <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
          <DialogTrigger className="flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-text-3">
            <span className="inline-flex h-7 w-12 items-center justify-center">
              <Menu className="size-5" aria-hidden />
            </span>
            More
          </DialogTrigger>
          <DialogContent title={user.name} description={user.username ? `@${user.username}` : undefined}>
            <div className="flex flex-col gap-1">
              {overflow.map((item) => (
                <NavLink key={item.href} item={item} collapsed={false} pathname={pathname} />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t pt-3">
              <ThemeSwitch />
              <SignOutButton />
            </div>
          </DialogContent>
        </Dialog>
      </nav>
    </div>
  );
}
