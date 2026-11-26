import { q } from "@/lib/db.ts";

export const metadata = { title: "Users" };

export default async function AdminUsers() {
  const users = await q<{ id: number; name: string; email: string; phone: string | null; role: string; created_at: string }>(
    "SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC LIMIT 500");
  return (
    <div>
      <h1 className="mb-6 text-3xl">Users <span className="text-lg font-normal text-muted">({users.length})</span></h1>
      <div className="overflow-x-auto rounded-2xl border border-clay bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream text-xs tracking-wide text-muted uppercase"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Joined</th></tr></thead>
          <tbody className="divide-y divide-clay">
            {users.map((u) => (
              <tr key={u.id}><td className="px-4 py-3 font-medium">{u.name}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3">{u.phone ?? "-"}</td><td className="px-4 py-3 capitalize">{u.role === "brand" ? "kitchen" : u.role}</td><td className="px-4 py-3 text-muted">{String(u.created_at).slice(0, 10)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
