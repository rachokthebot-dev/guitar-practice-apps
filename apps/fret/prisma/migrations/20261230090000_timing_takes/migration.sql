-- CreateTable
CREATE TABLE "TimingTake" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "pattern" TEXT NOT NULL,
    "bpm" INTEGER NOT NULL,
    "per" INTEGER NOT NULL,
    "notes" INTEGER NOT NULL,
    "played" INTEGER NOT NULL,
    "onTime" INTEGER NOT NULL,
    "wrong" INTEGER NOT NULL,
    "meanMs" INTEGER NOT NULL,
    "spreadMs" INTEGER NOT NULL,
    "absolute" BOOLEAN NOT NULL
);

-- CreateIndex
CREATE INDEX "TimingTake_pattern_per_idx" ON "TimingTake"("pattern", "per");
