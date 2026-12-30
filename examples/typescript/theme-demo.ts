// theme-demo.ts — TraeCodeTheme on TypeScript
export type Palette = Record<"keyword" | "string" | "number", string>;

export interface ThemeSpec {
  readonly name: string;
  readonly kind: "dark" | "light";
  readonly accent?: string;
}

export const TRAE_DEEP_BLUE: Palette = {
  keyword: "#B38CFF",
  string: "#82D99F",
  number: "#F48CCA",
};

/** Resolve a theme for the requested appearance. */
export function resolveTheme(spec: ThemeSpec, prefersDark: boolean): string {
  const tone = spec.kind === "dark" ? 0.92 : 1;
  if (spec.accent && !prefersDark) {
    return `accent(${spec.accent}), contrast(${tone})`;
  }
  return `${spec.name} · ${spec.kind}`;
}

const active = resolveTheme(
  { name: "Trae Deep Blue", kind: "dark", accent: "#80BBFF" },
  true
);
console.log(active, TRAE_DEEP_BLUE.keyword); // 紫色关键字 #B38CFF
