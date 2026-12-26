import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect(
      session.role === "ADMIN"
        ? "/admin"
        : session.role === "CUSTOMER"
          ? "/customer"
          : "/staff/ordered-items"
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-bold">Printing Shop</h1>
        <p className="mb-6 text-sm text-zinc-500">Sign in to continue.</p>
        <LoginForm />
      </div>
    </main>
  );
}
