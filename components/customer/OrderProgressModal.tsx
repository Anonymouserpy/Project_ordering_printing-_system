/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect } from "react";
import { StatusHistory } from "@/components/StatusHistory";
import {
  findApprovedMockUpUrl,
  formatPeso,
  prettyStatus,
} from "@/lib/staff-ui";
import {
  QUANTITY_STATUSES,
  findHeatPressingQuantity,
  findMassPrintingQuantity,
  findNamingSizingData,
  findSewerAssignment,
  formatDate,
  formatMoney,
  getStageState,
  parseOrderItems,
  parseOrderNotes,
  statusLabel,
} from "@/lib/workflow";
import type { CustomerOrderCard, HistoryRecord, OrderStatus } from "@/lib/types";

const PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "MOCK_UP", label: "Mock Up" },
  { status: "TEST_PRINTING", label: "Test Printing" },
  { status: "NAMING_SIZING", label: "Naming Sizing" },
  { status: "MASS_PRINTING", label: "Mass Printing" },
  { status: "HEAT_PRESSING", label: "Heat Pressing" },
  { status: "CUTTING", label: "Cutting" },
  { status: "SEWING", label: "Sewing" },
  { status: "PACKAGING", label: "Packaging" },
];

const STATUS_RANK: Record<OrderStatus, number> = {
  APPROVED: 0,
  MOCK_UP: 1,
  TEST_PRINTING: 2,
  NAMING_SIZING: 3,
  MASS_PRINTING: 4,
  HEAT_PRESSING: 5,
  CUTTING: 6,
  SEWING: 7,
  PACKAGING: 8,
  DELIVERY: 9,
  FINISHED: 10,
};

