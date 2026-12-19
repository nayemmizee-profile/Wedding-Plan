"use client";

import { getSocket } from "@/lib/socket";
import { useCallback, useEffect, useState } from "react";

export default function UnreadBadge({ badgeClass = "bg-rose-600" }) {
  const [count, setCount] = useState(0);

  const loadCount = useCallback(async () => {
    try {
      const res = await fetch("/api/messages/unread-count");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) return data.unreadCount || 0;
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
        socket.on("message:new", load);
        socket.on("conversation:updated", load);
        socket.on("message:read", load);
      })
      .catch(() => {});

    const interval = setInterval(load, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      socket?.off("message:new", load);
      socket?.off("conversation:updated", load);
      socket?.off("message:read", load);
    };
  }, [loadCount]);

  if (!count) return null;

  return (
    <span
      className={`absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold text-white ${badgeClass}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
