"use client";

import { authClient } from "@/lib/auth-client";
import UnreadBadge from "@/Components/messages/UnreadBadge";
import { Bell, LogOut, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { userMenuItems } from "./UserSidebar";

export default function UserHeader({ user }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  const isActive = (item) => pathname === item.href;

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-rose-100 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="shrink-0">
        <h1 className="text-lg font-bold text-rose-950 sm:text-xl">
          Welcome Back!
        </h1>
        <p className="hidden text-xs text-gray-400 xl:block">
          Manage your wedding plans in one place.
        </p>
      </div>

      <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex">
        {userMenuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? "bg-rose-600 text-white shadow-lg shadow-rose-200"
                  : "text-gray-500 hover:bg-rose-50 hover:text-rose-600"
              }`}
            >
              <Icon size={17} />
              {item.name}
              {item.name === "Messages" && <UnreadBadge />}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-3">
        <button className="hidden rounded-xl border border-rose-100 p-2.5 text-gray-500 transition hover:bg-rose-50 xl:block">
          <Search size={19} />
        </button>

        <button className="relative rounded-xl border border-rose-100 p-2.5 text-gray-500 transition hover:bg-rose-50">
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>

        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-rose-200 bg-rose-100 font-bold text-rose-700">
          {user?.image ? (
            <Image
              src={user.image}
              alt={user.name || "User"}
              height={100}
              width={100}
              className="h-full w-full object-cover"
            />
          ) : (
            user?.name?.charAt(0)?.toUpperCase() || "U"
          )}
        </div>

        <button
          onClick={handleLogout}
          className="hidden shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-500 transition hover:bg-red-50 hover:text-red-600 lg:flex"
        >
          <LogOut size={17} />
          <span className="hidden xl:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
