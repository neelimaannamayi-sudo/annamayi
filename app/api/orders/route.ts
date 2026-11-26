import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth/session.ts";
import { placeOrder, type PlaceOrderInput, type PlaceOrderResult } from "@/lib/orders.ts";

export type PlaceOrderResponse = Exclude<PlaceOrderResult, { status: number }> | { ok: false; error: string; problems?: { variantId: string; name: string; left: number }[] };

/**
 * Places an order: holds stock (all or nothing), prices everything from the database and saves
 * one order per kitchen with the customer's special instructions.
 * When a payment gateway is added, take payment after this and cancel / restock if it fails.
 */
export async function POST(req: Request) {
  let body: PlaceOrderInput;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 }); }
  const user = await currentUser().catch(() => null);
  const r = await placeOrder(body, user?.role === "customer" ? user.id : null);
  if (!r.ok) return NextResponse.json({ ok: false, error: r.error, problems: r.problems }, { status: r.status });
  revalidatePath("/", "layout");
  return NextResponse.json(r);
}
