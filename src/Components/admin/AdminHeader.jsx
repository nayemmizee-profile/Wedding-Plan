"use client";

import { authClient } from "@/lib/auth-client";
import { LogOut, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { adminMenuItems } from "@/Components/admin/AdminSidebar";

export default function AdminHeader() {
  const router = useRouter();
  const pathname = usePathname();

  const { data: session } = authClient.useSession();

  const handleLogout = async () => {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  };

  const isActive = (item) =>
    pathname === item.href ||
    (item.href !== "/admin" && pathname.startsWith(item.href));

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b border-gray-100 bg-white px-5 md:px-8">
      <div className="shrink-0">
        <h1 className="text-lg font-bold text-gray-900">Administration</h1>

        <p className="hidden text-xs text-gray-500 sm:block">
          Manage your platform from one place
        </p>
      </div>

      <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex">
        {adminMenuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-all ${
                active
                  ? "bg-pink-50 text-pink-600 shadow-sm"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <Icon size={17} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full bg-green-50 px-3 py-2 lg:flex">
          <ShieldCheck size={16} className="text-green-600" />

          <span className="text-xs font-semibold text-green-700">
            Administrator
          </span>
        </div>

        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-pink-100 font-semibold text-pink-600">
          {session?.user?.image ? (
            <Image
              src={session.user.image}
              alt={session.user.name || "Admin"}
              height={100}
              width={100}
              className="h-full w-full object-cover"
            />
          ) : (
            session?.user?.name?.charAt(0)?.toUpperCase() || "A"
          )}
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
        >
          <LogOut size={17} />
          <span className="hidden sm:block">Logout</span>
        </button>
      </div>
    </header>
  );
}
