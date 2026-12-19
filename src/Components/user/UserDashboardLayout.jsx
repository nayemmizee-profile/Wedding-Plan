"use client";

import UserHeader from "./UserHeader";
import UserSidebar from "./UserSidebar";

export default function UserDashboardLayout({ children, user }) {
  return (
    <div className="min-h-screen bg-[#FFF8F8]">
      <UserHeader user={user} />
      <UserSidebar />
      <main className="p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8">{children}</main>
    </div>
  );
}
