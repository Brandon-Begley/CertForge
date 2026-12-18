import Link from "next/link";
import { redirect } from "next/navigation";
import { getSetting } from "@certforge/database";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { db } from "@/server/db";
import { getCurrentUser, isSetupComplete } from "@/server/session";
import { SignInForm } from "./sign-in-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function SignInPage() {
  if (!(await isSetupComplete())) redirect("/setup");
  if (await getCurrentUser()) redirect("/dashboard");
  const policy = await getSetting(db(), "registration_policy");
  return (
    <Panel>
      <PanelHeader title="Sign in" />
      <PanelBody>
        <SignInForm />
        {policy === "open" ? (
          <p className="mt-4 text-sm text-text-2">
            New here?{" "}
            <Link href="/register" className="text-accent hover:underline">
              Create an account
            </Link>
          </p>
        ) : null}
      </PanelBody>
    </Panel>
  );
}
