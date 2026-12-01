/** Colours for the product drawings, picked from the variant's wood finish, fabric and colour. */

export type Pal = { wood: string; woodDk: string; fab: string; fabDk: string; metal: string; cover: string; line: string };

export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => {
    const c = (n >> s) & 255;
    const v = f < 0 ? c * (1 + f) : c + (255 - c) * f;
    return Math.max(0, Math.min(255, Math.round(v)));
  };
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

const WOOD: [RegExp, string][] = [
  [/frosty white/i, "#E9E7DF"],
  [/walnut/i, "#6E4428"],
  [/honey/i, "#C2843F"],
];

const FABRIC: Record<string, string> = {
  teal: "#2E6B66",
  navy: "#2C3D63",
  grey: "#8B8F94",
  rust: "#A4532C",
  beige: "#CDB797",
  olive: "#6E6C3A",
  mustard: "#C7972B",
  ivory: "#E6DDCB",
  black: "#2C2D31",
};

export const LINE = "#26324A";

export function paletteFor(options: Record<string, string>, variantName = "", fallbackFab = "#7D8A84"): Pal {
  const finishText = `${options.finish ?? ""} ${options.colour ?? ""} ${variantName}`;
  const wood = WOOD.find(([re]) => re.test(finishText))?.[1] ?? (/mango/i.test(options.wood ?? "") ? "#B98A55" : "#B07A43");
  const colour = (options.colour ?? variantName.split(/[ ,]/)[0] ?? "").toLowerCase();
  const fab = FABRIC[colour] ?? fallbackFab;
  return { wood, woodDk: shade(wood, -0.35), fab, fabDk: shade(fab, -0.28), metal: colour === "grey" ? "#55595F" : "#2F3135", cover: "#F2F0EA", line: LINE };
}
