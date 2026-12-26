import { sql } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { getChatManagers, getCustomerOrdersPoll } from "@/lib/poll-data";
import { CustomerOrdersList } from "@/components/customer/CustomerOrdersList";
import { NewOrderModal } from "@/components/customer/NewOrderModal";
import { NotificationBell } from "@/components/customer/NotificationBell";
import type { FabricRecord, ProductRecord } from "@/lib/types";

export const instant = false;

export default async function CustomerOrdersPage() {
  const session = await requireCustomer();
  const orders = await getCustomerOrdersPoll(session.userId);
  const managers = await getChatManagers();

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

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">My Orders</h1>
          <p className="text-sm text-zinc-600">
            Track your approved orders, mockups, and production progress.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <NewOrderModal products={products} fabrics={fabrics} />
        </div>
      </div>
      <CustomerOrdersList
        initialOrders={orders}
        products={products}
        fabrics={fabrics}
        currentUserId={session.userId}
        managers={managers}
      />
    </div>
  );
}
