"use client";

import { usePathname } from "next/navigation";
import { ChartLineUpIcon, HouseIcon, PrinterIcon, WrenchIcon } from "@phosphor-icons/react";
import { AppShell, SidebarItem, SidebarSection } from "@music-apps/shared/app-shell";
import { WEEKS } from "@/content/weeks";

const ITEMS = [
  { href: "/", label: "Today", icon: HouseIcon },
  { href: "/setup", label: "Setup", icon: WrenchIcon },
  { href: "/benchmarks", label: "Benchmarks", icon: ChartLineUpIcon },
  { href: "/posters", label: "Posters & cards", icon: PrinterIcon },
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  return (
    <AppShell
      appId="course"
      title="Course"
      sidebar={
        <>
          {ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <SidebarItem
                key={href}
                href={href}
                active={active}
                icon={<Icon className="size-5" weight={active ? "fill" : "regular"} />}
                label={label}
              />
            );
          })}
          <SidebarSection label="Weeks" />
          {WEEKS.map((w) => {
            const href = `/week/${w.week}`;
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <SidebarItem
                key={w.week}
                href={href}
                active={active}
                icon={
                  <span className={`size-5 grid place-items-center text-xs font-semibold tabular-nums ${w.ready ? "" : "opacity-50"}`}>
                    {w.week}
                  </span>
                }
                label={w.title}
              />
            );
          })}
        </>
      }
    >
      {children}
    </AppShell>
  );
}
