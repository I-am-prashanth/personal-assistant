"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Daily goals" },
  { href: "/sports", label: "Sports" },
  { href: "/targets", label: "Targets" },
];

export default function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Sections"
      className="mb-6 flex items-center justify-evenly gap-2 px-1 py-2"
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={[
              "relative whitespace-nowrap px-1 py-2 text-[15px] font-semibold transition-colors duration-200",
              "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-pink-500",
              "after:origin-center after:transition-transform after:duration-200 motion-reduce:transition-none motion-reduce:after:transition-none",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pink-500 focus-visible:rounded",
              active
                ? "text-pink-500 after:scale-x-100"
                : "text-slate-100 after:scale-x-0 hover:text-white",
            ].join(" ")}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}


// https://github.com/I-am-prashanth/personal-assistant.git