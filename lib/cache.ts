import { ArticleData } from "@/types/article";
import { LRUCache } from "lru-cache";
import { logger } from "@/lib/logger";

// in a distributed production environment with a vast number of articles I'd opt for 
// an lru style cache with a redis cluster. If multiple providers were a concern each
// would have their own key space and stale retrieval and eviction rules.

// I'm not adding expiry and refresh policies as the requirements did not call for them.
// If they did I would return the expired cached article and request the fresh article 
// asynchronously to refresh the cache.
const articleCache = new LRUCache<string, ArticleData>({
  max: 10,
});

export type CacheWriteReason = "cms_fetch" | "correction";

export async function getCachedArticle(
  path: string,
): Promise<ArticleData | undefined> {
  const article = articleCache.get(path);

  if (article) {
    logger.info(
      {
        event: "article_cache.hit",
        path,
        version: article.version,
        cacheSize: articleCache.size,
      },
      "Article cache hit",
    );
  } else {
    logger.info(
      {
        event: "article_cache.miss",
        path,
        cacheSize: articleCache.size,
      },
      "Article cache miss",
    );
  }

  return article;
}

export async function setCachedArticle(
  article: ArticleData,
  reason: CacheWriteReason,
): Promise<void> {
  articleCache.set(article.path, article);

  logger.info(
    {
      event: "article_cache.set",
      path: article.path,
      version: article.version,
      updatedAt: article.updatedAt,
      reason,
      cacheSize: articleCache.size,
    },
    "Article cached",
  );
}
