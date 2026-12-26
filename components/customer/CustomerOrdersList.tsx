/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { ChatBox } from "@/components/customer/ChatBox";
import { NewOrderModal } from "@/components/customer/NewOrderModal";
import { OrderProgressModal } from "@/components/customer/OrderProgressModal";
import { ReviewModal } from "@/components/customer/ReviewModal";
import { usePolling } from "@/components/usePolling";
import { formatPeso, orderDateTime, prettyStatus } from "@/lib/staff-ui";
import { QUANTITY_STATUSES, getStageState } from "@/lib/workflow";
import type {
  ChatManager,
  CustomerPollOrder,
  FabricRecord,
  ProductRecord,
} from "@/lib/types";

function statusBadge(order: CustomerPollOrder): string {
  if (order.status === "FINISHED") return "Finished";
  if (order.status === "APPROVED" && order.accepted_by_id === null) {
    return "Approved - Waiting Acceptance";
  }
  if (order.accepted_by_id !== null) {
    return order.is_started ? "Under Process" : prettyStatus(order.status);
  }
  return `Ready for ${prettyStatus(order.status)}`;
}

function footerStatus(order: CustomerPollOrder): {
  text: string;
  className: string;
} {
  if (order.status === "FINISHED") {
    return { text: "Completed", className: "bg-green-50 text-green-700" };
  }
  if (order.accepted_by_id !== null) {
    if (order.is_started) {
      return {
        text: `Under Process — ${prettyStatus(order.status)} by ${
          order.accepted_by_name ?? "Staff"
        }`,
        className: "bg-amber-50 text-amber-800",
      };
    }
    return {
      text: `Accepted by ${order.accepted_by_name ?? "Staff"} (${
        order.accepted_by_role ?? "STAFF"
      })`,
      className: "bg-gray-100 text-gray-700",
    };
  }
  if (order.stage_ready) {
    const text =
      order.status === "APPROVED"
        ? "Waiting for staff acceptance"
        : `Ready for ${
            order.required_role
              ? prettyStatus(order.required_role)
              : prettyStatus(order.status)
          }`;
    return { text, className: "bg-blue-50 text-blue-700" };
  }
  return {
    text: prettyStatus(order.status),
    className: "bg-gray-100 text-gray-700",
  };
}

export function CustomerOrdersList({
  initialOrders,
  products,
  fabrics,
  currentUserId,
  managers,
}: {
  initialOrders: CustomerPollOrder[];
  products: ProductRecord[];
  fabrics: FabricRecord[];
  currentUserId: number;
  managers: ChatManager[];
}) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reviewId, setReviewId] = useState<number | null>(null);

  const { data, refresh } = usePolling<CustomerPollOrder[]>(async () => {
    const response = await fetch("/api/poll/customer-orders", {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Could not load orders.");
    return (await response.json()) as CustomerPollOrder[];
  }, 3000);

  const orders = data ?? initialOrders;

  if (orders.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-8 text-center text-sm text-zinc-500 shadow-sm">
          <p>You have no orders yet.</p>
          <NewOrderModal products={products} fabrics={fabrics} />
        </div>
        <ChatBox currentUserId={currentUserId} managers={managers} />
      </>
    );
  }

  const selectedOrder =
    orders.find((order) => order.order_id === selectedId) ?? null;
  const selectedHistory = selectedOrder ? selectedOrder.history : [];

  const reviewOrder =
    orders.find((order) => order.order_id === reviewId) ?? null;
  const reviewHistory = reviewOrder ? reviewOrder.history : [];
  const reviewStage =
    reviewOrder ? getStageState(reviewHistory, reviewOrder.status) : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {orders.map((order) => {
          const footer = footerStatus(order);
          const stage = getStageState(order.history, order.status);
          const canReview =
            stage.pendingReview &&
            stage.latestUpload !== null &&
            !QUANTITY_STATUSES.includes(order.status);
          return (
            <div
              key={order.order_id}
              className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setSelectedId(order.order_id)}
                className="flex w-full cursor-pointer flex-col text-left"
              >
                <div className="mb-3 flex h-40 items-center justify-center overflow-hidden rounded-lg bg-gray-50">
                  {order.image_url ? (
                    <img
                      src={order.image_url}
                      alt={`Customer design for order ${order.order_id}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <p className="px-3 text-center text-sm text-zinc-500">
                      No customer design
                    </p>
                  )}
                </div>

                <div className="mb-1 flex items-start justify-between gap-2">
                  <p className="font-bold">Order #{order.order_id}</p>
                  <span className="shrink-0 rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                    {statusBadge(order)}
                  </span>
                </div>

                <p className="text-sm text-zinc-700">{order.customer_name}</p>
                <p className="text-sm text-zinc-600">
                  {order.item_summary || "No item details"}
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  {formatPeso(order.total_amount)} • {orderDateTime(order)}
                </p>

                <p
                  className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${footer.className}`}
                >
                  {footer.text}
                </p>
              </button>

              {canReview ? (
                <button
                  type="button"
                  onClick={() => setReviewId(order.order_id)}
                  className="mt-2 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Review
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      <ChatBox currentUserId={currentUserId} managers={managers} />

      {selectedOrder ? (
        <OrderProgressModal
          key={`${selectedOrder.order_id}-${selectedOrder.status}-${selectedHistory.length}`}
          order={selectedOrder}
          history={selectedHistory}
          onClose={() => setSelectedId(null)}
          onReview={() => setReviewId(selectedOrder.order_id)}
        />
      ) : null}

      {reviewOrder && reviewStage?.latestUpload ? (
        <ReviewModal
          key={`${reviewOrder.order_id}-${reviewStage.latestUpload.historyId}`}
          order={reviewOrder}
          imageUrl={reviewStage.latestUpload.url}
          note={reviewStage.latestUpload.note}
          onClose={() => setReviewId(null)}
          onReviewed={refresh}
        />
      ) : null}
    </>
  );
}
