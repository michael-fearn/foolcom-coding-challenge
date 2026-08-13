import { ArticleData } from "@/types/article";
import { LRUCache } from "lru-cache";

// in a distributed production environment with a vast number of articles I'd opt for 
// an lru style cache with a redis cluster. If multiple providers were a concern each
// would have their own key space and stale retrieval and eviction rules.

// I'm not adding expiry and refresh policies as the requirements did not call for them.
// If they did I would return the expired cached article and request the fresh article 
// asynchronously to refresh the cache.
const articleCache = new LRUCache<string, ArticleData>({
    max: 10,
})


export async function getCachedArticle(path: string): Promise<ArticleData | undefined> {
    console.log('cache hit')
    return await articleCache.get(path)
}

export async function setCachedArticle(article: ArticleData): Promise<void> {
    console.log('cache set')
   await articleCache.set(article.path, article)
}



