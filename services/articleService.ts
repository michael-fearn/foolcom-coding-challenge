import { getCachedArticle, setCachedArticle } from "@/lib/cache";
import { ArticleData, ArticleIndexData } from "@/types/article";

const CMS_BASE_URL =
  process.env.CMS_BASE_URL ?? "http://localhost:3000/api/cms";

export async function getArticle(
  path: string,
  source?: string,
): Promise<ArticleData> {
  const cached = await getCachedArticle(path)
  if (cached) return cached;

  try {
    const url = new URL(`${CMS_BASE_URL}/content/${path}`);
    if (source) url.searchParams.set("source", source);

    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000)
    });
    const article = await response.json();

    if (!isArticleData(article) || article.path !== path) {
      // TODO: log corrupt article
      throw new Error("CMS returned an invalid article");
    }
    
    await setCachedArticle(article)
    
    return article
  } catch (err: unknown) {
    //TODO: timeout error. Log with pino
    throw new Error("CMS returned an invalid article");
  }
}

export async function getArticleIndex(): Promise<ArticleIndexData> {
  const response = await fetch(`${CMS_BASE_URL}/content`, {
    cache: "no-store",
  });
  return response.json();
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
