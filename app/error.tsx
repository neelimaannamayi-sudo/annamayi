"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const db = /DATABASE_URL|ECONNREFUSED|ER_ACCESS_DENIED|ER_BAD_DB|ER_NO_SUCH_TABLE|connect/i.test(error.message);
  return (
    <div className="container-page max-w-xl py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-3xl">{db ? "We couldn't reach the database." : "This page didn't load."}</h1>
      <p className="mt-3 text-ink-soft">
        {db ? <>Check that MySQL is running and that <code className="rounded bg-cream px-1">DATABASE_URL</code> in <code className="rounded bg-cream px-1">.env.local</code> is right, then run <code className="rounded bg-cream px-1">npm run db:setup</code>.</> : "Please try again."}
      </p>
      {process.env.NODE_ENV !== "production" && <pre className="mt-6 overflow-x-auto rounded-lg bg-cream p-3 text-left text-xs text-muted">{error.message}</pre>}
      <button onClick={reset} className="mt-8 h-11 rounded-full bg-ink px-6 font-semibold text-paper">Try again</button>
    </div>
  );
}
