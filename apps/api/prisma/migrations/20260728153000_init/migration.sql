CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "GarmentCategory" AS ENUM ('TOP', 'BOTTOM', 'DRESS', 'OUTERWEAR', 'SHOES', 'ACCESSORY');
CREATE TYPE "Season" AS ENUM ('SPRING', 'SUMMER', 'AUTUMN', 'WINTER', 'ALL');
CREATE TYPE "GarmentStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "OutfitVisibility" AS ENUM ('PRIVATE', 'PUBLISHED');

CREATE TABLE "User" (
  "id" UUID NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "displayName" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "RefreshToken" (
  "id" UUID NOT NULL, "userId" UUID NOT NULL, "tokenHash" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3), "replacedById" UUID, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Garment" (
  "id" UUID NOT NULL, "ownerId" UUID NOT NULL, "name" TEXT NOT NULL, "category" "GarmentCategory" NOT NULL,
  "brand" TEXT, "size" TEXT, "materials" TEXT, "color" TEXT, "style" TEXT, "warmth" INTEGER,
  "waterproof" BOOLEAN NOT NULL DEFAULT false, "description" TEXT, "season" "Season" NOT NULL,
  "status" "GarmentStatus" NOT NULL DEFAULT 'ACTIVE', "available" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Garment_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "GarmentPhoto" (
  "id" UUID NOT NULL, "garmentId" UUID NOT NULL, "objectKey" TEXT NOT NULL, "mimeType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL, "position" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GarmentPhoto_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Outfit" (
  "id" UUID NOT NULL, "ownerId" UUID NOT NULL, "name" TEXT NOT NULL, "occasion" TEXT,
  "visibility" "OutfitVisibility" NOT NULL DEFAULT 'PRIVATE', "shareId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Outfit_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "OutfitGarment" (
  "outfitId" UUID NOT NULL, "garmentId" UUID NOT NULL, "position" INTEGER NOT NULL,
  CONSTRAINT "OutfitGarment_pkey" PRIMARY KEY ("outfitId", "garmentId")
);
CREATE TABLE "GarmentFavorite" (
  "userId" UUID NOT NULL, "garmentId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GarmentFavorite_pkey" PRIMARY KEY ("userId", "garmentId")
);
CREATE TABLE "OutfitFavorite" (
  "userId" UUID NOT NULL, "outfitId" UUID NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OutfitFavorite_pkey" PRIMARY KEY ("userId", "outfitId")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");
CREATE UNIQUE INDEX "RefreshToken_replacedById_key" ON "RefreshToken"("replacedById");
CREATE INDEX "RefreshToken_userId_revokedAt_idx" ON "RefreshToken"("userId", "revokedAt");
CREATE INDEX "Garment_ownerId_status_createdAt_id_idx" ON "Garment"("ownerId", "status", "createdAt" DESC, "id" DESC);
CREATE INDEX "Garment_ownerId_category_createdAt_id_idx" ON "Garment"("ownerId", "category", "createdAt" DESC, "id" DESC);
CREATE INDEX "Garment_ownerId_season_available_createdAt_id_idx" ON "Garment"("ownerId", "season", "available", "createdAt" DESC, "id" DESC);
CREATE INDEX "GarmentPhoto_garmentId_position_idx" ON "GarmentPhoto"("garmentId", "position");
CREATE UNIQUE INDEX "GarmentPhoto_garmentId_objectKey_key" ON "GarmentPhoto"("garmentId", "objectKey");
CREATE UNIQUE INDEX "GarmentPhoto_garmentId_position_key" ON "GarmentPhoto"("garmentId", "position");
CREATE UNIQUE INDEX "Outfit_shareId_key" ON "Outfit"("shareId");
CREATE INDEX "Outfit_ownerId_createdAt_id_idx" ON "Outfit"("ownerId", "createdAt" DESC, "id" DESC);
CREATE INDEX "Outfit_visibility_shareId_idx" ON "Outfit"("visibility", "shareId");
CREATE INDEX "OutfitGarment_garmentId_idx" ON "OutfitGarment"("garmentId");
CREATE UNIQUE INDEX "OutfitGarment_outfitId_position_key" ON "OutfitGarment"("outfitId", "position");
CREATE INDEX "GarmentFavorite_userId_createdAt_garmentId_idx" ON "GarmentFavorite"("userId", "createdAt" DESC, "garmentId" DESC);
CREATE INDEX "GarmentFavorite_garmentId_idx" ON "GarmentFavorite"("garmentId");
CREATE INDEX "OutfitFavorite_userId_createdAt_outfitId_idx" ON "OutfitFavorite"("userId", "createdAt" DESC, "outfitId" DESC);
CREATE INDEX "OutfitFavorite_outfitId_idx" ON "OutfitFavorite"("outfitId");

ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_replacedById_fkey" FOREIGN KEY ("replacedById") REFERENCES "RefreshToken"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Garment" ADD CONSTRAINT "Garment_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GarmentPhoto" ADD CONSTRAINT "GarmentPhoto_garmentId_fkey" FOREIGN KEY ("garmentId") REFERENCES "Garment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Outfit" ADD CONSTRAINT "Outfit_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutfitGarment" ADD CONSTRAINT "OutfitGarment_outfitId_fkey" FOREIGN KEY ("outfitId") REFERENCES "Outfit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutfitGarment" ADD CONSTRAINT "OutfitGarment_garmentId_fkey" FOREIGN KEY ("garmentId") REFERENCES "Garment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GarmentFavorite" ADD CONSTRAINT "GarmentFavorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GarmentFavorite" ADD CONSTRAINT "GarmentFavorite_garmentId_fkey" FOREIGN KEY ("garmentId") REFERENCES "Garment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutfitFavorite" ADD CONSTRAINT "OutfitFavorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OutfitFavorite" ADD CONSTRAINT "OutfitFavorite_outfitId_fkey" FOREIGN KEY ("outfitId") REFERENCES "Outfit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
