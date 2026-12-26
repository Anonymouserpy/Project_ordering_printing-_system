/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveStage, rejectStage } from "@/app/actions/customer-orders";
import {
  parseNamingSizingData,
  parseNamingSizingNote,
  statusLabel,
} from "@/lib/workflow";
import type { OrderStatus } from "@/lib/types";

export function ReviewModal({
  order,
  imageUrl,
  note,
  onClose,
  onReviewed,
}: {
  order: { order_id: number; status: OrderStatus };
  imageUrl: string;
  note: string;
  onClose: () => void;
  onReviewed?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const namingData =
    order.status === "NAMING_SIZING" ? parseNamingSizingData(note) : null;
  const namingDetails =
    order.status === "NAMING_SIZING" && !namingData
      ? parseNamingSizingNote(note)
      : null;
  const filledPieces =
    namingData?.pieces.filter(
      (piece) => piece.name.trim() || piece.number.trim()
    ) ?? [];

  function handleApprove() {
    setError(null);
    startTransition(async () => {
      const result = await approveStage(order.order_id);
      if (result.error) {
        setError(result.error);
        return;
      }
      onReviewed?.();
      onClose();
      router.refresh();
    });
  }

  function handleReject() {
    setError(null);
    if (!comment.trim()) {
      setError("Write a comment before rejecting.");
      return;
    }
    startTransition(async () => {
      const result = await rejectStage(order.order_id, comment);
      if (result.error) {
        setError(result.error);
        return;
      }
      onReviewed?.();
      onClose();
      router.refresh();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">
            Review {statusLabel(order.status)} — Order #{order.order_id}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100"
          >
            Close
          </button>
        </div>

        {namingData ? (
          <div className="mb-3 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm">
            <p className="font-semibold text-zinc-900">
              Naming &amp; Sizing Details
            </p>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Size Breakdown
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(namingData.sizes)
                  .filter(([, count]) => count > 0)
                  .map(([size, count]) => (
                    <span
                      key={size}
                      className="rounded-lg bg-white px-2.5 py-1 font-medium text-zinc-800 ring-1 ring-zinc-200"
                    >
                      {size}: {count}
                    </span>
                  ))}
              </div>
            </div>
            {filledPieces.length > 0 ? (
              <div className="overflow-x-auto">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Per-Piece Details
                </p>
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
              <p className="text-zinc-600">Notes: {namingData.notes}</p>
            ) : null}
          </div>
        ) : namingDetails ? (
          <div className="mb-3 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm">
            <p>
              <span className="font-medium">Size:</span> {namingDetails.size}
            </p>
            <p>
              <span className="font-medium">Color:</span> {namingDetails.color}
            </p>
            <p>
              <span className="font-medium">Name:</span> {namingDetails.name}
            </p>
            {namingDetails.jerseyNumber ? (
              <p>
                <span className="font-medium">Jersey number:</span>{" "}
                {namingDetails.jerseyNumber}
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <div className="mb-3 flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
              <img
                src={imageUrl}
                alt={`Uploaded ${statusLabel(order.status).toLowerCase()}`}
                className="max-h-96 w-auto object-contain"
              />
            </div>

            {note ? (
              <p className="mb-3 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600">
                Note: {note}
              </p>
            ) : null}
          </>
        )}

        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          rows={3}
          placeholder="Comment (required when rejecting)"
          className="mb-3 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />

        {error ? (
          <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={handleReject}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            Reject
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={handleApprove}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
          >
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}
