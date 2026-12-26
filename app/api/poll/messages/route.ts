import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import {
  getChatManagers,
  getMessagesPoll,
} from "@/lib/poll-data";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Not authorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (
    session.role !== "CUSTOMER" &&
    session.role !== "STAFF" &&
    session.role !== "ADMIN"
  ) {
    return NextResponse.json(
      { error: "Not authorized." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  let otherUserId = Number(searchParams.get("managerId"));
  if (!Number.isFinite(otherUserId) || otherUserId <= 0) {
    otherUserId = 0;
    if (session.role === "CUSTOMER") {
      const managers = await getChatManagers();
      otherUserId = managers[0]?.user_id ?? 0;
    }
  }

  if (!otherUserId) {
    return NextResponse.json([], {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const rawOrderId = searchParams.get("orderId");
  const orderId = rawOrderId ? Number(rawOrderId) : null;
  const safeOrderId =
    orderId && Number.isFinite(orderId) && orderId > 0 ? orderId : null;

  try {
    const messages = await getMessagesPoll(
      session.userId,
      otherUserId,
      safeOrderId
    );
    return NextResponse.json(messages, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load messages." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
