import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/panel";
import { AdminNav } from "./admin-nav";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHeader eyebrow="Admin" title="Run this server" description="People, invitations, certification packs and the audit log. Only administrators see this." />
      <AdminNav />
      {children}
    </>
  );
}
