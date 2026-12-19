"use client";

import { authClient } from "@/lib/auth-client";
import { getSocket } from "@/lib/socket";
import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import ChatBox from "./ChatBox";
import ConversationList from "./ConversationList";

export default function MessagesInbox({
  accentClass = "bg-rose-600 text-white",
}) {
  const { data: session, isPending } = authClient.useSession();
  const currentUserId = session?.user?.id;

  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [initialId] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("conversationId") ||
        ""
      : "",
  );

  const loadConversations = useCallback(async () => {
    const res = await fetch("/api/messages");
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to load conversations");
    }
    return data.conversations || [];
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const list = await loadConversations();
        if (cancelled) return;
        setConversations(list);
        const wanted =
          initialId && list.some((c) => String(c._id) === String(initialId))
            ? initialId
            : "";
        setSelectedId(
          (prev) => prev || wanted || String(list[0]?._id || ""),
        );
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [loadConversations, initialId]);

  useEffect(() => {
    let cancelled = false;
    let socket = null;
    let timer = null;

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const list = await loadConversations();
          if (!cancelled) setConversations(list);
        } catch {}
      }, 300);
    };

    getSocket()
      .then((s) => {
        if (cancelled || !s) return;
        socket = s;
        socket.on("conversation:updated", refresh);
        socket.on("message:new", refresh);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      clearTimeout(timer);
      socket?.off("conversation:updated", refresh);
      socket?.off("message:new", refresh);
    };
  }, [loadConversations]);

  const selected =
    conversations.find((c) => String(c._id) === String(selectedId)) || null;

  const handleSelect = (conversation) => {
    setSelectedId(String(conversation._id));
    setConversations((prev) =>
      prev.map((c) =>
        String(c._id) === String(conversation._id)
          ? { ...c, unreadCount: 0 }
          : c,
      ),
    );
  };

  const handleRead = useCallback(() => {
    setConversations((prev) =>
      prev.map((c) =>
        String(c._id) === String(selectedId) ? { ...c, unreadCount: 0 } : c,
      ),
    );
  }, [selectedId]);

  if (loading || isPending) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-rose-600" size={35} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-white p-10 text-center">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-rose-950">Messages</h1>
        <p className="mt-2 text-sm text-gray-500">
          Chat with {selected?.otherUser?.accountType === "vendor" ? "vendors" : "customers"} about your bookings.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <div className="max-h-[320px] overflow-y-auto rounded-2xl border border-rose-100 bg-white shadow-sm lg:max-h-[640px]">
          <ConversationList
            conversations={conversations}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        </div>

        <div className="h-[560px] overflow-hidden rounded-2xl border border-rose-100 bg-white shadow-sm lg:h-[640px]">
          {selected ? (
            <ChatBox
              key={selected._id}
              conversation={selected}
              currentUserId={currentUserId}
              accentClass={accentClass}
              onRead={handleRead}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-gray-400">
              Select a conversation to start chatting
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
