import Link from "next/link";
import { redirect } from "next/navigation";
import { getSetting } from "@certforge/database";
import { ClearOfflineData } from "@/components/offline-support";
import { Notice } from "@/components/ui/notice";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { db } from "@/server/db";
import { getCurrentUser, isSetupComplete } from "@/server/session";
import { SignInForm } from "./sign-in-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  if (!(await isSetupComplete())) redirect("/setup");
  if (await getCurrentUser()) redirect("/dashboard");
  const policy = await getSetting(db(), "registration_policy");
  return (
    <Panel>
      <PanelHeader title="Sign in" />
      <PanelBody>
        {/* Nobody is signed in here, so nothing saved for offline use should remain on this device. */}
        <ClearOfflineData />
        {deleted === "1" ? (
          <Notice tone="success" className="mb-4">
            Your account and its study data were deleted.
          </Notice>
        ) : null}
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
