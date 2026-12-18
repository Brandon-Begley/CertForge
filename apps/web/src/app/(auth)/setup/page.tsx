import { redirect } from "next/navigation";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { db } from "@/server/db";
import { isSetupComplete } from "@/server/session";
import { setupTokenRequired } from "@/server/setup";
import { SetupForm } from "./setup-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set up" };

export default async function SetupPage() {
  if (await isSetupComplete()) redirect("/sign-in");
  return (
    <Panel>
      <PanelHeader title="Welcome to CertForge" description="Create the administrator account to get started. This page closes once it exists." />
      <PanelBody>
        <SetupForm tokenRequired={await setupTokenRequired(db())} />
      </PanelBody>
    </Panel>
  );
}
