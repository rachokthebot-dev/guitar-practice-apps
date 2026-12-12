-- Chord chart pipeline. Four additive columns on Song; existing rows backfill as "pending".
ALTER TABLE "Song" ADD COLUMN "downbeats" TEXT;
ALTER TABLE "Song" ADD COLUMN "chords" TEXT;
ALTER TABLE "Song" ADD COLUMN "chordsState" TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE "Song" ADD COLUMN "chordsErrorMessage" TEXT;
