CREATE TABLE "RunwayCollection" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "season" TEXT NOT NULL DEFAULT '',
    "designer" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "published" BOOLEAN NOT NULL DEFAULT false,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RunwayCollection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RunwayLook" (
    "id" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "mediaUrl" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL DEFAULT 'IMAGE',
    "mediaAlt" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RunwayLook_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RunwayLookProduct" (
    "id" TEXT NOT NULL,
    "lookId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "RunwayLookProduct_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RunwayCollection_slug_key" ON "RunwayCollection"("slug");
CREATE INDEX "RunwayCollection_published_featured_startsAt_endsAt_idx"
ON "RunwayCollection"("published", "featured", "startsAt", "endsAt");
CREATE INDEX "RunwayLook_collectionId_position_idx" ON "RunwayLook"("collectionId", "position");
CREATE UNIQUE INDEX "RunwayLookProduct_lookId_productId_key" ON "RunwayLookProduct"("lookId", "productId");
CREATE INDEX "RunwayLookProduct_productId_idx" ON "RunwayLookProduct"("productId");

ALTER TABLE "RunwayLook"
ADD CONSTRAINT "RunwayLook_collectionId_fkey"
FOREIGN KEY ("collectionId") REFERENCES "RunwayCollection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RunwayLookProduct"
ADD CONSTRAINT "RunwayLookProduct_lookId_fkey"
FOREIGN KEY ("lookId") REFERENCES "RunwayLook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RunwayLookProduct"
ADD CONSTRAINT "RunwayLookProduct_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
