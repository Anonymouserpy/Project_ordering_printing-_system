import Link from "next/link";
import { requireCustomer } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

export const instant = false;

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireCustomer();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/customer" className="text-lg font-bold">
            Printing Shop
          </Link>
          <nav className="flex flex-1 flex-wrap items-center gap-1 text-sm">
            <Link
              href="/customer"
              className="rounded-lg px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Dashboard
            </Link>
            <Link
              href="/customer/orders"
              className="rounded-lg px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100"
            >
              My Orders
            </Link>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="font-semibold">{session.name}</span>
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-zinc-300 px-3 py-1.5 font-medium hover:bg-zinc-100"
              >
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
