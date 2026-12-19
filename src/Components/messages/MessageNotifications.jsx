"use client";

import { authClient } from "@/lib/auth-client";
import { getSocket } from "@/lib/socket";
import { useEffect } from "react";
import toast from "react-hot-toast";

// Toasts when a new realtime message or booking event arrives outside
// the relevant page. (Badges are handled by UnreadBadge and
// PendingBookingsBadge.)
export default function MessageNotifications() {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id;
  const accountType = session?.user?.accountType || session?.user?.role;

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    let socket = null;

    const messageHandler = (payload) => {
      const message = payload?.message;
      if (!message || message.senderId === userId) return;
      if (window.location.pathname.includes("/messages")) return;

      const body = message.body || "";
      toast.success(
        "New message: " + (body.length > 60 ? body.slice(0, 60) + "..." : body),
        { id: "new-message", duration: 5000 },
      );
    };

    const bookingNewHandler = (payload) => {
      const booking = payload?.booking;
      if (!booking || accountType !== "vendor") return;
      if (window.location.pathname.includes("/vendor/dashboard/bookings")) return;

      toast.success(
        "New booking request: " + (booking.serviceName || "Service"),
        { id: "new-booking", duration: 5000 },
      );
    };

    const bookingUpdatedHandler = (payload) => {
      const booking = payload?.booking;
      if (!booking || payload.customerId !== userId) return;
      if (window.location.pathname.includes("/user/my-bookings")) return;

      const label =
        booking.status === "accepted"
          ? "Booking accepted: "
          : "Booking rejected: ";
      toast.success(label + (booking.serviceName || "Service"), {
        id: "booking-updated",
        duration: 5000,
      });
    };

    getSocket()
      .then((s) => {
        if (cancelled || !s) return;
        socket = s;
        socket.on("message:new", messageHandler);
        socket.on("booking:new", bookingNewHandler);
        socket.on("booking:updated", bookingUpdatedHandler);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      socket?.off("message:new", messageHandler);
      socket?.off("booking:new", bookingNewHandler);
      socket?.off("booking:updated", bookingUpdatedHandler);
    };
  }, [userId, accountType]);

  return null;
}
