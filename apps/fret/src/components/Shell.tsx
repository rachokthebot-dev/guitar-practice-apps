"use client";

import { usePathname } from "next/navigation";
import { ChartBarIcon, LightningIcon, MetronomeIcon } from "@phosphor-icons/react";
import { AppShell, SidebarItem } from "@music-apps/shared/app-shell";

const ITEMS = [
  { href: "/", label: "Practice", icon: LightningIcon },
  { href: "/timing", label: "In time", icon: MetronomeIcon },
  { href: "/stats", label: "Heatmap & stats", icon: ChartBarIcon },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  return (
    <AppShell
      appId="fret"
      title="Fret Sprint"
      sidebar={ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return <SidebarItem key={href} href={href} active={active} icon={<Icon className="size-5" weight={active ? "fill" : "regular"} />} label={label} />;
      })}
    >
      {children}
    </AppShell>
  );
}
