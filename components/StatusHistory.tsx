import { formatDate, statusLabel } from "@/lib/workflow";
import type { HistoryRecord } from "@/lib/types";

function eventTimeLabel(remarks: string | null): string | null {
  const text = (remarks ?? "").trim();
  if (text.startsWith("Started ")) return "Started at";
  if (
    text.startsWith("Completed ") ||
    text.startsWith("Mass printing quantity:") ||
    text.startsWith("Heat pressing quantity:") ||
    text.startsWith("Packed by") ||
    text.startsWith("Delivered by") ||
    text.startsWith("Picked up by")
  ) {
    return "Done at";
  }
  return null;
}

export function StatusHistory({
  history,
  compact = false,
}: {
  history: HistoryRecord[];
  compact?: boolean;
}) {
  if (history.length === 0) {
    return <p className="text-sm text-zinc-500">No status history yet.</p>;
  }

  return (
    <ol className="space-y-2">
      {history.map((row) => {
        const timeLabel = eventTimeLabel(row.remarks);
        return (
          <li
            key={row.history_id}
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-semibold">{statusLabel(row.status)}</span>
              <span className="text-xs text-zinc-500">
                {timeLabel ? `${timeLabel} ` : ""}
                {formatDate(row.changed_at)}
              </span>
            </div>
            {!compact ? (
              <p className="text-xs text-zinc-600">
                {row.changed_by_name ?? "System"}
                {row.role_used ? ` (${row.role_used})` : ""}
              </p>
            ) : null}
            {row.remarks ? (
              <p className="mt-1 break-words text-zinc-700">{row.remarks}</p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
