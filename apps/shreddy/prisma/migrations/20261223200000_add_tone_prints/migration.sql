-- CreateTable
CREATE TABLE "TonePrint" (
    "guitar" TEXT NOT NULL,
    "pickup" TEXT NOT NULL,
    "amp" TEXT NOT NULL,
    "gain" REAL NOT NULL,
    "print" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("guitar", "pickup", "amp", "gain")
);
