export type Theme = "light" | "dark" | "system";
export type Density = "compact" | "comfortable";
export type AppearanceDensity = Density | "spacious";

export type Appearance<T extends string = Theme, D extends string = AppearanceDensity> = Readonly<{
  theme: T;
  density: D;
}>;

export type AppearancePolicy<T extends string = Theme, D extends string = AppearanceDensity> = Readonly<{
  themes: readonly T[];
  densities: readonly D[];
  defaults: Appearance<T, D>;
}>;

type AppearanceStorage = Pick<Storage, "getItem" | "setItem">;

export function readAppearance<T extends string, D extends string>(
  storage: Pick<AppearanceStorage, "getItem"> | null | undefined,
  key: string,
  { themes, densities, defaults }: AppearancePolicy<T, D>,
): Appearance<T, D> {
  try {
    const raw = storage?.getItem(key);
    if (raw == null) return defaults;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return defaults;
    const fields = value as Record<string, unknown>;
    return {
      theme: themes.find(theme => theme === fields.theme) ?? defaults.theme,
      density: densities.find(density => density === fields.density) ?? defaults.density,
    };
  } catch {
    return defaults;
  }
}

export function writeAppearance<T extends string, D extends string>(
  storage: Pick<AppearanceStorage, "setItem"> | null | undefined,
  key: string,
  { theme, density }: Appearance<T, D>,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify({ theme, density }));
    return true;
  } catch {
    return false;
  }
}
