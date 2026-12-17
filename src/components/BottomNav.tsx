"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BarChart3, Megaphone, PencilLine, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  results: BarChart3,
  news: Megaphone,
  marks: PencilLine,
};

export function BottomNav({ items }: { items: { href: string; label: string; icon: keyof typeof ICONS }[] }) {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background sm:hidden">
      <div className="flex justify-around">
        {items.map((it) => {
          const active = pathname === it.href || pathname.startsWith(it.href + "/");
          const Icon = ICONS[it.icon] ?? Home;
          return (
            <Link
              key={it.href}
              href={it.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${active ? "text-primary" : "text-muted"}`}
            >
              <Icon size={19} strokeWidth={active ? 2.2 : 1.8} />
              <span>{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
