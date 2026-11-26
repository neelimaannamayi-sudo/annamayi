import Link from "next/link";
import { PenLine } from "lucide-react";
import { currentUser } from "@/lib/auth/session.ts";
import { myReview, purchaseOf } from "@/lib/review-data.ts";
import ReviewForm from "./forms/ReviewForm.tsx";

/** The "write a review" box: a form for customers who ordered the product, otherwise a short note on how to review. */
export default async function WriteReview({ productId, slug }: { productId: number; slug: string }) {
  const u = await currentUser().catch(() => null);
  if (!u) return (
    <Note>
      Ordered this? <Link href={`/login?next=${encodeURIComponent(`/p/${slug}#write-review`)}`} className="font-semibold text-chilli hover:underline">Sign in</Link> to rate it.
    </Note>
  );
  if (u.role !== "customer") return <Note>Reviews are written by customers who ordered this product.</Note>;
  const [orderId, mine] = await Promise.all([purchaseOf(u.id, productId), myReview(u.id, productId)]);
  if (!orderId && !mine) return <Note>You can rate this once you&rsquo;ve ordered it. Only customers who ordered it can write a review.</Note>;
  return <ReviewForm productId={productId} mine={mine} />;
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="flex items-start gap-2.5 rounded-2xl border border-dashed border-clay p-5 text-sm text-ink-soft"><PenLine className="mt-0.5 h-4 w-4 shrink-0 text-muted" /><span>{children}</span></p>;
}
