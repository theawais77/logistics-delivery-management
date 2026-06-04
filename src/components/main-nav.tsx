"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/auth";

type NavItem = { href: string; label: string };

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  admin: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/shipments", label: "Shipments" },
    { href: "/shipments/new", label: "Create" },
    { href: "/assignments", label: "Assign" },
    { href: "/reports", label: "Reports" },
    { href: "/db", label: "ADBMS" }
  ],
  staff: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/shipments", label: "Shipments" },
    { href: "/shipments/new", label: "Create" },
    { href: "/assignments", label: "Assign" },
    { href: "/reports", label: "Reports" },
    { href: "/db", label: "ADBMS" }
  ],
  driver: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/shipments", label: "My Deliveries" },
    { href: "/reports", label: "Reports" }
  ],
  customer: [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/shipments", label: "My Shipments" },
    { href: "/shipments/new", label: "Book Shipment" }
  ]
};

const GUEST_NAV: NavItem[] = [{ href: "/db", label: "ADBMS" }];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/shipments/new") return pathname === "/shipments/new";
  if (href === "/shipments") return pathname === "/shipments" || pathname.startsWith("/shipments/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MainNav({ role }: { role: UserRole | null }) {
  const pathname = usePathname();
  const items = role ? NAV_BY_ROLE[role] : GUEST_NAV;

  return (
    <nav className="main-nav">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={isActive(pathname, item.href) ? "nav-link active" : "nav-link"}
          aria-current={isActive(pathname, item.href) ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
