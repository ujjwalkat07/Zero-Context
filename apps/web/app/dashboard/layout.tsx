"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Brain,
  Code2,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { clearAuth, getStoredAuth, type AuthResponse } from "@/lib/api";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/dashboard/memories",
    label: "Memory Explorer",
    icon: Brain,
    exact: false,
  },
  {
    href: "/dashboard/keys",
    label: "API Keys",
    icon: KeyRound,
    exact: false,
  },
  {
    href: "/dashboard/docs",
    label: "SDK Documentation",
    icon: Code2,
    exact: false,
  },
];

const EXTERNAL_LINKS = [
  {
    href: "https://github.com/ujjwalkat07/Zero-Context",
    label: "GitHub Repository",
    icon: BookOpen,
  },
  {
    href: "https://ujjwalkatiyar.in/blog/the-engineering-behind-zero-context",
    label: "Engineering Blog",
    icon: Sparkles,
  },
  {
    href: "https://pypi.org/project/zero-context",
    label: "PyPI Package",
    icon: Terminal,
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [auth, setAuth] = React.useState<AuthResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    const stored = getStoredAuth();
    if (!stored) {
      router.replace("/login");
      return;
    }
    setAuth(stored);
    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    clearAuth();
    router.push("/login");
  };

  const displayName = auth?.email.split("@")[0] || "Developer";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090b] text-neutral-400">
        <Loader2 className="mr-2 size-5 animate-spin text-emerald-400" />
        <span className="font-mono text-xs">Authenticating workspace...</span>
      </div>
    );
  }

  const renderNavLinks = () => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        {/* Workspace Brand */}
        <div className="flex items-center justify-between px-2 py-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span className="flex size-7 items-center justify-center rounded-lg bg-white font-mono text-xs font-black text-black shadow-sm">
              Z
            </span>
            <div>
              <div className="text-sm font-bold tracking-tight text-white leading-tight">
                Zero-Context
              </div>
              <div className="text-[11px] font-normal text-neutral-400 leading-tight">
                Memory Engine
              </div>
            </div>
          </Link>
          <Badge
            variant="outline"
            className="border-neutral-800 bg-[#121215] font-mono text-[10px] text-emerald-400"
          >
            v0.2.1
          </Badge>
        </div>

        {/* Primary Navigation */}
        <div>
          <div className="px-2 font-mono text-[10px] font-medium tracking-wider text-neutral-500 uppercase">
            Platform
          </div>
          <nav className="mt-2 space-y-1">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all",
                    isActive
                      ? "bg-neutral-800/90 text-white font-semibold shadow-sm"
                      : "text-neutral-400 hover:bg-neutral-900 hover:text-white"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0 transition-colors",
                      isActive ? "text-emerald-400" : "text-neutral-400"
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Resources */}
        <div>
          <div className="px-2 font-mono text-[10px] font-medium tracking-wider text-neutral-500 uppercase">
            Documentation
          </div>
          <div className="mt-2 space-y-1">
            {EXTERNAL_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-white"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="size-4 text-neutral-500" />
                    <span>{link.label}</span>
                  </span>
                  <ArrowUpRight className="size-3 text-neutral-600" />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {/* Account Info */}
      <div className="border-t border-neutral-800/80 pt-4">
        <div className="flex items-center justify-between gap-3 rounded-xl bg-neutral-950/60 p-2.5 border border-neutral-800/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-neutral-700 bg-neutral-800 font-mono text-[10px] font-bold text-white">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-white">
                {displayName}
              </div>
              <div className="truncate font-mono text-[10px] text-neutral-500">
                {auth?.email}
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            aria-label="Sign out"
            className="size-7 shrink-0 text-neutral-400 hover:text-rose-400"
          >
            <LogOut className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#09090b] text-white selection:bg-emerald-400 selection:text-black">
      {/* Desktop Persistent Sticky Sidebar */}
      <aside className="hidden h-screen w-64 shrink-0 sticky top-0 overflow-y-auto border-r border-neutral-800/80 bg-[#0c0c0e] p-4 md:flex flex-col justify-between">
        {renderNavLinks()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex h-full w-72 flex-col justify-between border-r border-neutral-800 bg-[#0c0c0e] p-4 shadow-2xl">
            <div className="absolute top-4 right-4">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex size-7 items-center justify-center rounded-lg border border-neutral-800 text-neutral-400 hover:text-white"
                aria-label="Close menu"
              >
                <X className="size-4" />
              </button>
            </div>
            {renderNavLinks()}
          </aside>
        </div>
      )}

      {/* Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-neutral-800/80 bg-[#09090b]/80 backdrop-blur-md px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex size-8 items-center justify-center rounded-lg border border-neutral-800 bg-[#121215] text-neutral-400 hover:text-white md:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </button>

            {/* Breadcrumb path */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-neutral-500">Zero-Context</span>
              <span className="text-neutral-600">/</span>
              <span className="font-medium text-neutral-200 capitalize">
                {pathname === "/dashboard"
                  ? "Overview"
                  : pathname.replace("/dashboard/", "").replace("-", " ")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-full border border-neutral-800 bg-[#121215] px-3 py-1 font-mono text-[11px] text-neutral-300">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>pgvector live</span>
            </div>
          </div>
        </header>

        {/* Dynamic Route Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-6 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
