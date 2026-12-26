"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { getSession } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";

function revalidateMessaging() {
  revalidatePath("/customer/orders");
  revalidatePath("/customer");
  revalidatePath("/staff/ordered-items");
  revalidatePath("/staff/accepted-orders");
}

/** Send a chat message from the logged-in customer or staff user. */
export async function sendMessage(
  receiverId: number,
  body: string,
  orderId?: number | null
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { error: "Not authorized." };

  const recipient = Math.floor(Number(receiverId));
  if (!Number.isFinite(recipient) || recipient <= 0) {
    return { error: "Choose who to send the message to." };
  }
  if (recipient === session.userId) {
    return { error: "You cannot send a message to yourself." };
  }

  const text = body.trim();
  if (!text) return { error: "Write a message first." };
  if (text.length > 2000) {
    return { error: "Message is too long." };
  }

  const validOrderId =
    orderId && Number.isFinite(orderId) && orderId > 0
      ? Math.floor(orderId)
      : null;

  await sql`
    INSERT INTO messages
      (order_id, sender_id, receiver_id, body, is_read)
    VALUES
      (${validOrderId}, ${session.userId}, ${recipient}, ${text}, FALSE)
  `;

  revalidateMessaging();
  return { success: true };
}
