"use client";

import { getSocket } from "@/lib/socket";
import { Loader2, Send } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ChatBox({
  conversation,
  currentUserId,
  accentClass = "bg-rose-600 text-white",
  onRead,
}) {
  const conversationId = conversation?._id || conversation?.id;
  const otherUser = conversation?.otherUser;
  const isCustomer =
    String(currentUserId) === String(conversation?.customerId);

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const scrollRef = useRef(null);
  const tempIdsRef = useRef(new Set());
  const onReadRef = useRef(onRead);

  useEffect(() => {
    onReadRef.current = onRead;
  });

  const markRead = useCallback(async () => {
    try {
      await fetch(`/api/messages/${conversationId}`, { method: "PATCH" });
      onReadRef.current?.();
    } catch {}
  }, [conversationId]);

  const loadMessages = useCallback(async () => {
    const res = await fetch(`/api/messages/${conversationId}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      throw new Error(data.message || "Failed to load messages");
    }
    return data.messages || [];
  }, [conversationId]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const list = await loadMessages();
        if (!cancelled) {
          setMessages(list);
          if (
            list.some(
              (m) => m.receiverId === currentUserId && !m.isRead,
            )
          ) {
            markRead();
          }
        }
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
  }, [loadMessages, markRead, currentUserId]);

  // Realtime updates (with polling fallback)
  useEffect(() => {
    let cancelled = false;
    let socket = null;

    const handleNew = (payload) => {
      const message = payload?.message;
      if (!message || message.conversationId !== conversationId) return;

      setMessages((prev) => {
        if (message.clientTempId && prev.some((m) => m._id === message.clientTempId)) {
          tempIdsRef.current.delete(message.clientTempId);
          return prev.map((m) => (m._id === message.clientTempId ? message : m));
        }
        if (prev.some((m) => m._id === message._id)) return prev;
        return [...prev, message];
      });

      if (message.senderId !== currentUserId) markRead();
    };

    const handleError = (payload) => {
      const tempId = payload?.clientTempId;
      if (tempId) {
        tempIdsRef.current.delete(tempId);
        setMessages((prev) => prev.filter((m) => m._id !== tempId));
      }
      if (payload?.message) setError(payload.message);
    };

    const handleReadReceipt = (payload) => {
      if (payload?.conversationId !== conversationId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.senderId === currentUserId ? { ...m, isRead: true } : m,
        ),
      );
    };

    (async () => {
      try {
        socket = await getSocket();
        if (cancelled || !socket) return;
        socket.on("message:new", handleNew);
        socket.on("message:error", handleError);
        socket.on("message:read", handleReadReceipt);
      } catch {}
    })();

    const interval = setInterval(async () => {
      try {
        const list = await loadMessages();
        if (cancelled) return;
        setMessages((prev) => {
          const pendingTemps = prev.filter((m) => tempIdsRef.current.has(m._id));
          const byId = new Map(list.map((m) => [m._id, m]));
          for (const temp of pendingTemps) {
            if (!byId.has(temp._id)) byId.set(temp._id, temp);
          }
          return [...byId.values()].sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
          );
        });
      } catch {}
    }, 10000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      socket?.off("message:new", handleNew);
      socket?.off("message:error", handleError);
      socket?.off("message:read", handleReadReceipt);
    };
  }, [conversationId, currentUserId, loadMessages, markRead]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;

    const clientTempId =
      "temp-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    const temp = {
      _id: clientTempId,
      id: clientTempId,
      conversationId,
      senderId: currentUserId,
      receiverId: otherUser?.id,
      senderAccountType: isCustomer ? "user" : "vendor",
      body: text,
      isRead: false,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    tempIdsRef.current.add(clientTempId);
    setMessages((prev) => [...prev, temp]);
    setInput("");
    setError("");

    let socketSent = false;

    try {
      const socket = await getSocket().catch(() => null);
      if (socket?.connected) {
        socket.emit("message:send", {
          conversationId,
          receiverId: otherUser?.id,
          body: text,
          clientTempId,
        });
        socketSent = true;
      }
    } catch {}

    setTimeout(
      async () => {
        if (!tempIdsRef.current.has(clientTempId)) return;
        try {
          const res = await fetch(`/api/messages/${conversationId}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body: text }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) {
            throw new Error(data.message || "Failed to send message");
          }
          tempIdsRef.current.delete(clientTempId);
          setMessages((prev) =>
            prev.some((m) => m._id === data.message._id)
              ? prev.filter((m) => m._id !== clientTempId)
              : prev.map((m) => (m._id === clientTempId ? data.message : m)),
          );
        } catch (err) {
          tempIdsRef.current.delete(clientTempId);
          setMessages((prev) => prev.filter((m) => m._id !== clientTempId));
          setError(err.message || "Failed to send message");
        }
      },
      socketSent ? 3000 : 0,
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-rose-100 font-bold text-rose-600">
          {otherUser?.image ? (
            <Image
              src={otherUser.image}
              alt={otherUser.name || "User"}
              height={100}
              width={100}
              className="h-full w-full object-cover"
            />
          ) : (
            otherUser?.name?.charAt(0)?.toUpperCase() || "U"
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-800">
            {otherUser?.name || "User"}
          </p>
          <p className="text-xs capitalize text-gray-400">
            {otherUser?.accountType === "vendor" ? "Vendor" : "Customer"}
          </p>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F8] px-4 py-4"
      >
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin text-rose-600" size={30} />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-16 text-center text-sm text-gray-400">
            No messages yet. Say hello!
          </p>
        ) : (
          messages.map((message) => {
            const mine =
              String(message.senderId) === String(currentUserId);
            return (
              <div
                key={message._id}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 ${
                    mine
                      ? accentClass + " rounded-br-md"
                      : "rounded-bl-md border border-gray-100 bg-white text-gray-800 shadow-sm"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {message.body}
                  </p>
                  <p
                    className={`mt-1 text-right text-[10px] ${
                      mine ? "text-white/70" : "text-gray-400"
                    }`}
                  >
                    {formatTime(message.createdAt)}
                    {mine
                      ? message.pending
                        ? " • Sending"
                        : message.isRead
                          ? " • Seen"
                          : ""
                      : ""}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-gray-100 bg-white px-3 py-3">
        {error && (
          <p className="pb-2 text-xs text-red-500">{error}</p>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-end gap-2"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            rows={1}
            maxLength={1000}
            placeholder="Type a message..."
            className="max-h-32 flex-1 resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-rose-400"
          />

          <button
            type="submit"
            disabled={!input.trim()}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${accentClass}`}
          >
            <Send size={16} />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
