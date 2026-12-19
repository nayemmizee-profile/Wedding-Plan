"use client";

import { authClient } from "@/lib/auth-client";
import UnreadBadge from "@/Components/messages/UnreadBadge";
import {
  CalendarDays,
  Heart,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export const userMenuItems = [
  {
    name: "Overview",
    href: "/user/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Bookings",
    href: "/user/my-bookings",
    icon: CalendarDays,
  },
  {
    name: "Messages",
    href: "/user/messages",
    icon: MessageCircle,
  },
  {
    name: "Favorites",
    href: "/favorites",
    icon: Heart,
  },
  {
    name: "Profile Settings",
    href: "/user/profile",
    icon: UserRound,
  },
];

export default function UserSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  const isActive = (item) => pathname === item.href;

  return (
    <>
      {/* Mobile bottom navigation (desktop links live in UserHeader) */}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-rose-100 bg-white lg:hidden">
        {userMenuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-1 px-1 py-2.5 text-center text-[9px] font-semibold leading-tight transition ${
                active ? "text-rose-600" : "text-gray-500"
              }`}
            >
              <Icon size={19} />
              {item.name}
              {item.name === "Messages" && <UnreadBadge />}
            </Link>
          );
        })}

        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 px-1 py-2.5 text-center text-[9px] font-semibold leading-tight text-gray-500 transition hover:text-red-600"
        >
          <LogOut size={19} />
          Sign Out
        </button>
      </nav>
    </>
  );
}
