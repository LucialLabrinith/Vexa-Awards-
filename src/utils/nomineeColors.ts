export interface NomineeColorTheme {
  hue: number;
  primary: string;
  mid: string;
  deep: string;
  light: string;
  glow: string;
  ribbon: string;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Generates one deterministic, distinct jewel-toned colour theme per nominee
 * using golden-angle hue distribution so adjacent nominees are clearly distinguishable.
 */
export function getNomineeColor(artistId: string, indexHint?: number): NomineeColorTheme {
  const GOLDEN_ANGLE = 137.508;
  const numericMatch = artistId.match(/(\d+)$/);
  const baseIndex =
    typeof indexHint === 'number'
      ? indexHint
      : numericMatch
        ? Number(numericMatch[1]) + (artistId.startsWith('couple-') ? 113 : 0)
        : hashString(artistId);

  const hue = Math.round((baseIndex * GOLDEN_ANGLE + (hashString(artistId) % 29)) % 360);
  // Keep saturation vibrant and lightness balanced for luxury dark backgrounds
  const sat = 66 + (hashString(`${artistId}-s`) % 16); // 66%..81%
  const lightBase = 56 + (hashString(`${artistId}-l`) % 10); // 56%..65%

  return {
    hue,
    primary: `hsl(${hue} ${sat}% ${lightBase}%)`,
    mid: `hsl(${hue} ${Math.max(48, sat - 12)}% 36%)`,
    deep: `hsl(${hue} ${Math.max(38, sat - 22)}% 18%)`,
    light: `hsl(${hue} ${Math.min(88, sat + 8)}% 78%)`,
    glow: `hsla(${hue}, ${sat}%, ${lightBase}%, 0.42)`,
    ribbon: `hsl(${(hue + 24) % 360} ${Math.min(82, sat)}% 68%)`,
  };
}
