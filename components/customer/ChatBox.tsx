"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { sendMessage } from "@/app/actions/messages";
import { usePolling } from "@/components/usePolling";
import type { ChatManager, MessageRecord } from "@/lib/types";

function ChatThread({
  managerId,
  managerName,
  currentUserId,
}: {
  managerId: number;
  managerName: string;
  currentUserId: number;
}) {
  const [text, setText] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const {
    data: messages,
    error,
    refresh,
  } = usePolling<MessageRecord[]>(async () => {
    const response = await fetch(`/api/poll/messages?managerId=${managerId}`, {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Could not load messages.");
    return (await response.json()) as MessageRecord[];
  }, 2500);

  const list = messages ?? [];
  const lastMessageId =
    list.length > 0 ? list[list.length - 1].message_id : 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lastMessageId]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSendError(null);
    if (!text.trim()) {
      setSendError("Write a message first.");
      return;
    }
    const body = text;
    startTransition(async () => {
      const result = await sendMessage(managerId, body);
      if (result.error) {
        setSendError(result.error);
        return;
      }
      setText("");
      await refresh();
    });
  }

  return (
    <div className="space-y-2">
      <div className="h-64 space-y-2 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3">
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">
            No messages yet. Send a message to {managerName}.
          </p>
        ) : (
          list.map((message) => {
            const mine = message.sender_id === currentUserId;
            return (
              <div
                key={message.message_id}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={
                    mine
                      ? "max-w-[80%] rounded-xl bg-zinc-900 px-3 py-1.5 text-sm text-white"
                      : "max-w-[80%] rounded-xl bg-white px-3 py-1.5 text-sm text-zinc-800 ring-1 ring-zinc-200"
                  }
                >
                  {!mine && message.sender_name ? (
                    <p className="text-[11px] font-semibold text-zinc-500">
                      {message.sender_name}
                    </p>
                  ) : null}
                  <p className="whitespace-pre-line break-words">
                    {message.body}
                  </p>
                  <p
                    className={
                      mine
                        ? "mt-1 text-[10px] text-zinc-300"
                        : "mt-1 text-[10px] text-zinc-400"
                    }
                  >
                    {new Date(message.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {sendError ? <p className="text-xs text-red-600">{sendError}</p> : null}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={pending}
          placeholder={`Message ${managerName}`}
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}

export function ChatBox({
  currentUserId,
  managers,
}: {
  currentUserId: number;
  managers: ChatManager[];
}) {
  const [selectedId, setSelectedId] = useState<number>(
    () => managers[0]?.user_id ?? 0
  );
  const selectedManager =
    managers.find((manager) => manager.user_id === selectedId) ?? managers[0];

  return (
    <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-zinc-500">
          Chat with Manager
        </h2>
        {managers.length > 1 && selectedManager ? (
          <select
            value={selectedManager.user_id}
            onChange={(event) => setSelectedId(Number(event.target.value))}
            aria-label="Select manager"
            className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm"
          >
            {managers.map((manager) => (
              <option key={manager.user_id} value={manager.user_id}>
                {manager.name}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {selectedManager ? (
        <ChatThread
          key={selectedManager.user_id}
          managerId={selectedManager.user_id}
          managerName={selectedManager.name}
          currentUserId={currentUserId}
        />
      ) : (
        <p className="text-sm text-zinc-500">
          No manager account is available right now.
        </p>
      )}
    </section>
  );
}
