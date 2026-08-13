import { getCachedArticle, setCachedArticle } from "@/lib/cache";
import { logger } from "@/lib/logger";
import { ArticleData, ArticleIndexData } from "@/types/article";

const CMS_BASE_URL =
  process.env.CMS_BASE_URL ?? "http://localhost:3000/api/cms";

export async function getArticle(
  path: string,
  source?: string,
): Promise<ArticleData> {
  const cached = await getCachedArticle(path);
  if (cached) return cached;

  const url = new URL(`${CMS_BASE_URL}/content/${path}`);
  if (source) url.searchParams.set("source", source);

  let response: Response;
  const startedAt = performance.now();

  try {
    response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error: unknown) {
    const failureType = isTimeoutError(error) ? "timeout" : "network";
    const fetchError = new Error(
      failureType === "timeout"
        ? "CMS request timed out"
        : "CMS request failed",
      { cause: error },
    );

    logger.error(
      {
        err: fetchError,
        event: "cms_fetch.failed",
        failureType,
        path,
        source,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS request failed",
    );
    throw fetchError;
  }

  if (!response.ok) {
    const fetchError = new Error(
      `CMS request failed with status ${response.status}`,
    );

    logger.error(
      {
        err: fetchError,
        event: "cms_fetch.failed",
        failureType: "http",
        path,
        source,
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS returned an unsuccessful response",
    );
    throw fetchError;
  }

  let article: unknown;
  try {
    article = await response.json();
  } catch (error: unknown) {
    const fetchError = new Error("CMS returned invalid JSON", { cause: error });

    logger.error(
      {
        err: fetchError,
        event: "cms_fetch.failed",
        failureType: "invalid_json",
        path,
        source,
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS returned invalid JSON",
    );
    throw fetchError;
  }

  if (!isArticleData(article) || article.path !== path) {
    const fetchError = new Error("CMS returned an invalid article");

    logger.error(
      {
        err: fetchError,
        event: "cms_fetch.failed",
        failureType: "invalid_payload",
        path,
        source,
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS returned an invalid article",
    );
    throw fetchError;
  }

  await setCachedArticle(article, "cms_fetch");

  logger.info(
    {
      event: "cms_fetch.succeeded",
      path,
      source,
      status: response.status,
      version: article.version,
      durationMs: Math.round(performance.now() - startedAt),
    },
    "CMS article fetch succeeded",
  );

  return article;
}

export async function getArticleIndex(): Promise<ArticleIndexData> {
  const startedAt = performance.now();
  let response: Response;

  try {
    response = await fetch(`${CMS_BASE_URL}/content`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error: unknown) {
    const failureType = isTimeoutError(error) ? "timeout" : "network";
    const fetchError = new Error(
      failureType === "timeout"
        ? "CMS index request timed out"
        : "CMS index request failed",
      { cause: error },
    );

    logger.error(
      {
        err: fetchError,
        event: "cms_index_fetch.failed",
        failureType,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS index request failed",
    );
    throw fetchError;
  }

  if (!response.ok) {
    const fetchError = new Error(
      `CMS index request failed with status ${response.status}`,
    );

    logger.error(
      {
        err: fetchError,
        event: "cms_index_fetch.failed",
        failureType: "http",
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS index returned an unsuccessful response",
    );
    throw fetchError;
  }

  let index: unknown;
  try {
    index = await response.json();
  } catch (error: unknown) {
    const fetchError = new Error("CMS index returned invalid JSON", {
      cause: error,
    });

    logger.error(
      {
        err: fetchError,
        event: "cms_index_fetch.failed",
        failureType: "invalid_json",
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS index returned invalid JSON",
    );
    throw fetchError;
  }

  if (!isArticleIndexData(index)) {
    const fetchError = new Error("CMS returned an invalid article index");

    logger.error(
      {
        err: fetchError,
        event: "cms_index_fetch.failed",
        failureType: "invalid_payload",
        status: response.status,
        durationMs: Math.round(performance.now() - startedAt),
      },
      "CMS returned an invalid article index",
    );
    throw fetchError;
  }

  logger.info(
    {
      event: "cms_index_fetch.succeeded",
      status: response.status,
      articleCount: index.articles.length,
      durationMs: Math.round(performance.now() - startedAt),
    },
    "CMS index fetch succeeded",
  );

  return index;
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.name === "TimeoutError";
}

function isArticleData(value: unknown): value is ArticleData {
  if (typeof value !== "object" || value === null) return false;

  const article = value as Record<string, unknown>;
  return (
    typeof article.path === "string" &&
    typeof article.headline === "string" &&
    typeof article.summary === "string" &&
    typeof article.author === "string" &&
    typeof article.publishedAt === "string" &&
    typeof article.updatedAt === "string" &&
    typeof article.version === "number" &&
    Number.isInteger(article.version) &&
    Array.isArray(article.body) &&
    article.body.every((paragraph) => typeof paragraph === "string")
  );
}

function isArticleIndexData(value: unknown): value is ArticleIndexData {
  if (typeof value !== "object" || value === null) return false;

  const index = value as Record<string, unknown>;
  return (
    Array.isArray(index.articles) &&
    index.articles.every((value) => {
      if (typeof value !== "object" || value === null) return false;

      const article = value as Record<string, unknown>;
      return (
        typeof article.path === "string" &&
        typeof article.headline === "string" &&
        typeof article.summary === "string" &&
        typeof article.author === "string"
      );
    })
  );
}
