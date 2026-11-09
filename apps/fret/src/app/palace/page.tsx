import { SidebarMenuButton } from "@music-apps/shared/app-shell";
import { Shell } from "@/components/Shell";
import { Palace } from "@/components/Palace";

export const metadata = { title: "Memory palace · Fret Sprint" };

export default function PalacePage() {
  return (
    <Shell>
      <div className="flex-1 w-full max-w-3xl mx-auto px-4 lg:px-8 py-4 lg:py-6 space-y-6">
        <header className="flex items-center gap-1 lg:hidden"><SidebarMenuButton /></header>
        <Palace />
      </div>
    </Shell>
  );
}
