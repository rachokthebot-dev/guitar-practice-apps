-- CreateTable
CREATE TABLE "Attempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sessionId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "string" INTEGER NOT NULL,
    "fret" INTEGER NOT NULL,
    "note" TEXT NOT NULL,
    "correct" BOOLEAN NOT NULL,
    "ms" INTEGER NOT NULL
);

-- CreateIndex
CREATE INDEX "Attempt_string_fret_idx" ON "Attempt"("string", "fret");

-- CreateIndex
CREATE INDEX "Attempt_sessionId_idx" ON "Attempt"("sessionId");
