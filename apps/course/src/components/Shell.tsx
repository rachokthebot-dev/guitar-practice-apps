"use client";

import { usePathname } from "next/navigation";
import { ChartLineUpIcon, HouseIcon, PrinterIcon, WrenchIcon } from "@phosphor-icons/react";
import { AppShell, SidebarItem, SidebarSection } from "@music-apps/shared/app-shell";
import { useT } from "@/i18n/LangProvider";
import { WEEKS } from "@/content/weeks";
import { LangSwitch } from "./LangSwitch";

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { t, weekTitles } = useT();
  const items = [
    { href: "/", label: t.nav.today, icon: HouseIcon },
    { href: "/setup", label: t.nav.setup, icon: WrenchIcon },
    { href: "/benchmarks", label: t.nav.benchmarks, icon: ChartLineUpIcon },
    { href: "/posters", label: t.nav.posters, icon: PrinterIcon },
  ];
  return (
    <AppShell
      appId="course"
      title={t.appTitle}
      footer={<LangSwitch />}
      sidebar={
        <>
          {items.map(({ href, label, icon: Icon }) => {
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
          <SidebarSection label={t.nav.weeks} />
          {WEEKS.map((w, i) => {
            const href = `/week/${w.week}`;
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <SidebarItem
                key={w.week}
                href={href}
                active={active}
                icon={<span className="size-5 grid place-items-center text-xs font-semibold tabular-nums">{w.week}</span>}
                label={weekTitles[i] ?? w.title}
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
