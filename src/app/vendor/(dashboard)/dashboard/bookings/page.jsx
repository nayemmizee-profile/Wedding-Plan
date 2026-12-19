"use client";

import BookingTable from "@/Components/vendor/BookingTable";
import { CalendarCheck, Loader2 } from "lucide-react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function BookingRequestsContent() {
  const router = useRouter();

  const [bookings, setBookings] = useState([]);
  const [unreadByUserId, setUnreadByUserId] = useState({});
  const [filter, setFilter] = useState("all");

  const [counts, setCounts] = useState({
    pending: 0,
    accepted: 0,
    rejected: 0,
  });

  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  // Load vendor bookings
  const loadBookings = useCallback(async () => {
    const response = await fetch(`/api/vendor/bookings?status=${filter}`, {
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Failed to load bookings");
    }

    return result;
  }, [filter]);

  const fetchBookings = useCallback(async () => {
    try {
      const result = await loadBookings();

      setBookings(result.bookings || []);

      setCounts(
        result.counts || {
          pending: 0,
          accepted: 0,
          rejected: 0,
        },
      );
    } catch (error) {
      console.error("Booking Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  }, [loadBookings]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const result = await loadBookings();

        if (!cancelled) {
          setBookings(result.bookings || []);

          setCounts(
            result.counts || {
              pending: 0,
              accepted: 0,
              rejected: 0,
            },
          );
        }
      } catch (error) {
        if (!cancelled) console.error("Booking Fetch Error:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [loadBookings]);

  // Accept / Reject booking
  const handleAction = async (id, status) => {
    const action = status === "accepted" ? "accept" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this booking?`)) {
      return;
    }

    try {
      setProcessingId(id);

      const response = await fetch(`/api/vendor/bookings/${id}/${action}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update booking");
      }

      await fetchBookings();
    } catch (error) {
      console.error("Booking Action Error:", error);
      alert(error.message);
    } finally {
      setProcessingId(null);
    }
  };

  // Unread message counts per customer (for the Message button badge)
  useEffect(() => {
    const loadUnread = async () => {
      try {
        const res = await fetch("/api/messages");
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success) {
          const map = {};
          for (const conv of data.conversations || []) {
            if (conv.otherUser?.id && conv.unreadCount > 0) {
              map[conv.otherUser.id] =
                (map[conv.otherUser.id] || 0) + conv.unreadCount;
            }
          }
          setUnreadByUserId(map);
        }
      } catch {}
    };
    loadUnread();
  }, []);

  // Open (or create) a chat with this booking's customer
  const handleMessage = async (booking) => {
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverId: booking.userId,
          serviceId: booking.serviceId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Could not open conversation");
      }
      router.push("/vendor/dashboard/messages?conversationId=" + data.conversation._id);
    } catch (error) {
      alert(error.message || "Could not open conversation");
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Header */}
      <div>
        <p className="text-sm font-medium text-[#A94F70]">BOOKING MANAGEMENT</p>

        <h1 className="mt-2 text-3xl font-bold text-[#33232D]">
          Booking Requests
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Review and manage your customer booking requests.
        </p>
      </div>

      {/* Pending Requests */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
            <CalendarCheck size={25} />
          </div>

          <div>
            <p className="text-2xl font-bold text-[#33232D]">
              {counts.pending}
            </p>

            <p className="text-sm text-gray-500">Pending Requests</p>
          </div>
        </div>
      </div>

      {/* Status Filters */}
      <div className="flex flex-wrap gap-2">
        {["all", "pending", "accepted", "rejected"].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`rounded-xl px-5 py-2.5 text-sm font-medium capitalize transition ${
              filter === status
                ? "bg-[#A94F70] text-white"
                : "border bg-white text-gray-600 hover:border-[#A94F70]"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Booking Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-[#A94F70]" size={35} />
        </div>
      ) : (
        <BookingTable
          bookings={bookings}
          onAction={handleAction}
          onMessage={handleMessage}
          unreadByUserId={unreadByUserId}
          processingId={processingId}
        />
      )}
    </div>
  );
}

function BookingRequestsSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-pulse">
      <div className="h-8 w-64 rounded-lg bg-gray-200" />
      <div className="h-24 rounded-2xl bg-gray-100" />
      <div className="h-10 w-80 rounded-xl bg-gray-100" />
      <div className="h-64 rounded-2xl bg-gray-100" />
    </div>
  );
}

export default function BookingRequestsPage() {
  return (
    <Suspense fallback={<BookingRequestsSkeleton />}>
      <BookingRequestsContent />
    </Suspense>
  );
}
