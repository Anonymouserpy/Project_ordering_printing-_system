import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getCustomerOrders } from "@/app/customer/actions";
import { NewOrderModal } from "@/components/customer/NewOrderModal";
import { formatPeso, orderDateTime, prettyStatus } from "@/lib/staff-ui";
import { QUANTITY_STATUSES, getStageState } from "@/lib/workflow";
import type {
  FabricRecord,
  HistoryRecord,
  ProductRecord,
} from "@/lib/types";

export const instant = false;

export default async function CustomerDashboardPage() {
  const session = await requireCustomer();
  const orders = await getCustomerOrders();

  const products = (await sql`
    SELECT product_id, product_name, category, base_price, description,
           is_active, created_at
    FROM products
    WHERE is_active = TRUE
    ORDER BY product_name ASC
  `) as unknown as ProductRecord[];

  const fabrics = (await sql`
    SELECT fabric_id, fabric_name, gsm, created_at
    FROM fabrics
    ORDER BY fabric_name ASC
  `) as unknown as FabricRecord[];

  const orderIds = orders.map((order) => order.order_id);
  const allHistory =
    orderIds.length > 0
      ? ((await sql`
          SELECT history_id, order_id, status::text AS status,
                 changed_by_id, role_used::text AS role_used,
                 remarks, changed_at
          FROM order_status_history
          WHERE order_id = ANY(${orderIds}::int[])
          ORDER BY history_id ASC
        `) as unknown as HistoryRecord[])
      : [];

  const histories: Record<number, HistoryRecord[]> = {};
  for (const row of allHistory) {
    if (!histories[row.order_id]) histories[row.order_id] = [];
    histories[row.order_id].push(row);
  }

  const activeOrders = orders.filter(
    (order) => order.status !== "FINISHED"
  ).length;
  const completedOrders = orders.filter(
    (order) => order.status === "FINISHED"
  ).length;
  const waitingReview = orders.filter((order) => {
    if (order.status === "FINISHED") return false;
    const stage = getStageState(
      histories[order.order_id] ?? [],
      order.status
    );
    return (
      stage.pendingReview &&
      stage.latestUpload !== null &&
      !QUANTITY_STATUSES.includes(order.status)
    );
  }).length;
  const totalSpent = orders.reduce(
    (sum, order) => sum + Number(order.total_amount || 0),
    0
  );

  const stats = [
    {
      label: "Total Orders",
      value: String(orders.length),
      hint: `Total spent: ${formatPeso(totalSpent)}`,
    },
    {
      label: "In Progress",
      value: String(activeOrders),
      hint: "Orders still being made",
    },
    {
      label: "Waiting for Review",
      value: String(waitingReview),
      hint: "Images or details to approve",
    },
    {
      label: "Completed",
      value: String(completedOrders),
      hint: "Delivered or picked up",
    },
  ];

  const recentOrders = orders.slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Welcome, {session.name}</h1>
          <p className="text-sm text-zinc-600">
            Here is a summary of your orders.
          </p>
        </div>
        <NewOrderModal products={products} fabrics={fabrics} />
      </div>

      {waitingReview > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <p>
            You have {waitingReview}{" "}
            {waitingReview === 1 ? "order" : "orders"} waiting for your review.
          </p>
          <Link
            href="/customer/orders"
            className="font-semibold underline"
          >
            Review now
          </Link>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-bold">{stat.value}</p>
            <p className="text-xs text-zinc-500">{stat.hint}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-zinc-500">
            Recent Orders
          </h2>
          <Link
            href="/customer/orders"
            className="text-sm font-medium text-zinc-700 underline"
          >
            View all orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center text-sm text-zinc-500">
            <p>You have no orders yet.</p>
            <NewOrderModal products={products} fabrics={fabrics} />
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentOrders.map((order) => (
              <Link
                key={order.order_id}
                href="/customer/orders"
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-semibold">Order #{order.order_id}</p>
                  <p className="text-sm text-zinc-600">
                    {order.item_summary || "No item details"}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {formatPeso(order.total_amount)} •{" "}
                    {orderDateTime(order)}
                  </p>
                </div>
                <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {prettyStatus(order.status)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