export function OrderProgressModal({
  order,
  history,
  onClose,
  onReview,
}: {
  order: CustomerOrderCard;
  history: HistoryRecord[];
  onClose: () => void;
  onReview: () => void;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const stage = getStageState(history, order.status);
  const massQuantity = findMassPrintingQuantity(history);
  const heatQuantity = findHeatPressingQuantity(history);
  const extraNotes = parseOrderNotes(order.notes);
  const items = parseOrderItems(order.notes);
  const namingData = findNamingSizingData(history);
  const sewerAssignment = findSewerAssignment(history);
  const orderedQty = items.reduce((sum, item) => sum + item.quantity, 0);
  const filledPieces =
    namingData?.pieces.filter(
      (piece) => piece.name.trim() || piece.number.trim()
    ) ?? [];
  const currentRank = STATUS_RANK[order.status];
  const canReview =
    stage.pendingReview &&
    stage.latestUpload &&
    !QUANTITY_STATUSES.includes(order.status);
  const approvedMockUp = findApprovedMockUpUrl(history);
  const imageUrl = approvedMockUp ?? order.image_url;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Order #${order.order_id} progress`}
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold">Order #{order.order_id}</h2>
            <p className="text-sm text-zinc-600">
              {order.customer_name} · {order.item_summary || "No item details"}
            </p>
            <p className="text-xs text-zinc-500">
              ₱{formatMoney(order.total_amount)} •{" "}
              {formatDate(order.order_date)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {items.length > 0 ? (
          <div className="mb-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
              Ordered Items
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-zinc-200"
                >
                  <p className="text-sm font-semibold text-zinc-900">
                    {item.name}
                  </p>
                  <p className="text-xs text-zinc-500">{item.category}</p>
                  {item.fabric ? (
                    <p className="text-xs text-zinc-500">
                      Fabric: {item.fabric}
                    </p>
                  ) : null}
                  <div className="mt-2 flex items-center justify-between border-t border-zinc-100 pt-2 text-sm">
                    <span className="text-zinc-700">
                      Qty: {item.quantity}
                    </span>
                    <span className="font-semibold text-zinc-900">
                      {formatPeso(item.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {namingData ? (
          <div className="mb-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
              Naming &amp; Sizing Details
            </p>
            {orderedQty > 0 ? (
              <p className="mb-2 text-sm font-semibold text-zinc-900">
                Ordered Quantity: {orderedQty} pcs
              </p>
            ) : null}
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Size Breakdown
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              {Object.entries(namingData.sizes)
                .filter(([, count]) => count > 0)
                .map(([size, count]) => (
                  <span
                    key={size}
                    className="rounded-lg bg-white px-2.5 py-1 text-sm font-medium text-zinc-800 ring-1 ring-zinc-200"
                  >
                    {size}: {count}
                  </span>
                ))}
            </div>
            {filledPieces.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase text-zinc-500">
                      <th className="pb-1 pr-3">#</th>
                      <th className="pb-1 pr-3">Size</th>
                      <th className="pb-1 pr-3">Name</th>
                      <th className="pb-1">Number</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filledPieces.map((piece, index) => (
                      <tr
                        key={index}
                        className="border-t border-zinc-200"
                      >
                        <td className="py-1 pr-3 text-zinc-500">
                          {index + 1}
                        </td>
                        <td className="py-1 pr-3 font-medium text-zinc-800">
                          {piece.size}
                        </td>
                        <td className="py-1 pr-3 text-zinc-800">
                          {piece.name}
                        </td>
                        <td className="py-1 text-zinc-800">
                          {piece.number}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {namingData.notes ? (
              <p className="mt-2 text-sm text-zinc-600">
                Notes: {namingData.notes}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mb-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
            Progress
          </p>
          <div className="flex items-start gap-1 overflow-x-auto pb-1">
            {PROGRESS_STEPS.map((step, index) => {
              const rank = index + 1;
              const done = currentRank > rank;
              const current = currentRank === rank;
              return (
                <div
                  key={step.status}
                  className="flex min-w-[68px] flex-1 flex-col items-center text-center"
                >
                  <span
                    className={
                      done
                        ? "flex h-7 w-7 items-center justify-center rounded-full bg-green-600 text-xs font-bold text-white"
                        : current
                          ? "flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white"
                          : "flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-600"
                    }
                  >
                    {done ? "✓" : index + 1}
                  </span>
                  <span
                    className={
                      current
                        ? "mt-1 text-[11px] font-semibold text-zinc-900"
                        : "mt-1 text-[11px] text-zinc-500"
                    }
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mb-4 grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
              {approvedMockUp ? "Approved Mock Up Design" : "Uploaded Image"}
            </p>
            <div className="flex h-56 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-gray-50">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`Latest image for order ${order.order_id}`}
                  className="max-h-56 w-full object-contain"
                />
              ) : (
                <p className="px-3 text-center text-sm text-zinc-500">
                  {order.status === "SEWING"
                    ? "No image is needed for sewing."
                    : "No image yet"}
                </p>
              )}
            </div>
            {stage.latestUpload?.note && stage.latestUpload.url === imageUrl ? (
              <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
                Note: {stage.latestUpload.note}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
              Current Stage
            </p>
            {order.is_started ? (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
                Under Process — {prettyStatus(order.status)}
              </p>
            ) : (
              <p className="text-sm font-semibold text-zinc-900">
                {prettyStatus(order.status)}
              </p>
            )}
            {massQuantity !== null ? (
              <p className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
                Mass printing completed: {massQuantity} pieces.
              </p>
            ) : null}
            {heatQuantity !== null ? (
              <p className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
                Heat pressing completed: {heatQuantity} pieces.
              </p>
            ) : null}
            {sewerAssignment ? (
              <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
                <p className="font-medium">Sewing Assignment</p>
                <ul className="mt-1 space-y-0.5 text-xs">
                  {sewerAssignment.sewers.map((entry, index) => (
                    <li
                      key={`${entry.name}-${index}`}
                      className="flex justify-between gap-2"
                    >
                      <span>{entry.name}</span>
                      <span>{entry.quantity} pcs</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {canReview ? (
              <>
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
                  {order.status === "NAMING_SIZING"
                    ? "Staff submitted naming & sizing details for you to review."
                    : `Staff uploaded a ${statusLabel(order.status).toLowerCase()} image for you to review.`}
                </p>
                <button
                  type="button"
                  onClick={onReview}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Review
                </button>
              </>
            ) : stage.approved ? (
              <p className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
                You approved this stage.
              </p>
            ) : stage.rejected ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                You rejected this stage. Staff will upload a new image.
              </p>
            ) : QUANTITY_STATUSES.includes(order.status) ? (
              <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700">
                Staff is working on {statusLabel(order.status).toLowerCase()}.
                This stage does not need customer approval.
              </p>
            ) : (
              <p className="text-sm text-zinc-500">
                No image is waiting for your review.
              </p>
            )}
            {extraNotes ? (
              <p className="whitespace-pre-line rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
                Notes: {extraNotes}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500">
            Status History
          </h3>
          <StatusHistory history={history} />
        </div>
      </div>
    </div>
  );
}
