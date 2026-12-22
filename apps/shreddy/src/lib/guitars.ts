// Guitars and their pickup choices, for labelling Tone match takes. Shared by the app and the API.
export interface Guitar { id: string; name: string; layout: Layout }

const three = (bridge: string, middle: string, neck: string) => [`Bridge ${bridge}`, "Bridge + middle", `Middle ${middle}`, "Middle + neck", `Neck ${neck}`];
const two = (bridge: string, neck: string) => [`Bridge ${bridge}`, "Bridge + neck", `Neck ${neck}`];

/** Bridge first, in selector order. */
export const LAYOUTS = {
  SSS: { name: "3 single coils (SSS)", pickups: three("single coil", "single coil", "single coil") },
  HSS: { name: "Humbucker + 2 singles (HSS)", pickups: three("humbucker", "single coil", "single coil") },
  HSH: { name: "2 humbuckers + single (HSH)", pickups: three("humbucker", "single coil", "humbucker") },
  SS: { name: "2 single coils (Tele)", pickups: two("single coil", "single coil") },
  HH: { name: "2 humbuckers (Les Paul, SG)", pickups: two("humbucker", "humbucker") },
  PP: { name: "2 P-90s", pickups: two("P-90", "P-90") },
  HS: { name: "Humbucker bridge, single neck", pickups: two("humbucker", "single coil") },
  SH: { name: "Single bridge, humbucker neck", pickups: two("single coil", "humbucker") },
  H: { name: "1 humbucker", pickups: ["Bridge humbucker"] },
} as const satisfies Record<string, { name: string; pickups: string[] }>;
export type Layout = keyof typeof LAYOUTS;
export const isLayout = (x: unknown): x is Layout => typeof x === "string" && Object.hasOwn(LAYOUTS, x);
export const pickupsOf = (g: Guitar): readonly string[] => LAYOUTS[g.layout]?.pickups ?? [];
