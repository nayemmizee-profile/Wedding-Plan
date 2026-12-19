"use client";

import VendorHeader from "@/Components/vendor/VendorHeader";
import VendorSidebar from "@/Components/vendor/VendorSidebar";

export default function VendorDashboardLayout({ user, children }) {
  return (
    <div className="min-h-screen bg-[#FAF7F8]">
      <VendorHeader user={user} />
      <VendorSidebar />

      <main className="p-4 pb-24 md:p-7 lg:p-9">{children}</main>
    </div>
  );
}
