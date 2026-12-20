"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/registration", label: "Registration" },
  { href: "/admin/catalog", label: "Add a certification" },
  { href: "/admin/packs", label: "Certification packs" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/backups", label: "Backups" },
  { href: "/admin/audit", label: "Audit log" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Administration" className="mb-4 flex gap-1 overflow-x-auto border-b">
      {TABS.map((t) => {
        const active = t.href === "/admin" ? pathname === "/admin" : pathname.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} className={cn("-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap", active ? "border-accent font-medium text-text" : "border-transparent text-text-2 hover:text-text")}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
