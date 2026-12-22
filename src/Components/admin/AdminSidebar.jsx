"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  BriefcaseBusiness,
  LayoutDashboard,
  Users,
  UserRound,
  Wallet,
} from "lucide-react";

export const adminMenuItems = [
  {
    name: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    name: "Manage Users",
    href: "/admin/users",
    icon: Users,
  },
  {
    name: "Manage Services",
    href: "/admin/services",
    icon: BriefcaseBusiness,
  },
  {
    name: "Transactions",
    href: "/admin/transactions",
    icon: Wallet,
  },
  {
    name: "Profile",
    href: "/admin/profile",
    icon: UserRound,
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  const isActive = (item) =>
    pathname === item.href ||
    (item.href !== "/admin" && pathname.startsWith(item.href));

  return (
    <>
      {/* Mobile bottom navigation (desktop links live in AdminHeader) */}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-gray-100 bg-white md:hidden">
        {adminMenuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-1 py-2.5 text-center text-[10px] font-medium leading-tight transition ${
                active ? "text-pink-600" : "text-gray-500"
              }`}
            >
              <Icon size={20} />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
