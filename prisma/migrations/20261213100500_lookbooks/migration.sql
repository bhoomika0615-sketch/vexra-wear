CREATE TABLE "Lookbook" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL DEFAULT '',
    "line" TEXT NOT NULL DEFAULT '',
    "footer" TEXT NOT NULL DEFAULT '',
    "wordmark" TEXT NOT NULL DEFAULT 'VEXRA',
    "tint" TEXT NOT NULL DEFAULT '#9a805b',
    "paper" TEXT NOT NULL DEFAULT '#f3f7f9',
    "background" TEXT NOT NULL DEFAULT '#171716',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Lookbook_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LookbookSheet" (
    "id" TEXT NOT NULL,
    "lookbookId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "code" TEXT NOT NULL DEFAULT '',
    "imageUrl" TEXT NOT NULL,
    "imageAlt" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "LookbookSheet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LookbookSheetProduct" (
    "id" TEXT NOT NULL,
    "sheetId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "LookbookSheetProduct_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Lookbook_slug_key" ON "Lookbook"("slug");
CREATE INDEX "Lookbook_published_featured_startsAt_endsAt_idx" ON "Lookbook"("published", "featured", "startsAt", "endsAt");
CREATE INDEX "LookbookSheet_lookbookId_position_idx" ON "LookbookSheet"("lookbookId", "position");
CREATE UNIQUE INDEX "LookbookSheetProduct_sheetId_productId_key" ON "LookbookSheetProduct"("sheetId", "productId");
CREATE INDEX "LookbookSheetProduct_productId_idx" ON "LookbookSheetProduct"("productId");

ALTER TABLE "LookbookSheet" ADD CONSTRAINT "LookbookSheet_lookbookId_fkey" FOREIGN KEY ("lookbookId") REFERENCES "Lookbook"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LookbookSheetProduct" ADD CONSTRAINT "LookbookSheetProduct_sheetId_fkey" FOREIGN KEY ("sheetId") REFERENCES "LookbookSheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LookbookSheetProduct" ADD CONSTRAINT "LookbookSheetProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
