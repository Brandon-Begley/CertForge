import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="ruled flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Wordmark className="text-2xl" />
          <p className="text-sm text-text-2">Your study notebook for IT certifications.</p>
        </div>
        <div className="overflow-hidden rounded-xl shadow-[0_1px_2px_rgb(60_45_20/0.06),0_8px_24px_rgb(60_45_20/0.08)]">{children}</div>
        <p className="mt-6 text-center text-xs text-text-3">
          CertForge is an independent open-source project, not affiliated with any certification vendor.
        </p>
      </div>
    </main>
  );
}
