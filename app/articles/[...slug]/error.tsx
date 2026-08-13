"use client";

import Link from "next/link";

type ArticleErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ArticleError({ reset }: ArticleErrorProps) {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-bold tracking-tight">
        This article is temporarily unavailable
      </h1>
      <p className="mt-3 text-zinc-600 dark:text-zinc-400">
        We couldn&apos;t load the article. Please try again in a moment.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/"
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Back to latest articles
        </Link>
      </div>
    </main>
  );
}
