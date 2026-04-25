"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Badge, Button } from "./ui/primitives";
import { cn } from "../lib/utils";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/bots", label: "Bots" },
  { href: "/dashboard#risk", label: "Risk" },
  { href: "/settings/deriv", label: "Deriv Settings" }
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground" href="#main-content">
        Skip to content
      </a>
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_32%),radial-gradient(circle_at_80%_20%,rgba(45,212,191,0.10),transparent_30%),linear-gradient(180deg,#07111f_0%,#0a0f1a_48%,#05070d_100%)]" />
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-slate-950/72 p-5 backdrop-blur-xl lg:block">
        <div className="flex items-center justify-between">
          <a href="/" className="text-lg font-bold tracking-tight">Derivbot</a>
          <Badge variant="info">MVP</Badge>
        </div>
        <nav className="mt-8 grid gap-1" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink key={item.label} item={item} active={isActive(pathname, item.href)} />
          ))}
        </nav>
        <EnvironmentCard />
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-slate-950/72 backdrop-blur-xl">
          <div className="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <Button
                type="button"
                variant="secondary"
                className="h-9 px-3"
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation"
                onClick={() => setMobileOpen((open) => !open)}
              >
                Menu
              </Button>
              <a href="/" className="text-base font-bold">Derivbot</a>
              <Badge variant="danger">Dry Run</Badge>
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              <Badge variant="warning">DEMO</Badge>
              <Badge variant="danger">DRY RUN</Badge>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">Demo User</p>
                <p className="text-xs text-muted-foreground">demo@derivbot.local</p>
              </div>
              <div className="grid h-9 w-9 place-items-center rounded-full border border-border bg-white/8 text-sm font-bold" aria-label="Demo user account">DU</div>
            </div>
          </div>
          <nav id="mobile-navigation" className={cn("border-t border-border px-4 py-2 lg:hidden", mobileOpen ? "grid gap-1" : "hidden")} aria-label="Mobile navigation">
            {navItems.map((item) => (
              <NavLink key={item.label} item={item} active={isActive(pathname, item.href)} onClick={() => setMobileOpen(false)} />
            ))}
          </nav>
        </header>
        <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

function NavLink({ item, active, onClick }: { item: { href: string; label: string }; active: boolean; onClick?: () => void }) {
  return (
    <a
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "rounded-md px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70",
        active ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-white/7 hover:text-foreground"
      )}
    >
      {item.label}
    </a>
  );
}

function EnvironmentCard() {
  return (
    <div className="absolute bottom-5 left-5 right-5 rounded-lg border border-border bg-white/[0.04] p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Environment</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge variant="warning">Demo</Badge>
        <Badge variant="danger">Dry Run</Badge>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Live trading remains disabled unless explicitly configured outside this UI.</p>
    </div>
  );
}

function isActive(pathname: string, href: string) {
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
