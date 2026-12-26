import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getSession } from "@/lib/auth";

export const instant = false;

export default async function RegisterPage() {
  const session = await getSession();
  if (session) {
    redirect(
      session.role === "CUSTOMER" ? "/customer" : "/staff/ordered-items"
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-100 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-bold">Create customer account</h1>
        <p className="mb-6 text-sm text-zinc-500">
          Register to place printing orders.
        </p>
        <RegisterForm />
      </div>
    </main>
  );
}
