/* Reviews: shared types, the default reviews every product starts with, and rating maths.
   Pure code (no database) so it can be used by migrations, the setup script and tests. */

export type Review = {
  id: number; productId: number; userId: number | null; name: string; city: string | null; rating: number;
  title: string | null; body: string; sample: boolean; status: "published" | "hidden"; createdAt: string;
  product?: { slug: string; name: string; kitchen: string };
};

export const TITLE_MAX = 80;
export const BODY_MIN = 10;
export const BODY_MAX = 1000;

const people = [
  "Priya S.", "Arjun M.", "Kavitha R.", "Rohit B.", "Sneha P.", "Vikram N.", "Divya K.", "Imran A.", "Neha G.", "Karthik V.",
  "Ritika J.", "Suresh T.", "Lakshmi P.", "Farhan Q.", "Ananya D.", "Manoj K.", "Meera I.", "Sandeep R.", "Pooja H.", "Rahul C.",
];
const cities = ["Bengaluru", "Pune", "Gurugram", "Chennai", "Mumbai", "Hyderabad", "Noida", "Kochi", "Kolkata", "Ahmedabad", "Jaipur", "Mysuru"];

const byStars: Record<number, [string, string][]> = {
  5: [
    ["Like home", "Tastes exactly like what my grandmother used to send in her steel dabba. Packed really well, nothing leaked."],
    ["Reordering", "Ordered once to try, now it's a monthly thing. The quality hasn't changed across four orders."],
    ["The real thing", "Very authentic. You can tell it isn't from a factory. Slightly less salt than I'm used to, which I actually prefer."],
    ["Lovely touch", "Arrived a day earlier than promised with a handwritten note from the chef. Will order again."],
    ["Worth every rupee", "Generous quantity for the price. My parents finished half of it in a week."],
    ["Beautifully packed", "Double sealed and wrapped properly, it travelled well. Fresh aroma the moment I opened it."],
    ["Family favourite", "Even my kids, who are fussy eaters, asked for more. That says everything."],
    ["Fresh and honest", "No preservatives taste at all. The ingredient list is short and you can taste every one of them."],
    ["Missed this taste", "Living away from home, this is the closest I've come to my mother's cooking. Thank you."],
    ["Perfect balance", "Spice, salt and sourness are just right. Goes with rice, rotis, everything."],
  ],
  4: [
    ["Very good", "Good, but I wish there was a smaller pack to try first. Will definitely reorder the bigger one now."],
    ["Tasty, a bit spicy", "Really flavourful. A little spicier than I expected, so go easy if you're new to it."],
    ["Good, slow dispatch", "Took a couple of days longer to dispatch than I hoped, but the taste made up for it."],
    ["Nice, small pack", "Quality is excellent. The pack felt small for the price, I'll take the bigger size next time."],
    ["Almost perfect", "Lovely homemade taste. Slightly more oil than I'd like, otherwise spot on."],
  ],
  3: [
    ["Decent", "Okay taste, not quite like the ones I grew up with. Packaging and delivery were good though."],
    ["Mixed feelings", "Flavour was nice but a bit too salty for my family. The kitchen replied quickly when I asked about it."],
  ],
};

function hash(s: string) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

export type SeedReview = { name: string; city: string; rating: number; title: string; body: string; daysAgo: number };

/** The default reviews a product starts with: 5 to 8 reviews whose average is close to `target`. Deterministic per slug. */
export function defaultReviews(slug: string, target = 4.6): SeedReview[] {
  const h = hash(slug);
  const n = 5 + (h % 4);
  const avg = Math.min(5, Math.max(3.8, target || 4.6));
  // Work out how many 4s and 3s it takes to land near the target average.
  let deficit = Math.round((5 - avg) * n);
  const threes = deficit >= 3 && h % 3 === 0 ? 1 : 0;
  deficit -= threes * 2;
  const fours = Math.min(n - threes, Math.max(0, deficit));
  const ratings = [...Array(n - fours - threes).fill(5), ...Array(fours).fill(4), ...Array(threes).fill(3)];
  // Spread the lower ratings through the list rather than putting them all at the end.
  let seed = h || 1;
  for (let i = ratings.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const j = seed % (i + 1);
    [ratings[i], ratings[j]] = [ratings[j], ratings[i]];
  }
  const used = new Set<number>();
  return ratings.map((rating, i) => {
    const pool = byStars[rating];
    let k = (h + i * 7) % pool.length;
    while (used.has(rating * 100 + k) && used.size < 20) k = (k + 1) % pool.length;
    used.add(rating * 100 + k);
    const [title, body] = pool[k];
    return {
      name: people[(h + i * 5) % people.length],
      city: cities[((h >>> 3) + i * 3) % cities.length],
      rating, title, body,
      daysAgo: 3 + ((h >>> (i % 8)) + i * 11) % 85,
    };
  });
}

export type Breakdown = { avg: number; count: number; stars: [number, number, number, number, number] };

/** Counts per star (index 0 = 5 stars) and the average, from rating values. */
export function breakdown(counts: Partial<Record<1 | 2 | 3 | 4 | 5, number>>): Breakdown {
  const stars = [5, 4, 3, 2, 1].map((s) => counts[s as 1] ?? 0) as Breakdown["stars"];
  const count = stars.reduce((a, b) => a + b, 0);
  const sum = stars.reduce((a, c, i) => a + c * (5 - i), 0);
  return { avg: count ? Math.round((sum / count) * 10) / 10 : 0, count, stars };
}

/** Validates what a customer typed. Returns an error message or the cleaned review. */
export function cleanReview(input: { rating: unknown; title?: unknown; body: unknown }):
  { ok: true; rating: number; title: string | null; body: string } | { ok: false; error: string } {
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: "Pick 1 to 5 stars." };
  const title = String(input.title ?? "").replace(/\s+/g, " ").trim().slice(0, TITLE_MAX) || null;
  const body = String(input.body ?? "").replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (body.length < BODY_MIN) return { ok: false, error: `Tell other customers a little more (at least ${BODY_MIN} characters).` };
  if (body.length > BODY_MAX) return { ok: false, error: `Please keep it under ${BODY_MAX} characters.` };
  return { ok: true, rating, title, body };
}
