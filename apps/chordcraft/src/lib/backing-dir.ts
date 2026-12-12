import path from "path";

// Harvested ACE backing tracks (apps/scripts/backing_harvest.py) live in apps/data/backing, outside git.
export const BACKING_DIR = path.resolve(process.cwd(), "..", "data", "backing");
