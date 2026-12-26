"use client";

import { useEffect, useRef, useState } from "react";
import { usePolling } from "@/components/usePolling";
import type { CustomerNotification } from "@/lib/types";

const STORAGE_KEY = "customer-notifications-last-seen";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [lastSeenId, setLastSeenId] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { data } = usePolling<CustomerNotification[]>(async () => {
    const response = await fetch("/api/poll/customer-notifications", {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Could not load updates.");
    return (await response.json()) as CustomerNotification[];
  }, 3000);

  useEffect(() => {
    try {
      const stored = Number(window.localStorage.getItem(STORAGE_KEY) ?? "0");
      if (Number.isFinite(stored) && stored > 0) setLastSeenId(stored);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  useEffect(() => {
    function onMouseDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, []);

  const notifications = data ?? [];
  const unreadCount = notifications.filter(
    (notification) => notification.id > lastSeenId
  ).length;

  function toggleOpen() {
    if (!open && notifications.length > 0) {
      const newestId = notifications[0].id;
      setLastSeenId(newestId);
      try {
        window.localStorage.setItem(STORAGE_KEY, String(newestId));
      } catch {
        // Ignore storage errors.
      }
    }
    setOpen(!open);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={`Notifications${
          unreadCount > 0 ? ` (${unreadCount} new)` : ""
        }`}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 ? (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[85vw] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl">
          <div className="border-b border-zinc-100 px-3 py-2">
            <p className="text-sm font-bold text-zinc-900">Notifications</p>
          </div>
          {notifications.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-zinc-500">
              No updates yet.
            </p>
          ) : (
            <ul className="max-h-80 divide-y divide-zinc-100 overflow-y-auto">
              {notifications.slice(0, 12).map((notification) => (
                <li key={notification.id} className="px-3 py-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-semibold text-zinc-900">
                      {notification.title}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {new Date(notification.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-zinc-700">{notification.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
