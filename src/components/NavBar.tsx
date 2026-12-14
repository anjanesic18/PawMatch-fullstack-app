"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  RiCompass3Line,
  RiCompass3Fill,
  RiGroupLine,
  RiGroupFill,
  RiHome5Line,
  RiHome5Fill,
  RiChat3Line,
  RiChat3Fill,
  RiUserLine,
  RiUserFill,
} from "@remixicon/react";

const links = [
  { href: "/map", label: "discover", Icon: RiCompass3Line, IconActive: RiCompass3Fill },
  { href: "/matches", label: "friends", Icon: RiGroupLine, IconActive: RiGroupFill },
  { href: "/home", label: "home", Icon: RiHome5Line, IconActive: RiHome5Fill },
  { href: "/chat", label: "chat", Icon: RiChat3Line, IconActive: RiChat3Fill },
  { href: "/settings", label: "profile", Icon: RiUserLine, IconActive: RiUserFill },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Navbar() {
  const pathname = usePathname();

  return (
        <nav className="absolute inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+24px)] z-50">
      <div className="flex items-center justify-between rounded-2xl bg-white px-5 py-2 shadow-[0_4px_20px_rgba(14,58,97,0.10)]">
        {links.map(({ href, label, Icon, IconActive }) => {
          const active = isActive(pathname, href);
          const I = active ? IconActive : Icon;

          return (
            <Link
              key={label}
              href={href}
              aria-label={label}
              className={[
                "flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95",
                active ? "bg-[#f97d2b] text-white" : "text-[#0e3a61]/55",
              ].join(" ")}
            >
              <I size={22} />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}