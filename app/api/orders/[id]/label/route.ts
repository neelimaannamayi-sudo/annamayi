import { NextResponse, type NextRequest } from "next/server";
import { currentUser } from "@/lib/auth/session.ts";
import { brandForUser } from "@/lib/catalog.ts";
import { one } from "@/lib/db.ts";
import { DtdcError, shippingLabel } from "@/lib/shipping/dtdc.ts";

/** The DTDC 4×6 shipping label for one of the signed-in kitchen's orders, as a PDF. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/orders/[id]/label">) {
  const u = await currentUser().catch(() => null);
  if (u?.role !== "brand") return NextResponse.json({ error: "Sign in as the kitchen." }, { status: 401 });
  const b = await brandForUser(u.id);
  const { id } = await ctx.params;
  const o = b ? await one<{ awb: string | null; order_code: string }>("SELECT awb, order_code FROM orders WHERE id = ? AND brand_id = ?", [Number(id), b.id]) : null;
  if (!o?.awb) return NextResponse.json({ error: "This order hasn't been booked with DTDC." }, { status: 404 });
  try {
    const pdf = await shippingLabel(o.awb);
    return new NextResponse(pdf, {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="DTDC-${o.awb}-${o.order_code}.pdf"`, "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    const msg = e instanceof DtdcError ? e.message : "Couldn't get the label from DTDC. Try again in a minute.";
    if (!(e instanceof DtdcError)) console.error("[dtdc] label", e);
    return new NextResponse(`<!doctype html><meta charset=utf-8><title>Label</title><p style="font:16px system-ui;padding:2rem">${msg.replace(/[<&]/g, "")}</p>`, { status: 502, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}
