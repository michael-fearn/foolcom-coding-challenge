import { NextRequest, NextResponse } from "next/server";

import { setCachedArticle } from "@/lib/cache";
import { publishCorrection } from "@/lib/cmsMock";
import { logger } from "@/lib/logger";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const path = request.nextUrl.searchParams.get("publish-correction");

  if (!path) {
    logger.warn(
      {
        event: "article_correction.rejected",
        failureType: "missing_path",
        status: 400,
      },
      "Article correction rejected",
    );

    return NextResponse.json(
      { error: "Missing publish-correction=<article path> query param" },
      { status: 400 },
    );
  }

  const article = publishCorrection(path);

  if (!article) {
    logger.warn(
      {
        event: "article_correction.rejected",
        failureType: "not_found",
        path,
        status: 404,
      },
      "Article correction rejected",
    );

    return NextResponse.json(
      { error: `No article at path: ${path}` },
      { status: 404 },
    );
  }

  await setCachedArticle(article, "correction");

  logger.info(
    {
      event: "article_correction.published",
      path: article.path,
      version: article.version,
      updatedAt: article.updatedAt,
    },
    "Article correction published",
  );

  return NextResponse.json({
    published: article.path,
    version: article.version,
    updatedAt: article.updatedAt,
  });
}
