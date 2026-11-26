import { NextResponse } from "next/server";

// Replaced by POST /api/orders, which holds stock and saves the order together. Safe to delete this file.
export function POST() {
  return NextResponse.json({ ok: false, error: "Gone. Use /api/orders." }, { status: 410 });
}
