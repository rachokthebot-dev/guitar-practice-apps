import path from "path";

// Harvested ACE backing tracks (apps/scripts/backing_harvest.py) live in apps/data/backing, outside git.
export const BACKING_DIR = path.resolve(process.cwd(), "..", "data", "backing");
export const JAM_DIR = path.join(BACKING_DIR, "jam");
export const SCRIPTS_DIR = path.resolve(process.cwd(), "..", "scripts");
export const JAM_STYLES = ["blues", "rock", "pop", "jazz", "funk", "country"] as const;
