"use server";

import { redirect } from "next/navigation";
import { exec, one, tx } from "../db.ts";
import { initialsOf, slugify } from "../slug.ts";
import { regions } from "../data.ts";
import { isPincode } from "../delivery.ts";
import { endSession, hashPassword, homePath, startSession, verifyPassword, type Role } from "./session.ts";

export type FormState = { error?: string; fields?: Record<string, string> } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const keep = (f: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, str(f, k)]));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkPassword(pw: string) {
  if (pw.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use letters and at least one number in your password.";
  return null;
}

export async function login(role: Role, _: FormState, f: FormData): Promise<FormState> {
  const email = str(f, "email").toLowerCase();
  const pw = String(f.get("password") ?? "");
  const fields = { email };
  if (!EMAIL.test(email) || !pw) return { error: "Enter your email and password.", fields };
  const u = await one<{ id: number; password_hash: string; role: Role }>("SELECT id, password_hash, role FROM users WHERE email = ?", [email]);
  // Same message for unknown email and wrong password, so accounts can't be probed.
  if (!u || !(await verifyPassword(pw, u.password_hash))) return { error: "That email and password don't match.", fields };
  if (u.role !== role) {
    const where = { customer: "the customer sign-in", brand: "the kitchen sign-in", admin: "the admin sign-in" }[u.role];
    return { error: `This account belongs on ${where}.`, fields };
  }
  await startSession(u.id);
  const next = str(f, "next");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : homePath[role]);
}

export async function registerCustomer(_: FormState, f: FormData): Promise<FormState> {
  const fields = keep(f, ["name", "email", "phone"]);
  const pw = String(f.get("password") ?? "");
  if (fields.name.length < 2) return { error: "Please enter your name.", fields };
  if (!EMAIL.test(fields.email)) return { error: "Enter a valid email address.", fields };
  if (fields.phone && !/^[6-9]\d{9}$/.test(fields.phone)) return { error: "Enter a 10-digit mobile number, or leave it blank.", fields };
  const bad = checkPassword(pw); if (bad) return { error: bad, fields };
  const email = fields.email.toLowerCase();
  if (await one("SELECT id FROM users WHERE email = ?", [email])) return { error: "An account with this email already exists. Try signing in.", fields };
  const r = await exec("INSERT INTO users (email, phone, name, password_hash, role) VALUES (?, ?, ?, ?, 'customer')", [email, fields.phone || null, fields.name, await hashPassword(pw)]);
  await startSession(r.insertId);
  redirect("/account");
}

export async function registerBrand(_: FormState, f: FormData): Promise<FormState> {
  const fields = keep(f, ["owner", "email", "phone", "kitchen", "city", "region", "pincode", "fssai", "speciality", "story"]);
  const pw = String(f.get("password") ?? "");
  if (fields.owner.length < 2) return { error: "Please enter your full name.", fields };
  if (!EMAIL.test(fields.email)) return { error: "Enter a valid email address.", fields };
  if (!/^[6-9]\d{9}$/.test(fields.phone)) return { error: "Enter a 10-digit mobile number.", fields };
  if (fields.kitchen.length < 3) return { error: "Give your kitchen a brand name (at least 3 letters).", fields };
  if (!fields.city) return { error: "Which city do you cook in?", fields };
  if (!regions.includes(fields.region)) return { error: "Pick your region.", fields };
  if (!isPincode(fields.pincode)) return { error: "Enter your kitchen's 6-digit pickup pincode.", fields };
  if (fields.fssai && !/^\d{14}$/.test(fields.fssai)) return { error: "FSSAI numbers are 14 digits. Leave it blank if you don't have one yet.", fields };
  const bad = checkPassword(pw); if (bad) return { error: bad, fields };
  const email = fields.email.toLowerCase();
  if (await one("SELECT id FROM users WHERE email = ?", [email])) return { error: "An account with this email already exists. Try the kitchen sign-in.", fields };

  let slug = slugify(fields.kitchen);
  for (let i = 2; await one("SELECT id FROM brands WHERE slug = ?", [slug]); i++) slug = `${slugify(fields.kitchen)}-${i}`;
  const hash = await hashPassword(pw);

  const userId = await tx(async (t) => {
    const u = await t.exec("INSERT INTO users (email, phone, name, password_hash, role) VALUES (?, ?, ?, ?, 'brand')", [email, fields.phone, fields.owner, hash]);
    await t.exec(
      `INSERT INTO brands (user_id, slug, kitchen_name, owner_name, initials, city, region, pincode, phone, fssai_number, speciality, story, since_year)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [u.insertId, slug, fields.kitchen, fields.owner, initialsOf(fields.owner), fields.city, fields.region, fields.pincode, fields.phone, fields.fssai || null, fields.speciality, fields.story, new Date().getFullYear()],
    );
    return u.insertId;
  });
  await startSession(userId);
  redirect("/brand");
}

export async function logout() {
  await endSession();
  redirect("/");
}
