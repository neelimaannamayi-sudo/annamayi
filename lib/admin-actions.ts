"use server";

import { revalidatePath } from "next/cache";
import { exec } from "./db.ts";
import { requireRole } from "./auth/session.ts";

const BRAND_STATUS = ["approved", "rejected", "suspended", "pending"];
const PRODUCT_STATUS = ["live", "rejected", "pending"];

export async function setBrandStatus(f: FormData) {
  await requireRole("admin");
  const id = Number(f.get("id")), status = String(f.get("status")), note = String(f.get("note") ?? "").slice(0, 255) || null;
  if (!id || !BRAND_STATUS.includes(status)) return;
  await exec("UPDATE brands SET status = ?, admin_note = ? WHERE id = ?", [status, note, id]);
  revalidatePath("/", "layout");
}

export async function setBrandVerified(f: FormData) {
  await requireRole("admin");
  await exec("UPDATE brands SET verified = ? WHERE id = ?", [f.get("verified") === "1" ? 1 : 0, Number(f.get("id"))]);
  revalidatePath("/", "layout");
}

export async function setProductStatus(f: FormData) {
  await requireRole("admin");
  const id = Number(f.get("id")), status = String(f.get("status")), note = String(f.get("note") ?? "").slice(0, 255) || null;
  if (!id || !PRODUCT_STATUS.includes(status)) return;
  await exec("UPDATE products SET status = ?, admin_note = ? WHERE id = ?", [status, note, id]);
  revalidatePath("/", "layout");
}
