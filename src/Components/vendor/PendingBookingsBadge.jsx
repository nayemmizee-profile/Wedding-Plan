"use client";

import { getSocket } from "@/lib/socket";
import { useCallback, useEffect, useState } from "react";

// Live pending-booking-request count for vendors.
// Default: absolute pill (position inside a relative parent such as the
// bell link). inline: small static pill next to a text label.
export default function PendingBookingsBadge({ inline = false }) {
  const [count, setCount] = useState(0);

  const loadCount = useCallback(async () => {
    try {
      const res = await fetch("/api/vendor/bookings?status=pending");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) return data.counts?.pending || 0;
    } catch {}
    return 0;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let socket = null;

    const load = async () => {
      const nextCount = await loadCount();
      if (!cancelled) setCount(nextCount);
    };

    load();

    getSocket()
      .then((s) => {
        if (cancelled || !s) return;
        socket = s;
        socket.on("booking:new", load);
        socket.on("booking:updated", load);
      })
      .catch(() => {});

    const interval = setInterval(load, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      socket?.off("booking:new", load);
      socket?.off("booking:updated", load);
    };
  }, [loadCount]);

  if (!count) return null;

  const label = count > 99 ? "99+" : count;

  if (inline) {
    return (
      <span className="relative z-10 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A94F70] px-1 text-[9px] font-bold text-white">
        {label}
      </span>
    );
  }

  return (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#A94F70] px-1 text-[9px] font-bold text-white ring-2 ring-[#241A23]">
      {label}
    </span>
  );
}
