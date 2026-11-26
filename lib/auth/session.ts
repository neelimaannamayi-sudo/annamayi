import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { exec, one } from "../db.ts";

export type Role = "customer" | "brand" | "admin";
export type SessionUser = { id: number; email: string; name: string; phone: string | null; role: Role };

const COOKIE = "am_session";
const DAYS = 30;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export const hashPassword = (pw: string) => bcrypt.hash(pw, 11);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + DAYS * 864e5);
  await exec("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)", [sha(token), userId, expires]);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await exec("DELETE FROM sessions WHERE id = ?", [sha(token)]);
  jar.delete(COOKIE);
}

/** The signed-in user, or null. Cached for the duration of one request. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return one<SessionUser>(
    `SELECT u.id, u.email, u.name, u.phone, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ? AND s.expires_at > NOW()`,
    [sha(token)],
  );
});

export const loginPath: Record<Role, string> = { customer: "/login", brand: "/brand/login", admin: "/admin/login" };
export const homePath: Record<Role, string> = { customer: "/account", brand: "/brand", admin: "/admin" };

/** Use at the top of protected pages and server actions. */
export async function requireRole(role: Role): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect(loginPath[role]);
  if (u.role !== role) redirect(homePath[u.role]);
  return u;
}
