export const ARROW_TYPES = ["ours", "loup", "chouette", "vipere"] as const;
export type ArrowType = typeof ARROW_TYPES[number];

export const DRAW_SIZE = 6;
export const QUIVER_ID = "sylvae-quiver";
export const SYLVAE_SLUG = "sylvae";

export type QuiverState = { draw: ArrowType[]; next: number; reserve: ArrowType | null };
export type QuiverAction = "shoot" | "save" | "shootReserve";

export function drawArrows(random = Math.random): ArrowType[] {
  return Array.from({ length: DRAW_SIZE }, () => ARROW_TYPES[Math.floor(random() * ARROW_TYPES.length)]);
}

const isArrow = (value: unknown): value is ArrowType =>
  ARROW_TYPES.some(arrow => arrow === value);

export function readQuiver(raw: string | null): QuiverState | null {
  try {
    const value: unknown = JSON.parse(raw ?? "null");
    if (typeof value !== "object" || value === null ||
        !("draw" in value) || !Array.isArray(value.draw) ||
        value.draw.length !== DRAW_SIZE || !value.draw.every(isArrow) ||
        !("next" in value) || typeof value.next !== "number" ||
        !Number.isInteger(value.next) || value.next < 0 || value.next >= DRAW_SIZE ||
        !("reserve" in value) || (value.reserve !== null && !isArrow(value.reserve))) return null;
    return { draw: value.draw, next: value.next, reserve: value.reserve };
  } catch {
    return null;
  }
}

export function applyArrowAction(state: QuiverState, action: QuiverAction, random = Math.random) {
  if (action === "shootReserve") {
    return state.reserve ? { arrow: state.reserve, state: { ...state, reserve: null } } : null;
  }

  if (action === "save" && state.reserve !== null) return null;
  const arrow = state.draw[state.next];
  const reserve = action === "save" ? arrow : state.reserve;
  const next = state.next + 1;
  return {
    arrow,
    state: next === DRAW_SIZE ? { draw: drawArrows(random), next: 0, reserve } : { ...state, next, reserve },
  };
}
