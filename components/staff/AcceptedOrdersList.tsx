/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { ProductionModal } from "@/components/staff/ProductionModal";
import { usePolling } from "@/components/usePolling";
import { formatPeso, orderDateTime, prettyStatus } from "@/lib/staff-ui";
import type { StaffAcceptedOrder } from "@/lib/types";

export function AcceptedOrdersList({
  initialOrders,
}: {
  initialOrders: StaffAcceptedOrder[];
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data, refresh } = usePolling<StaffAcceptedOrder[]>(async () => {
    const response = await fetch("/api/poll/staff-accepted-orders", {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Could not load accepted orders.");
    return (await response.json()) as StaffAcceptedOrder[];
  }, 3000);

  const orders = data ?? initialOrders;

  // After Done (or when the order leaves this list), the modal unmounts.
  const selectedOrder =
    orders.find((order) => order.order_id === selectedId) ?? null;

  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 shadow-sm">
        You have no accepted orders. Accept one from Ordered Items.
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {orders.map((order) => {
          const imageUrl = order.latest_image_url;
          return (
            <button
              key={order.order_id}
              type="button"
              onClick={() => setSelectedId(order.order_id)}
              className="rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-sm transition hover:shadow-md"
            >
              <div className="mb-3 flex h-40 items-center justify-center overflow-hidden rounded-lg bg-gray-50">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={`Latest upload for order ${order.order_id}`}
                    className="max-h-40 w-auto object-contain"
                  />
                ) : (
                  <p className="px-3 text-center text-sm text-zinc-500">
                    No image yet.
                  </p>
                )}
              </div>

              <div className="mb-1 flex items-start justify-between gap-2">
                <p className="font-bold">Order #{order.order_id}</p>
                <span
                  className={
                    order.is_started
                      ? "shrink-0 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white"
                      : "shrink-0 rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-semibold text-white"
                  }
                >
                  {order.is_started ? "Under Process" : prettyStatus(order.status)}
                </span>
              </div>

              <p className="text-sm text-zinc-700">{order.customer_name}</p>
              {order.is_started ? (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  Stage: {prettyStatus(order.status)}
                </p>
              ) : null}
              <p className="mt-1 text-sm text-zinc-500">
                {formatPeso(order.total_amount)} • {orderDateTime(order)}
              </p>
            </button>
          );
        })}
      </div>

      {selectedOrder ? (
        <ProductionModal
          key={`${selectedOrder.order_id}-${selectedOrder.status}-${selectedOrder.is_started}`}
          order={selectedOrder}
          history={selectedOrder.history}
          onClose={() => setSelectedId(null)}
          onChanged={refresh}
        />
      ) : null}
    </>
  );
}
