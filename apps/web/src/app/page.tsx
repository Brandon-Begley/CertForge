import { redirect } from "next/navigation";
import { getCurrentUser, isSetupComplete } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!(await isSetupComplete())) redirect("/setup");
  redirect((await getCurrentUser()) ? "/dashboard" : "/sign-in");
}
