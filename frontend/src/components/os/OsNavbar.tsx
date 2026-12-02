"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  LayoutDashboard,
  Sparkles,
  Users,
  Bot,
  Clock,
  Search,
  User,
  LogOut,
  Lock,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import { cn } from "@/lib/utils";

export interface OsNavbarProps {
  currentPath?: string;
  pageLabel?: string;
}

const NAV_LINKS = [
  { href: "/", label: "Chart", icon: Compass },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/insights", label: "Insights", icon: Sparkles },
  { href: "/match", label: "Match", icon: Users },
  { href: "/oracle", label: "Oracle", icon: Bot },
  { href: "/prashna", label: "Prashna", icon: Clock },
];

export function OsNavbar({ currentPath, pageLabel }: OsNavbarProps) {
  const pathnameFromHook = usePathname();
  const router = useRouter();
  const { primaryProfile, setPrimaryProfile } = useUser();

  const activePath = currentPath || pathnameFromHook || "/";

  const isActive = (href: string) => {
    if (href === "/") return activePath === "/";
    return activePath.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#FFFFFF] border-b-[2px] border-[#0D1117]">
      {/* Top Browser Chrome Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Brand + Window Dots */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#0D1117] bg-[#003F91]" />
            <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#0D1117] bg-white" />
            <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#0D1117] bg-white" />
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 px-2.5 py-1 bg-[#003F91] text-white border-[1.5px] border-[#0D1117] shadow-[2px_2px_0px_#0D1117] hover:bg-[#004DB3] transition-colors"
          >
            <Compass className="w-4 h-4" />
            <span className="font-mono font-bold text-xs tracking-wider uppercase">
              ASTRO-NAUGHT.OS
            </span>
          </Link>
        </div>

        {/* Retro OS Browser Address Bar */}
        <div className="flex-1 min-w-[200px] max-w-md hidden md:flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 px-3 py-1.5 bg-[#F5F6F8] border-[1.5px] border-[#0D1117] font-mono text-xs text-[#0D1117]">
            <Lock className="w-3.5 h-3.5 text-[#0E8A5F] shrink-0" />
            <span className="truncate">
              astro-naught.os{activePath === "/" ? "/launchpad" : activePath}
              {pageLabel ? ` · ${pageLabel}` : ""}
            </span>
          </div>
          <button
            type="button"
            onClick={() => router.push(primaryProfile ? "/oracle" : "/")}
            className="px-3 py-1.5 bg-[#003F91] text-white border-[1.5px] border-[#0D1117] shadow-[2px_2px_0px_#0D1117] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none font-mono text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer hover:bg-[#004DB3]"
            title={primaryProfile ? "Consult Multi-Agent Oracle" : "Calculate Birth Chart"}
          >
            <Search className="w-3.5 h-3.5" />
            <span>{primaryProfile ? "Consult" : "Compute"}</span>
          </button>
        </div>

        {/* Active Profile Switcher Pill */}
        <div className="flex items-center gap-2 shrink-0">
          {primaryProfile ? (
            <div className="flex items-center border-[1.5px] border-[#0D1117] bg-[#E8EFFA] shadow-[2px_2px_0px_#0D1117]">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-3 py-1.5 text-xs font-mono font-bold text-[#003F91] hover:bg-[#DCE7F9] transition-colors"
                title="View Personal Cosmic OS Dashboard"
              >
                <User className="w-3.5 h-3.5" />
                <span className="max-w-[110px] truncate">{primaryProfile.name}</span>
                <span className="hidden sm:inline px-1.5 py-0.5 bg-[#003F91] text-white text-[10px] uppercase">
                  {(primaryProfile.ayanamsa_type || "kp").toUpperCase()}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPrimaryProfile(null);
                  if (activePath !== "/") router.push("/");
                }}
                className="px-2 py-1.5 border-l-[1.5px] border-[#0D1117] text-[#0D1117] hover:bg-[#C82333] hover:text-white transition-colors cursor-pointer"
                title="Clear Active Profile"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/"
              className="flex items-center gap-1.5 px-3 py-1.5 border-[1.5px] border-[#0D1117] bg-[#F5F6F8] hover:bg-[#E8EFFA] text-xs font-mono font-bold text-[#0D1117] shadow-[2px_2px_0px_#0D1117]"
            >
              <User className="w-3.5 h-3.5 text-[#003F91]" />
              <span>Set Profile</span>
            </Link>
          )}
        </div>
      </div>

      {/* Sub-Bar Navigation Tabs */}
      <nav
        aria-label="Primary OS Navigation"
        className="border-t-[1.5px] border-[#0D1117] bg-[#F5F6F8] overflow-x-auto"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center gap-1.5 py-1.5 min-w-max">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider border-[1.5px] transition-all",
                  active
                    ? "bg-[#003F91] text-white border-[#0D1117] shadow-[2px_2px_0px_#0D1117]"
                    : "bg-white text-[#0D1117] border-transparent hover:border-[#0D1117] hover:bg-[#E8EFFA]"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

export default OsNavbar;
