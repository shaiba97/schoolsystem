import type { ReactNode } from "react";
import { Sidebar } from "@/components/portal/sidebar";
import { MobileTopBar } from "@/components/portal/mobile-top-bar";
import { TopBar } from "@/components/portal/top-bar";
import { CommandPalette } from "@/components/portal/command-palette";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full bg-surface text-on-surface">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <TopBar />
        <main className="flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 md:gap-6 md:p-6">
          {children}
        </main>
        <CommandPalette />
      </div>
    </div>
  );
}
