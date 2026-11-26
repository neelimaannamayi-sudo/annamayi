export const inr = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });

export const plural = (n: number, one: string, many = one + "s") => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

export const dispatchText = (days: number) =>
  days === 0 ? "Delivered today" : days === 1 ? "Ships tomorrow" : `Ships in ${days} days`;
