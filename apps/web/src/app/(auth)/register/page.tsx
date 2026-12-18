import Link from "next/link";
import { redirect } from "next/navigation";
import { getSetting } from "@certforge/database";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { db } from "@/server/db";
import { findUsableInvite } from "@/server/invites";
import { isSetupComplete } from "@/server/session";
import { RegisterForm } from "./register-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  if (!(await isSetupComplete())) redirect("/setup");
  const { invite: token } = await searchParams;
  const d = db();
  const policy = await getSetting(d, "registration_policy");
  const invite = policy === "closed" ? null : await findUsableInvite(d, token);
  const allowed = policy !== "closed" && (!!invite || policy === "open");
  return (
    <Panel>
      <PanelHeader title="Create your account" description={invite ? "You have been invited to this CertForge instance." : undefined} />
      <PanelBody>
        {allowed ? (
          <RegisterForm invite={invite ? token! : null} invitedEmail={invite?.email ?? null} />
        ) : (
          <Notice tone="warning" title={token && policy !== "closed" ? "This invitation is not valid" : "Registration is closed"}>
            {token && policy !== "closed" ? "It may have expired, been revoked, or already been used. Ask an administrator for a new link." : "Ask an administrator for an invitation."}
          </Notice>
        )}
        <p className="mt-4 text-sm text-text-2">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </PanelBody>
    </Panel>
  );
}
