"use client";

import { authClient } from "@/lib/auth-client";
import { motion } from "framer-motion";
import { Bell, Gem, LogOut, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { vendorMenuItems } from "@/Components/vendor/VendorSidebar";
import PendingBookingsBadge from "@/Components/vendor/PendingBookingsBadge";
import UnreadBadge from "@/Components/messages/UnreadBadge";

export default function VendorHeader({ user }) {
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
    <header className="sticky top-0 z-30 flex min-h-[76px] items-center gap-3 border-b border-white/10 bg-[#241A23] px-5 text-white md:px-8">
      <Link
        href="/vendor/dashboard"
        className="flex shrink-0 items-center gap-2.5"
      >
        <span className="rounded-xl bg-[#A94F70] p-2">
          <Gem size={18} />
        </span>

        <span className="hidden xl:block">
          <span className="block text-base font-bold leading-tight tracking-wide">
            Vendor Dashboard
          </span>
          <span className="block text-[10px] text-pink-200">
            Vendor Workspace
          </span>
        </span>
      </Link>

      <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex">
        {vendorMenuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex shrink-0 items-center gap-2 overflow-hidden rounded-full px-3.5 py-2.5 text-sm transition ${
                active
                  ? "text-white"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activeMenu"
                  className="absolute inset-0 z-0 rounded-full bg-[#A94F70] shadow-lg shadow-pink-950/20"
                  transition={{
                    type: "spring",
                    stiffness: 350,
                    damping: 30,
                  }}
                />
              )}

              <Icon className="relative z-10" size={17} />
              <span className="relative z-10">{item.name}</span>
              {item.name === "Booking Requests" && (
                <PendingBookingsBadge inline />
              )}
              {item.name === "Messages" && <UnreadBadge />}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3">
        <button className="hidden rounded-full bg-white/10 p-2.5 text-gray-200 transition hover:bg-[#A94F70] lg:block">
          <Search size={19} />
        </button>

        <Link
          href="/vendor/dashboard/bookings"
          aria-label="Booking requests"
          className="relative hidden rounded-full bg-white/10 p-2.5 text-gray-200 transition hover:bg-[#A94F70] lg:block"
        >
          <Bell size={19} />
          <PendingBookingsBadge />
        </Link>

        <div className="flex items-center gap-3 border-l border-white/15 pl-3">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#A94F70] font-semibold text-white">
            {user.image ? (
              <Image
                src={user.image}
                alt={user.name}
                height={100}
                width={100}
                className="h-full w-full object-cover"
              />
            ) : (
              user.name?.charAt(0)?.toUpperCase()
            )}
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="hidden shrink-0 items-center gap-2 rounded-full px-3 py-2.5 text-sm text-gray-300 transition hover:bg-red-500/10 hover:text-red-400 md:flex"
        >
          <LogOut size={17} />
          <span className="hidden xl:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
