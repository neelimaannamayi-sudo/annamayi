"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Star } from "lucide-react";
import { deleteMyReview, submitReview } from "@/lib/review-actions.ts";
import { BODY_MAX, TITLE_MAX, type Review } from "@/lib/reviews.ts";
import { FormError, Submit } from "./ui.tsx";

const WORDS = ["", "Poor", "Not great", "Okay", "Good", "Loved it"];

export default function ReviewForm({ productId, mine }: { productId: number; mine: Review | null }) {
  const [state, run] = useActionState(submitReview, undefined);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [needStars, setNeedStars] = useState(false);
  const [editing, setEditing] = useState(!mine);
  // Controlled, so what the customer typed survives an error (React resets uncontrolled fields after an action).
  const [title, setTitle] = useState(mine?.title ?? "");
  const [body, setBody] = useState(mine?.body ?? "");
  const shown = hover || rating;

  if (!editing && mine && !state?.error) return (
    <div className="rounded-2xl border border-leaf/30 bg-leaf-soft/50 p-5">
      <p className="flex items-center gap-2 font-semibold text-leaf"><CheckCircle2 className="h-5 w-5" /> {state?.ok ? "Thanks, your review is live" : "You reviewed this"}</p>
      <p className="mt-2 text-sm text-ink-soft">{mine.rating} ★ {mine.title ? `· ${mine.title}` : ""}</p>
      <div className="mt-3 flex gap-4 text-sm font-semibold">
        <button type="button" onClick={() => setEditing(true)} className="text-chilli hover:underline">Edit review</button>
        <form action={deleteMyReview}><input type="hidden" name="productId" value={productId} /><button className="text-muted hover:text-chilli">Delete</button></form>
      </div>
    </div>
  );

  return (
    <form action={run} onSubmit={(e) => { if (!rating) { e.preventDefault(); setNeedStars(true); return; } setEditing(false); }} className="space-y-4 rounded-2xl border border-clay bg-white p-5">
      <p className="font-semibold">{mine ? "Edit your review" : "Rate this product"}</p>
      <FormError error={state?.error} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ""} />
      <div className="flex items-center gap-3">
        <div className="flex" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((s) => (
            <button key={s} type="button" role="radio" aria-checked={rating === s} aria-label={`${s} star${s > 1 ? "s" : ""}`}
              onClick={() => { setRating(s); setNeedStars(false); }} onMouseEnter={() => setHover(s)} className="p-0.5">
              <Star className={`h-8 w-8 ${s <= shown ? "text-turmeric" : "text-clay"}`} fill="currentColor" strokeWidth={0} />
            </button>
          ))}
        </div>
        <span className={`text-sm ${needStars ? "font-semibold text-chilli" : "text-muted"}`}>{needStars ? "Pick 1 to 5 stars first" : WORDS[shown] || "Tap to rate"}</span>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Headline (optional)</span>
        <input name="title" maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Just like home"
          className="h-11 w-full rounded-lg border border-clay bg-white px-3 text-[15px] focus:border-ink focus:outline-none" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Your review</span>
        <textarea name="body" rows={4} required minLength={10} maxLength={BODY_MAX} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder="How did it taste? How was the packing and delivery?"
          className="w-full rounded-lg border border-clay bg-white px-3 py-2.5 text-[15px] focus:border-ink focus:outline-none" />
        <span className="mt-1 block text-right text-xs text-muted">{body.length}/{BODY_MAX}</span>
      </label>
      <div className="flex items-center gap-4">
        <Submit>{mine ? "Update review" : "Post review"}</Submit>
        {mine && <button type="button" onClick={() => setEditing(false)} className="text-sm font-semibold text-muted hover:text-ink">Cancel</button>}
      </div>
    </form>
  );
}
