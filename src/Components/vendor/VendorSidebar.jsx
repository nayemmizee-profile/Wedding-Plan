"use client";

import { authClient } from "@/lib/auth-client";
import UnreadBadge from "@/Components/messages/UnreadBadge";
import PendingBookingsBadge from "@/Components/vendor/PendingBookingsBadge";
import {
  BriefcaseBusiness,
  CalendarCheck,
  Crown,
  LogOut,
  MessageCircle,
  PlusCircle,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export const vendorMenuItems = [
  {
    name: "Overview",
    href: "/vendor/dashboard/services",
    icon: BriefcaseBusiness,
  },
  {
    name: "Add Service",
    href: "/vendor/dashboard/services/add",
    icon: PlusCircle,
  },
  {
    name: "Booking Requests",
    href: "/vendor/dashboard/bookings",
    icon: CalendarCheck,
  },
  {
    name: "Messages",
    href: "/vendor/dashboard/messages",
    icon: MessageCircle,
  },
  {
    name: "Subscription",
    href: "/vendor/dashboard/subscription",
    icon: Crown,
  },
];

export default function VendorSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const isActive = (item) =>
    pathname === item.href ||
    (item.href !== "/vendor/dashboard" && pathname.startsWith(item.href));

  const handleSignOut = () => {
    authClient.signOut().then(() => {
      router.push("/login");
      router.refresh();
    });
  };

  return (
    <>
      {/* Mobile bottom navigation (desktop links live in VendorHeader) */}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-white/10 bg-[#241A23] text-white md:hidden">
        {vendorMenuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-1 px-1 py-2.5 text-center text-[9px] font-medium leading-tight transition ${
                active ? "text-white" : "text-gray-400"
              }`}
            >
              <span
                className={`rounded-full px-2.5 py-1 transition ${
                  active ? "bg-[#A94F70]" : ""
                }`}
              >
                <Icon size={18} />
              </span>
              {item.name}
              {item.name === "Messages" && <UnreadBadge />}
              {item.name === "Booking Requests" && (
                <PendingBookingsBadge />
              )}
            </Link>
          );
        })}

        <button
          onClick={handleSignOut}
          className="flex flex-col items-center gap-1 px-1 py-2.5 text-center text-[9px] font-medium leading-tight text-gray-400 transition hover:text-red-400"
        >
          <span className="rounded-full px-2.5 py-1">
            <LogOut size={18} />
          </span>
          Sign Out
        </button>
      </nav>
    </>
  );
}
