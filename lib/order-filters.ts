/* Filters and search for the kitchen's orders page. Pure, so it can be tested without a database. */

export const ORDER_FILTERS = [
  { key: "all", label: "All" },
  { key: "today", label: "Today's" },
  { key: "new", label: "New" },
  { key: "accepted", label: "Accepted" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
] as const;

export type OrderFilter = (typeof ORDER_FILTERS)[number]["key"];

/** Labels kitchens see. "dispatched" is the database name for shipped. */
export const STATUS_LABEL: Record<string, string> = {
  new: "New", accepted: "Accepted", dispatched: "Shipped, not delivered yet", delivered: "Delivered", cancelled: "Cancelled",
};

export const STATUS_STYLE: Record<string, string> = {
  new: "bg-turmeric-soft text-[#7a4f06]", accepted: "bg-cream text-ink", dispatched: "bg-sky-100 text-sky-800",
  delivered: "bg-leaf-soft text-leaf", cancelled: "bg-chilli/10 text-chilli",
};

export const asFilter = (v: unknown): OrderFilter => (ORDER_FILTERS.some((f) => f.key === v) ? (v as OrderFilter) : "all");

/**
 * Orders placed since midnight India time. created_at and NOW() are both in the MySQL session's time zone,
 * so this works whatever zone the server runs in (a Windows PC in IST or a host in UTC).
 */
export const TODAY_SQL = "created_at >= NOW() - INTERVAL TIME_TO_SEC(TIME(UTC_TIMESTAMP() + INTERVAL 330 MINUTE)) SECOND";

/** SQL condition and parameters for one filter plus a free-text search (order number, customer, phone, consignment number). */
export function orderWhere(filter: OrderFilter, search = ""): { sql: string; params: unknown[] } {
  const parts: string[] = [], params: unknown[] = [];
  if (filter === "today") parts.push(TODAY_SQL);
  else if (filter === "shipped") parts.push("status = 'dispatched'");
  else if (filter !== "all") { parts.push("status = ?"); params.push(filter); }

  const s = search.trim().slice(0, 60);
  if (s) {
    const like = `%${s.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
    parts.push("(order_code LIKE ? OR customer_name LIKE ? OR phone LIKE ? OR tracking_no LIKE ?)");
    params.push(like, like, like, like);
  }
  return { sql: parts.length ? parts.join(" AND ") : "1=1", params };
}

/** What a kitchen can do next with an order in each status. */
export const NEXT: Record<string, ("accept" | "ship" | "cancel" | "deliver" | "undeliver" | "track")[]> = {
  new: ["accept", "ship", "cancel"],
  accepted: ["ship", "cancel"],
  dispatched: ["track", "deliver", "ship"],
  delivered: ["track", "undeliver"],
  cancelled: [],
};
