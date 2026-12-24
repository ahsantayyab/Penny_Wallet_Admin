"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, Banknote, ClipboardList, Gift, HeartHandshake, LayoutDashboard, LifeBuoy, LogOut, Menu, Settings, ShieldAlert, Store, SunMoon, Users, UsersRound, X } from "lucide-react";
import { send } from "@/lib/api";

const GROUPS = [
  { name: "", links: [{ href: "/", label: "Overview", icon: LayoutDashboard }] },
  {
    name: "Money",
    links: [
      { href: "/withdrawals", label: "Withdrawals", icon: Banknote },
      { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
      { href: "/donations", label: "Donations", icon: HeartHandshake },
      { href: "/rewards", label: "Rewards", icon: Gift },
    ],
  },
  {
    name: "People",
    links: [
      { href: "/customers", label: "Customers", icon: Users },
      { href: "/stores", label: "Stores", icon: Store },
      { href: "/families", label: "Families", icon: UsersRound },
      { href: "/support", label: "Support", icon: LifeBuoy },
    ],
  },
  {
    name: "Control",
    links: [
      { href: "/holds", label: "Safety & holds", icon: ShieldAlert },
      { href: "/audit", label: "Audit log", icon: ClipboardList },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

const ROW = "flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-white";
const QUIET = "text-white/75 hover:bg-white/10 hover:text-white";

export function Sidebar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  function switchTheme() {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("pw_admin_theme", dark ? "dark" : "light");
  }

  return (
    <aside className="sticky top-0 z-20 bg-deep text-white print:hidden lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col">
      <div className="flex items-center justify-between px-5 py-4 lg:py-6">
        <Link href="/" className="flex items-center gap-3 text-lg font-bold focus-visible:outline-white">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#d9834f] text-xs font-extrabold text-[#3f1d08]" aria-hidden>PW</span>
          Penny Wallet
        </Link>
        <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="grid h-11 w-11 place-items-center rounded-xl hover:bg-white/10 lg:hidden">{open ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
      <nav className={`${open ? "block" : "hidden"} max-h-[calc(100vh-4.5rem)] overflow-y-auto px-3 pb-4 lg:flex lg:max-h-none lg:flex-1 lg:flex-col`}>
        {GROUPS.map((g) => (
          <div key={g.name} className="mb-4">
            {g.name && <p className="px-3 pb-1.5 text-xs font-medium text-white/60">{g.name}</p>}
            {g.links.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? path === "/" : path.startsWith(href);
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)} className={`${ROW} ${active ? "bg-white text-[#07383a]" : QUIET}`}>
                  <Icon size={18} aria-hidden /> {label}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="mt-auto border-t border-white/15 pt-3">
          <button type="button" onClick={switchTheme} className={`${ROW} ${QUIET}`}><SunMoon size={18} aria-hidden /> Light or dark</button>
          <button type="button" onClick={() => send("/api/auth/logout", "POST").finally(() => window.location.assign("/login"))} className={`${ROW} ${QUIET}`}>
            <LogOut size={18} aria-hidden /> Log out
          </button>
        </div>
      </nav>
    </aside>
  );
}
