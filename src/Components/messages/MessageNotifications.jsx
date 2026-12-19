"use client";

import { authClient } from "@/lib/auth-client";
import { getSocket } from "@/lib/socket";
import { useEffect } from "react";
import toast from "react-hot-toast";

// Toasts when a new realtime message arrives outside the inbox pages.
// (Unread badges on the Messages links are handled by UnreadBadge.)
export default function MessageNotifications() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    let socket = null;

    const handler = (payload) => {
      const message = payload?.message;
      if (!message || message.senderId === userId) return;
      if (window.location.pathname.includes("/messages")) return;

      const body = message.body || "";
      toast.success(
        "New message: " + (body.length > 60 ? body.slice(0, 60) + "..." : body),
        { id: "new-message", duration: 5000 },
      );
    };

    getSocket()
      .then((s) => {
        if (cancelled || !s) return;
        socket = s;
        socket.on("message:new", handler);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      socket?.off("message:new", handler);
    };
  }, [userId]);

  return null;
}
