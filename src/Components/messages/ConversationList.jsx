"use client";

import Image from "next/image";

function formatListTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const today = new Date();
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();

  return sameDay
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString([], { day: "numeric", month: "short" });
}

export default function ConversationList({
  conversations,
  selectedId,
  onSelect,
}) {
  if (!conversations.length) {
    return (
      <div className="p-6 text-center text-sm leading-6 text-gray-400">
        No conversations yet.
        <br />
        Start a chat from a service or booking.
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {conversations.map((conversation) => {
        const other = conversation.otherUser;
        const selected =
          String(conversation._id) === String(selectedId);

        return (
          <button
            key={conversation._id}
            type="button"
            onClick={() => onSelect(conversation)}
            className={`flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-rose-50/60 ${
              selected ? "bg-rose-50" : "bg-white"
            }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-rose-100 font-bold text-rose-600">
              {other?.image ? (
                <Image
                  src={other.image}
                  alt={other.name || "User"}
                  height={100}
                  width={100}
                  className="h-full w-full object-cover"
                />
              ) : (
                other?.name?.charAt(0)?.toUpperCase() || "U"
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-semibold text-gray-800">
                  {other?.name}
                </p>
                <span className="shrink-0 text-[10px] text-gray-400">
                  {formatListTime(conversation.lastMessageAt)}
                </span>
              </div>

              <p
                className={`truncate text-xs ${
                  conversation.unreadCount > 0
                    ? "font-semibold text-gray-700"
                    : "text-gray-400"
                }`}
              >
                {conversation.lastMessagePreview || "Say hello!"}
              </p>
            </div>

            {conversation.unreadCount > 0 && (
              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {conversation.unreadCount > 99
                  ? "99+"
                  : conversation.unreadCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
